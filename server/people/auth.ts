import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { getDb } from '../db.ts';

const DAY_SECONDS = 60 * 60 * 24;
const MAX_SESSION_LIFETIME_MS = 90 * DAY_SECONDS * 1000;

export type SignedInContext = {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
  sessionId: string;
};

export function readAllowedOrigins(env: Record<string, string | undefined> = process.env): string[] {
  const baseURL = env.BETTER_AUTH_URL || 'http://localhost:5281';
  const frontendURL = env.FRONTEND_URL || 'http://localhost:5280';
  return [frontendURL, baseURL];
}

/**
 * Overwrites our internal IP header from Node's real TCP socket so clients cannot spoof
 * `x-zuno-client-ip` to bypass rate limits.
 */
export function withClientIpHeader(request: Request, clientIp: string): Request {
  const headers = new Headers(request.headers);

  if (clientIp) {
    headers.set('x-zuno-client-ip', clientIp);
  } else {
    headers.delete('x-zuno-client-ip');
  }

  return new Request(request, { headers });
}

/** Converts a raw browser User-Agent string into a short readable device label. */
export function formatDeviceLabel(userAgent: string | null): string {
  if (!userAgent) return 'Unknown device';

  let browser = 'Browser';
  if (userAgent.includes('Edg/')) browser = 'Edge';
  else if (userAgent.includes('Firefox/')) browser = 'Firefox';
  else if (userAgent.includes('Chrome/')) browser = 'Chrome';
  else if (userAgent.includes('Safari/')) browser = 'Safari';

  let os = '';
  if (userAgent.includes('iPhone') || userAgent.includes('iPad')) os = 'iOS';
  else if (userAgent.includes('Android')) os = 'Android';
  else if (userAgent.includes('Windows')) os = 'Windows';
  else if (userAgent.includes('Mac OS')) os = 'macOS';
  else if (userAgent.includes('Linux')) os = 'Linux';

  if (os) return `${browser} on ${os}`;
  return browser;
}

/**
 * Configures Better Auth inside Zuno's own Hono + PostgreSQL server.
 * Each sign-in provider turns on only when both of its keys exist in `.env`.
 */
export function createAuth(
  env: Record<string, string | undefined> = process.env,
  database?: ReturnType<typeof getDb>,
) {
  const secret = env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('BETTER_AUTH_SECRET must be at least 32 random characters in .env.');
  }

  const baseURL = env.BETTER_AUTH_URL || 'http://localhost:5281';
  const frontendURL = env.FRONTEND_URL || 'http://localhost:5280';

  let db = database;
  if (!db) {
    db = getDb();
  }

  const googleConfig =
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? {
          clientId: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
          // Keep sign-in separate from Google Drive file access.
          includeGrantedScopes: false,
          prompt: 'select_account' as const,
        }
      : undefined;

  const discordConfig =
    env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET
      ? {
          clientId: env.DISCORD_CLIENT_ID,
          clientSecret: env.DISCORD_CLIENT_SECRET,
        }
      : undefined;

  const githubConfig =
    env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
      ? {
          clientId: env.GITHUB_CLIENT_ID,
          clientSecret: env.GITHUB_CLIENT_SECRET,
        }
      : undefined;

  return betterAuth({
    appName: 'Zuno Docs',
    baseURL,
    secret,
    trustedOrigins: [frontendURL, baseURL],
    database: prismaAdapter(db, { provider: 'postgresql' }),

    // Keep auth self-contained with zero usage data sent to Better Auth.
    telemetry: { enabled: false },

    socialProviders: {
      google: googleConfig,
      github: githubConfig,
      discord: discordConfig,
    },

    user: {
      // Deleting an account wipes its linked logins and devices; user files stay in their storage.
      deleteUser: { enabled: true },
    },

    session: {
      expiresIn: 30 * DAY_SECONDS,
      updateAge: DAY_SECONDS,
      freshAge: DAY_SECONDS,
      // Read PostgreSQL on every request so signing out a lost device stops it right away.
      cookieCache: { enabled: false },
    },

    databaseHooks: {
      session: {
        update: {
          before: async (sessionUpdate, context) => {
            const currentSession = context?.context.session?.session;
            if (!currentSession) return;

            const hardStopMs = new Date(currentSession.createdAt).getTime() + MAX_SESSION_LIFETIME_MS;
            if (Date.now() >= hardStopMs) {
              // Past 90 days total lifetime — stop extending so the user must sign in again.
              return false;
            }

            if (sessionUpdate.expiresAt && sessionUpdate.expiresAt.getTime() > hardStopMs) {
              return {
                data: {
                  expiresAt: new Date(hardStopMs),
                },
              };
            }
          },
        },
      },
    },

    account: {
      // Encrypt any saved provider tokens at rest so a database leak cannot expose them.
      encryptOAuthTokens: true,
      skipStateCookieCheck: false,
      storeStateStrategy: 'database',
      // Never auto-merge accounts that happen to share an email across providers.
      accountLinking: {
        enabled: false,
        disableImplicitLinking: true,
      },
    },

    // Stored in PostgreSQL so spam counters survive restarts and stay atomic across requests.
    rateLimit: {
      enabled: true,
      storage: 'database',
      window: 60,
      max: 100,
      customRules: {
        '/sign-in/*': { window: 60, max: 10 },
        '/callback/*': { window: 60, max: 20 },
      },
    },

    advanced: {
      cookiePrefix: 'zuno',
      ipAddress: {
        // Read only the internal header set by Zuno's Hono layer from the real TCP socket.
        ipAddressHeaders: ['x-zuno-client-ip'],
      },
      defaultCookieAttributes: {
        // Hide the login cookie from page JavaScript and block fake cross-site form submits.
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
      },
    },
  });
}

// Built once on first use so importing this file in tests doesn't require `.env` secrets immediately.
let savedAuth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  if (!savedAuth) {
    savedAuth = createAuth();
  }

  return savedAuth;
}

export type SessionCheckResult = {
  auth: SignedInContext | null;
  setCookies: string[];
};

/**
 * Checks the login cookie via Better Auth without exposing the raw session token.
 * Also returns any `Set-Cookie` headers so sliding refreshes and expired-cookie clears reach the browser.
 */
export async function readSignedInSession(
  headers: Headers,
  authInstance = getAuth(),
): Promise<SessionCheckResult> {
  try {
    const response = await authInstance.api.getSession({ headers, asResponse: true });
    const setCookies = response.headers.getSetCookie();

    if (response.status !== 200) {
      return { auth: null, setCookies };
    }

    const body = (await response.json()) as {
      user?: { id: string; name: string; email: string; image?: string | null };
      session?: { id: string };
    } | null;

    if (!body || !body.user || !body.session) {
      return { auth: null, setCookies };
    }

    return {
      auth: {
        user: {
          id: body.user.id,
          name: body.user.name,
          email: body.user.email,
          image: body.user.image || null,
        },
        sessionId: body.session.id,
      },
      setCookies,
    };
  } catch {
    return { auth: null, setCookies: [] };
  }
}
