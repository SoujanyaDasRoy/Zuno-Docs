import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { fetchMe, providers, startSignIn, type AuthProvider } from '../library/auth.ts';
import { PaperTag } from '../ui/bits.tsx';
import { useStored } from '../ui/hooks.ts';
import { Icon } from '../ui/Icon.tsx';
import { Brand, GitHub } from './frame.tsx';
import google from './pic/google.webp';
import { trouble } from './trouble.ts';

// Signing in and making an account are one page with two sets of words. The same buttons do both:
// the first time you use one, Zuno's server makes your account.
const root = document.getElementById('root')!;
const up = root.dataset.gate === 'up';

/** When signing in fails, you come back here with the button you used and the reason in the address. */
const address = new URLSearchParams(location.search);

/** Google, GitHub and Discord each say how their sign may look. GitHub's is black or white, the others keep their colours. */
const signs: Record<AuthProvider, ReactNode> = {
  google: <img src={google} width="96" height="98" alt="" />,
  github: <GitHub fill="var(--hub)" />,
  discord: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#5865f2"
        d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"
      />
    </svg>
  ),
};

function Gate() {
  const [last] = useStored('with', '');
  const [account] = useStored<object | null>('account', null);
  // Someone this browser remembers is probably signed in, so they don't see the form unless the server says otherwise.
  const [opening, setOpening] = useState(!!account && !address.has('error'));
  const [by, setBy] = useState(address.get('with'));
  const [code, setCode] = useState(address.get('error'));
  const [busy, setBusy] = useState(false);

  // Someone who is signed in already goes straight on. Without an answer, the app also opens for whoever it remembers.
  useEffect(() => {
    if (address.has('error')) return;
    void fetchMe().then(({ status }) => {
      const known = status === 'signed-in' || (status === 'offline' && !!account);
      setOpening(known);
      if (known) location.replace('../app/');
    });
  }, [account]);

  // The browser's Back button shows this page the way you left it, still waiting for the other one.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => e.persisted && setBusy(false);
    addEventListener('pageshow', back);
    return () => removeEventListener('pageshow', back);
  }, []);

  const go = async (provider: AuthProvider) => {
    if (busy) return;
    setBy(provider);
    setCode(null);
    setBusy(true);
    const why = await startSignIn(provider, new URL('../app/', location.href).href, new URL(`?with=${provider}`, location.href).href);
    // Without a reason it worked, and the browser is already leaving this page.
    if (!why) return;
    setCode(why);
    setBusy(false);
  };

  if (opening)
    return (
      <main className="opening">
        <p role="status">Opening Zuno…</p>
      </main>
    );
  return (
    <div className="gate">
      <main className="ask">
        <Brand up="../" />
        <div>
          <h1>{up ? 'Make an account' : 'Welcome back'}</h1>
          <p>{up ? 'Pick one you already have. No new password.' : 'Use the same button as last time.'}</p>
          {code && (
            <p className="say" role="alert">
              <Icon name="triangle-alert" />
              {trouble(code, by)}
            </p>
          )}
          <div className="with">
            {(Object.keys(providers) as AuthProvider[]).map((key) => {
              const waiting = busy && by === key;
              return (
                // Not `disabled`: that would take the keyboard away from the button you just pressed.
                <button key={key} type="button" className="by" aria-disabled={busy} aria-busy={waiting} onClick={() => void go(key)}>
                  {signs[key]}
                  <span className="to">{waiting ? `Opening ${providers[key]}…` : `Sign ${up ? 'up' : 'in'} with ${providers[key]}`}</span>
                  {key === last && <PaperTag name="Last time" hue="lime" />}
                </button>
              );
            })}
          </div>
          {up ? (
            <p>
              Already have one? <a href="../sign-in/">Sign in</a>
            </p>
          ) : (
            <p>
              New here? <a href="../sign-up/">Make an account</a>
            </p>
          )}
          <p className="mut">
            Zuno never sees your password. Read the <a href="../terms/">terms of service</a> and the{' '}
            <a href="../privacy/">privacy policy</a>.
          </p>
        </div>
      </main>
      <aside className="lid graph band c-lime shown">{up ? <Card /> : <Drawer />}</aside>
    </div>
  );
}

/** Everything Zuno's server knows about you. Change it together with server/people/auth.ts. */
const Card = () => (
  <figure className="idx">
    <figcaption>Zuno’s card about you</figcaption>
    <dl>
      {[
        ['Your name', 'Goes on your comments.'],
        ['Your email', 'Shows which account you are using.'],
        ['Your picture', 'Goes next to your name.'],
        ['Your sign-ins', 'Which button, browser and internet address you used.'],
      ].map(([what, why]) => (
        <div key={what}>
          <dt>{what}</dt>
          <dd>{why}</dd>
        </div>
      ))}
    </dl>
    <p>Not on the card: anything you write.</p>
  </figure>
);

const Drawer = () => (
  <>
    <div>
      <h2>Your documents stay in the browser where you wrote them</h2>
      <p>Signing in on another device doesn’t bring them along yet.</p>
    </div>
    <figure className="drawer">
      <div className="graph">
        <ul className="parts">
          {([['Documents', 'file-text', 'blue'], ['Files', 'image', 'pink'], ['Old versions', 'history', 'yellow']] as const).map(([name, icon, hue]) => (
            <li key={name}>
              <div className={`part c-${hue}`}>
                <span className="tab">
                  <Icon name={icon} size={14} />
                  {name}
                </span>
              </div>
            </li>
          ))}
        </ul>
        <figcaption className="front">
          <span className="plate">
            <Icon name="laptop" size={18} />
            This browser
          </span>
        </figcaption>
      </div>
    </figure>
  </>
);

createRoot(root).render(
  <StrictMode>
    <Gate />
  </StrictMode>,
);
