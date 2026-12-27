import { motion, useMotionTemplate, useScroll, useSpring, useTransform } from "framer-motion";

const TEETH = "repeating-linear-gradient(90deg, hsl(var(--meter)) 0 5px, transparent 5px 10px)";

/** A zip across the top that closes as you read down the page. */
const ZipProgress = () => {
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 220, damping: 34 });
  const percent = useTransform(smooth, [0, 1], [0, 100]);
  const rest = useTransform(percent, (p) => 100 - p);
  const clipPath = useMotionTemplate`inset(0 ${rest}% 0 0)`;
  // Its own width is taken off along the way, so the pull ends inside the window.
  const x = useMotionTemplate`calc(${percent}vw - ${percent}%)`;
  const opacity = useTransform(scrollYProgress, [0, 0.01], [0, 1]);
  return (
    <motion.div style={{ opacity }} className="pointer-events-none fixed inset-x-0 top-0 z-40 h-3 bg-background/80" aria-hidden>
      <motion.div style={{ clipPath }} className="absolute inset-0">
        <span className="absolute inset-x-0 top-0.5 h-1.5" style={{ backgroundImage: TEETH }} />
        <span className="absolute inset-x-0 top-1 h-1.5" style={{ backgroundImage: TEETH, backgroundPosition: "5px 0" }} />
      </motion.div>
      <motion.div style={{ x }} className="absolute -top-0.5 left-0 flex items-center">
        <span className="h-4 w-4 rounded-sm bg-foreground" />
        <span className="-ml-0.5 h-2 w-6 rounded-r-full border-2 border-l-0 border-foreground bg-primary" />
      </motion.div>
    </motion.div>
  );
};

export default ZipProgress;
