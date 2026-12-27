import { useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

/**
 * Plays a short scene once: 0, 1, 2 … up to `last`, then stops, and starts over when it
 * comes back into view. With reduced motion it goes straight to the end.
 */
export function useSteps(active: boolean, last: number, ms = 900): number {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!active) return setStep(0);
    if (reduced) return setStep(last);
    const timer = setInterval(() => setStep((s) => Math.min(last, s + 1)), ms);
    return () => clearInterval(timer);
  }, [active, last, ms, reduced]);
  return step;
}
