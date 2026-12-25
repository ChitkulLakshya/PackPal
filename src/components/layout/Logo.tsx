import { Plane } from "lucide-react";
import { Link } from "react-router-dom";

const Logo = () => (
  <Link to="/" className="group flex items-center gap-2 font-display text-2xl font-bold text-brand" aria-label="PackPal home">
    <Plane className="h-7 w-7 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-1 group-hover:rotate-6" />
    <span>PackPal</span>
  </Link>
);

export default Logo;
