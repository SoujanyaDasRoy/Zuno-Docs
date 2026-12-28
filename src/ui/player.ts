import { useRef, useState } from 'react';

// One recording at a time: starting one stops the others.
globalThis.document?.addEventListener(
  'play',
  (e) => document.querySelectorAll<HTMLMediaElement>('audio, video').forEach((other) => other !== e.target && other.pause()),
  true,
);

const stopped = { on: false, at: 0, long: NaN, speed: 1, broken: false };
const faster: Record<number, number> = { 1: 1.5, 1.5: 2 };

/** Plays a sound. Put `audio` on an <audio> somewhere on the page; the rest says how it stands and changes it. */
export function usePlayer(url: string) {
  const ref = useRef<HTMLAudioElement>(null);
  const [now, setNow] = useState(stopped);
  const look = () => {
    const el = ref.current;
    if (el) setNow({ on: !el.paused, at: el.currentTime, long: el.duration, speed: el.playbackRate, broken: !!el.error });
  };
  const audio = {
    ref,
    src: url || undefined,
    preload: 'metadata',
    onPlay: look,
    onPause: look,
    onTimeUpdate: look,
    onDurationChange: look,
    onRateChange: look,
    onError: look,
  };
  return {
    ...now,
    audio,
    flip: () => {
      const el = ref.current!;
      if (el.paused) el.play().catch(look);
      else el.pause();
    },
    seek: (at: number) => void (ref.current!.currentTime = at),
    /** 1 to 1.5 to 2 times as fast, and back to 1. */
    hurry: () => void (ref.current!.playbackRate = faster[now.speed] ?? 1),
  };
}
export type Player = ReturnType<typeof usePlayer>;
