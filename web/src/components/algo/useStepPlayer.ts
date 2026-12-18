import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';

export const PLAYER_SPEEDS = [0.5, 1, 2, 4] as const;
export type PlayerSpeed = (typeof PLAYER_SPEEDS)[number];

export interface StepPlayerState {
  /** Number of steps applied: 0 = initial state, count = finished. */
  index: number;
  count: number;
  playing: boolean;
  speed: PlayerSpeed;
  setIndex: (i: number) => void;
  toggle: () => void;
  step: (delta: number) => void;
  reset: () => void;
  setSpeed: (s: PlayerSpeed) => void;
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
}

/**
 * Drives a step log. Playback runs on requestAnimationFrame at `stepsPerSecond × speed`.
 * Remount (change the component's `key`) to start a new log from step 0.
 */
export function useStepPlayer(count: number, stepsPerSecond = 6): StepPlayerState {
  const [index, setIndexState] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlayerSpeed>(1);
  // The rAF loop reads the live index from here, so it does not restart on every step.
  const indexRef = useRef(0);

  const setIndex = useCallback((i: number) => {
    const next = Math.max(0, Math.min(count, Math.round(i)));
    indexRef.current = next;
    setIndexState(next);
  }, [count]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const tick = (now: number) => {
      acc += ((now - last) / 1000) * stepsPerSecond * speed;
      last = now;
      if (acc >= 1) {
        const n = Math.floor(acc);
        acc -= n;
        const next = Math.min(count, indexRef.current + n);
        indexRef.current = next;
        setIndexState(next);
        if (next >= count) {
          setPlaying(false);
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, count, stepsPerSecond]);

  const toggle = useCallback(() => {
    if (count === 0) return;
    if (!playing && indexRef.current >= count) setIndex(0); // replay from the start
    setPlaying(p => !p);
  }, [playing, count, setIndex]);

  const step = useCallback((delta: number) => {
    setPlaying(false);
    setIndex(indexRef.current + delta);
  }, [setIndex]);

  const reset = useCallback(() => {
    setPlaying(false);
    setIndex(0);
  }, [setIndex]);

  const onKeyDown = useCallback((e: KeyboardEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    const tag = target.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && (target as HTMLInputElement).type !== 'range')) return;
    if (e.key === ' ' || e.code === 'Space') {
      if (tag === 'BUTTON') return; // the focused button handles Space itself
      e.preventDefault();
      toggle();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      if (tag === 'INPUT') return; // the scrubber handles arrows natively
      e.preventDefault();
      step(e.key === 'ArrowRight' ? 1 : -1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      reset();
    }
  }, [toggle, step, reset]);

  return { index, count, playing, speed, setIndex, toggle, step, reset, setSpeed, onKeyDown };
}
