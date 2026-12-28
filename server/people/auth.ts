import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { getDb } from '../db.ts';

const DAY_SECONDS = 60 * 60 * 24;
const MAX_SESSION_LIFETIME_MS = 90 * DAY_SECONDS * 1000;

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

  const microsoftConfig =
    env.MICROSOFT_CLIENT_ID && env.MICROSOFT_CLIENT_SECRET
      ? {
          clientId: env.MICROSOFT_CLIENT_ID,
          clientSecret: env.MICROSOFT_CLIENT_SECRET,
          // Ask for identity only — skip the renewal token (offline_access) and User.Read.
          disableDefaultScope: true,
          scope: ['openid', 'profile', 'email'],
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
      microsoft: microsoftConfig,
      github: githubConfig,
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
