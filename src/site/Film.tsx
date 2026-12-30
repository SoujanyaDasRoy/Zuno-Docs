import { useEffect, useRef, useState } from 'react';
import { inView } from 'motion';
import { Icon } from '../ui/Icon.tsx';
import { Walker } from '../ui/Walker.tsx';
import dark from './pic/film-dark.mp4';
import darkStill from './pic/film-dark.webp';
import light from './pic/film-light.mp4';
import lightStill from './pic/film-light.webp';
import phoneDark from './pic/film-phone-dark.mp4';
import phoneDarkStill from './pic/film-phone-dark.webp';
import phoneLight from './pic/film-phone-light.mp4';
import phoneLightStill from './pic/film-phone-light.webp';

/** The walking sheet, by itself. It comes in at the first screen and at the end of the page. */
export const Stroll = () => (
  <div className="path">
    <svg className="stroll c-lime" viewBox="356 26 148 232" aria-hidden="true">
      <Walker />
    </svg>
  </div>
);

const Still = ({ on, src, phone }: { on: 'light' | 'dark'; src: string; phone: string }) => (
  <picture className={`on-${on}`}>
    <source media="(max-width: 640px)" srcSet={phone} width="624" height="1024" />
    <img src={src} width="1560" height="1050" loading="lazy" fetchPriority="high" alt="Zuno Docs. Six documents lie on coloured cards, one of them called Summer road trip." />
  </picture>
);

/**
 * A recording of the real app. It plays while it is in sight, in the theme and the shape of this screen, until someone stops it.
 * Without a script, or for people who ask for less movement, its first picture stays.
 */
export function Film() {
  const film = useRef<HTMLVideoElement>(null);
  const [seen, setSeen] = useState(false);
  // Nobody knows yet, until the browser says whether this person wants less movement.
  const [held, setHeld] = useState<boolean>();

  useEffect(() => {
    setHeld(matchMedia('(prefers-reduced-motion: reduce)').matches);
    return inView(film.current!.parentElement!, () => {
      setSeen(true);
      return () => setSeen(false);
    });
  }, []);

  useEffect(() => {
    const video = film.current!;
    if (!seen || held !== false) return video.pause();

    const phone = matchMedia('(max-width: 640px)');
    const play = () => {
      const isDark = document.documentElement.classList.contains('dark');
      const src = phone.matches ? (isDark ? phoneDark : phoneLight) : isDark ? dark : light;
      if (video.dataset.src !== src) {
        // The other theme goes on from the same moment. Until it does, its first picture shows.
        const at = video.currentTime;
        video.hidden = true;
        video.dataset.src = video.src = src;
        video.currentTime = at;
      }
      // A browser may refuse, to save power for example. Then the first picture stays.
      video.play().catch(() => {});
    };
    play();

    phone.addEventListener('change', play);
    const theme = new MutationObserver(play);
    theme.observe(document.documentElement, { attributeFilter: ['class'] });
    return () => {
      phone.removeEventListener('change', play);
      theme.disconnect();
    };
  }, [seen, held]);

  return (
    <div className="film graph band c-lime">
      <Stroll />
      <button type="button" className="hold" aria-label={held ? 'Play the recording' : 'Stop the recording'} hidden={held === undefined} onClick={() => setHeld(!held)}>
        <Icon name={held ? 'play' : 'pause'} />
      </button>
      <figure>
        <Still on="light" src={lightStill} phone={phoneLightStill} />
        <Still on="dark" src={darkStill} phone={phoneDarkStill} />
        <video
          ref={film}
          muted
          loop
          playsInline
          preload="none"
          aria-label="A recording of Zuno. Someone opens a travel plan, adds a checklist, and looks at it as printed pages."
          hidden
          onPlaying={(e) => (e.currentTarget.hidden = false)}
        />
      </figure>
    </div>
  );
}
