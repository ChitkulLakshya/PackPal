import { motion } from "framer-motion";
import type { ReactNode } from "react";

const PageHeader = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
    <div className="max-w-2xl">
      <h1 className="text-4xl font-bold sm:text-5xl">{title}</h1>
      {children && <p className="mt-3 text-lg text-muted-foreground">{children}</p>}
    </div>
    {action}
  </motion.div>
);

export default PageHeader;
