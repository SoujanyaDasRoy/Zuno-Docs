import { inView } from 'motion';
import { useEffect, useState } from 'react';
import { Icon, Zed } from '../ui/Icon.tsx';

// The top and the end of every public page. `up` is the way from a page back to the first one.

const code = 'https://github.com/SoujanyaDasRoy/Zuno-Docs';
export const links = { code, issues: `${code}/issues`, sponsor: `${code}#sponsors--community` };

/** GitHub's own sign. */
export const GitHub = ({ fill = 'currentColor' }: { fill?: string }) => (
  <svg className="hub" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill={fill}
      d="M10.226 17.284c-2.965-.36-5.054-2.493-5.054-5.256 0-1.123.404-2.336 1.078-3.144-.292-.741-.247-2.314.09-2.965.898-.112 2.111.36 2.83 1.01.853-.269 1.752-.404 2.853-.404 1.1 0 1.999.135 2.807.382.696-.629 1.932-1.1 2.83-.988.315.606.36 2.179.067 2.942.72.854 1.101 2 1.101 3.167 0 2.763-2.089 4.852-5.098 5.234.763.494 1.28 1.572 1.28 2.807v2.336c0 .674.561 1.056 1.235.786 4.066-1.55 7.255-5.615 7.255-10.646C23.5 6.188 18.334 1 11.978 1 5.62 1 .5 6.188.5 12.545c0 4.986 3.167 9.12 7.435 10.669.606.225 1.19-.18 1.19-.786V20.63a2.9 2.9 0 0 1-1.078.224c-1.483 0-2.359-.808-2.987-2.313-.247-.607-.517-.966-1.034-1.033-.27-.023-.359-.135-.359-.27 0-.27.45-.471.898-.471.652 0 1.213.404 1.797 1.235.45.651.921.943 1.483.943.561 0 .92-.202 1.437-.719.382-.381.674-.718.944-.943"
    />
  </svg>
);

export const Brand = ({ up }: { up: string }) => (
  <a className="brand" href={up}>
    <span className="z-sign">
      <Zed />
    </span>
    Zuno Docs
  </a>
);

const sections = [
  { id: 'features', name: 'Product' },
  { id: 'files', name: 'Privacy' },
  { id: 'open', name: 'Open source' },
  { id: 'faq', name: 'FAQ' },
];

type Look = typeof import('../ui/look.ts');

/** The sun and the moon: the light and the dark theme. */
function Day() {
  // The app's own switch. It needs a browser, and this page is first written without one.
  const [look, setLook] = useState<Look>();
  useEffect(() => void import('../ui/look.ts').then(setLook), []);
  return look ? <Switch look={look} /> : <span className="day" hidden />;
}

function Switch({ look }: { look: Look }) {
  const { dark } = look.useLook();
  return (
    <button type="button" className="day" role="switch" aria-checked={dark} aria-label="Dark theme" onClick={(e) => look.flipTheme(e.currentTarget)}>
      <Icon name="sun" />
      <Icon name="moon" />
    </button>
  );
}

export function Top({ up }: { up: string }) {
  // The part of the page in the middle of the window
  const [here, setHere] = useState<string>();
  useEffect(() => {
    const stops = sections.map(({ id }) =>
      inView(
        `#${id}`,
        () => {
          setHere(id);
          return () => setHere((now) => (now === id ? undefined : now));
        },
        { margin: '-50% 0px -50% 0px' },
      ),
    );
    return () => stops.forEach((stop) => stop());
  }, []);

  // The button in the bar stays calm while the big one is in sight. Pages without a big one never calm it (site.css).
  const [calm, setCalm] = useState(true);
  useEffect(() => {
    const big = document.querySelector('.begin');
    if (!big) return;
    const watch = new IntersectionObserver((seen) => setCalm(seen.at(-1)!.isIntersecting), { rootMargin: '-72px 0px 0px' });
    watch.observe(big);
    return () => watch.disconnect();
  }, []);

  return (
    <>
      <a className="btn primary past" href="#main">
        Skip to the page
      </a>
      <header className="top">
        <div className="within">
          <Brand up={up} />
          <nav aria-label="Main">
            {sections.map(({ id, name }) => (
              <a key={id} href={`${up}#${id}`} aria-current={here === id || undefined}>
                {name}
              </a>
            ))}
          </nav>
          <div>
            <Day />
            <a className="btn ghost" href={`${up}sign-in/`}>
              Sign in
            </a>
            <a className={`btn primary up${calm ? ' calm' : ''}`} href={`${up}sign-up/`}>
              Get Zuno
            </a>
            <button type="button" className="btn ghost icon more" popoverTarget="more" aria-label="Menu">
              <Icon name="menu" size={20} />
            </button>
          </div>
        </div>
      </header>
      {/* The same links for a narrow window. The browser opens and closes it, so it works without a script. */}
      <nav className="pop" id="more" popover="auto" aria-label="Menu">
        {sections.map(({ id, name }) => (
          <a key={id} href={`${up}#${id}`} onClick={(e) => e.currentTarget.parentElement?.hidePopover()}>
            {name}
          </a>
        ))}
        <div>
          Dark theme
          <Day />
        </div>
        <a className="btn primary" href={`${up}sign-up/`}>
          Get Zuno free
        </a>
        <a className="btn outline" href={`${up}sign-in/`}>
          Sign in
        </a>
      </nav>
    </>
  );
}

/** The lists at the end of every public page. */
const lists = (up: string) => [
  {
    name: 'Product',
    links: [
      { name: 'Features', to: `${up}#features` },
      { name: 'Data and privacy', to: `${up}#files` },
      { name: 'FAQ', to: `${up}#faq` },
      { name: 'Roadmap', to: `${code}/blob/main/docs/product/roadmap.md` },
    ],
  },
  {
    name: 'Project',
    links: [
      { name: 'Source code', to: links.code },
      { name: 'Report an issue', to: links.issues },
      { name: 'Sponsor', to: links.sponsor },
    ],
  },
  {
    name: 'Account',
    links: [
      { name: 'Get Zuno free', to: `${up}sign-up/` },
      { name: 'Sign in', to: `${up}sign-in/` },
    ],
  },
  {
    name: 'Legal',
    links: [
      { name: 'Privacy policy', to: `${up}privacy/` },
      { name: 'Terms of service', to: `${up}terms/` },
      { name: 'Licence', to: `${code}/blob/main/LICENSE` },
    ],
  },
];

export const Foot = ({ up }: { up: string }) => (
  <footer className="foot">
    <div className="within">
      <div>
        <Brand up={up} />
        <p>A free, open-source editor for documents that stay yours.</p>
        <div className="maker">
          <p>Designed and built independently by</p>
          <a href="https://github.com/SoujanyaDasRoy">
            Soujanya Das Roy
            <GitHub />
          </a>
        </div>
      </div>
      {lists(up).map(({ name, links }) => (
        <nav key={name} aria-label={name}>
          <h2>{name}</h2>
          {links.map((link) => (
            <a key={link.name} href={link.to}>
              {link.name}
            </a>
          ))}
        </nav>
      ))}
      <div className="base">
        <p>© 2026 Zuno Docs</p>
        <p>Free software under the GNU AGPL, version 3</p>
      </div>
    </div>
  </footer>
);
