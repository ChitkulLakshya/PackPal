import { motion, type HTMLMotionProps } from "framer-motion";

interface RevealProps extends HTMLMotionProps<"div"> {
  /** Seconds to wait, for staggering neighbours. */
  delay?: number;
  from?: "up" | "left" | "right" | "scale";
}

const START = {
  up: { opacity: 0, y: 28 },
  left: { opacity: 0, x: -36 },
  right: { opacity: 0, x: 36 },
  scale: { opacity: 0, scale: 0.92 },
};

/** Fades its children in the first time they scroll into view. */
const Reveal = ({ delay = 0, from = "up", ...props }: RevealProps) => (
  <motion.div
    initial={START[from]}
    whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
    viewport={{ once: true, margin: "0px 0px -80px 0px" }}
    transition={{ duration: 0.6, delay, ease: [0.21, 0.6, 0.35, 1] }}
    {...props}
  />
);

export default Reveal;
