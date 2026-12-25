import { motion } from "framer-motion";
import { Luggage } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const NotFound = () => (
  <div className="container flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
    <motion.div animate={{ x: [0, 14, 0, -14, 0], rotate: [0, 4, 0, -4, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>
      <Luggage className="h-24 w-24 text-brand" strokeWidth={1.25} />
    </motion.div>
    <h1 className="mt-8 text-4xl font-bold sm:text-5xl">This page took a different flight</h1>
    <p className="mt-3 text-lg text-muted-foreground">The address does not exist, or the trip was deleted.</p>
    <div className="mt-8 flex gap-3">
      <Button asChild><Link to="/my-trips">My trips</Link></Button>
      <Button asChild variant="outline"><Link to="/">Home</Link></Button>
    </div>
  </div>
);

export default NotFound;
