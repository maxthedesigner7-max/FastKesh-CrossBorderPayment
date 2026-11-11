import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

/*
 * A story is an illustration told in phases — one phase per clause of the copy
 * beside it. `useStory` advances the phase on a timer while the picture is on
 * screen (and pauses when it scrolls away). With reduced motion it pins the
 * last phase, which every illustration draws as its complete, final picture.
 */
export function useStory<T extends Element = SVGSVGElement>(
  durations: readonly number[],
  { loop = true, amount = 0.35 }: { loop?: boolean; amount?: number } = {},
) {
  const ref = useRef<T>(null);
  const reduce = !!useReducedMotion();
  const inView = useInView(ref, { amount });
  const last = durations.length - 1;
  const [phase, setPhase] = useState(0);
  const timing = useRef(durations);

  useEffect(() => {
    timing.current = durations;
  });

  useEffect(() => {
    if (reduce || !inView) return;
    const t = window.setTimeout(() => {
      setPhase((p) => (p >= last ? (loop ? 0 : last) : p + 1));
    }, timing.current[phase] ?? 1600);
    return () => window.clearTimeout(t);
  }, [phase, inView, reduce, loop, last]);

  return { ref, phase: reduce ? last : phase, reduce };
}

/*
 * Plays phases 0 → durations.length once, from mount (remount with a new key
 * to replay). Reduced motion: straight to the last phase.
 */
export function useSteps(durations: readonly number[]) {
  const reduce = !!useReducedMotion();
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (reduce || phase >= durations.length) return;
    const t = window.setTimeout(() => setPhase((p) => p + 1), durations[phase]);
    return () => window.clearTimeout(t);
  }, [phase, reduce, durations]);
  return reduce ? durations.length : phase;
}

/* Per-picture id prefix, so gradients / markers / filters never collide between pictures. */
export const ArtIds = createContext('fk');

export function useArtUrl() {
  const p = useContext(ArtIds);
  return (name: string) => `url(#${p}-${name})`;
}
