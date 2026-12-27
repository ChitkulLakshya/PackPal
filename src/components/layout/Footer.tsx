import { Link } from "react-router-dom";
import Logo from "./Logo";

const GROUPS = [
  { title: "Plan", links: [["New trip", "/new-trip"], ["Route planner", "/trip-planner"], ["Templates", "/templates"]] },
  { title: "Pack", links: [["My trips", "/my-trips"], ["Carry-on check", "/carry-on"], ["Insights", "/insights"]] },
  { title: "PackPal", links: [["About", "/about"], ["Privacy", "/privacy"]] },
];

const Footer = () => (
  <footer className="no-print mt-auto border-t border-border bg-card">
    <div className="container grid gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-5">
      <div className="space-y-3 lg:col-span-2">
        <Logo />
        <p className="max-w-xs text-sm text-muted-foreground">Packing lists that know the weather, the airline rules and what you forgot last time.</p>
      </div>
      {GROUPS.map(({ title, links }) => (
        <nav key={title} aria-label={title}>
          <h3 className="mb-3 text-sm font-semibold">{title}</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {links.map(([label, to]) => (
              <li key={to}><Link to={to} className="transition-colors hover:text-brand">{label}</Link></li>
            ))}
            {title === "PackPal" && (
              <li><a href="https://github.com/ChitkulLakshya/PackPal/issues" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-brand">Report a problem</a></li>
            )}
          </ul>
        </nav>
      ))}
    </div>
    <p className="container border-t border-border px-4 py-5 text-xs text-muted-foreground">
      © {new Date().getFullYear()} PackPal. Weather by <a className="underline underline-offset-2" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>. Maps © OpenStreetMap contributors.
    </p>
  </footer>
);

export default Footer;
