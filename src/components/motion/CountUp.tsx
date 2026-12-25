import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";

interface CountUpProps {
  value: number;
  format?: (value: number) => string;
  className?: string;
}

const whole = (n: number) => String(Math.round(n));

/** A number that counts up once it is on screen. */
const CountUp = ({ value, format = whole, className }: CountUpProps) => {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!inView || !ref.current) return;
    const controls = animate(shown.current, value, {
      duration: reduced ? 0 : 0.9,
      ease: "easeOut",
      onUpdate: (n) => {
        shown.current = n;
        if (ref.current) ref.current.textContent = format(n);
      },
    });
    return () => controls.stop();
  }, [inView, value, format, reduced]);

  return <span ref={ref} className={className}>{format(shown.current)}</span>;
};

export default CountUp;
