import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { LogOut, Menu, Plus, Settings, UserRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import ThemeToggle from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut, useUser } from "@/lib/session";
import { prepareSignOut } from "@/lib/tripStore";
import { cn } from "@/lib/utils";
import Logo from "./Logo";
import SyncBadge from "./SyncBadge";

const LINKS = [
  { to: "/my-trips", label: "My trips" },
  { to: "/trip-planner", label: "Route planner" },
  { to: "/templates", label: "Templates" },
  { to: "/carry-on", label: "Carry-on check" },
  { to: "/insights", label: "Insights" },
];

const Navbar = () => {
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const user = useUser();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 40 });

  useMotionValueEvent(scrollY, "change", (y) => {
    const previous = scrollY.getPrevious() ?? 0;
    // Ignore tiny movements so the bar does not flicker.
    if (Math.abs(y - previous) > 4) setHidden(y > previous && y > 120);
  });

  useEffect(() => {
    setOpen(false);
    setHidden(false);
  }, [pathname]);

  const logOut = async () => {
    // Do not make people wait for a sleeping server.
    const timeout = new Promise<{ unsent: number }>((resolve) => setTimeout(() => resolve({ unsent: -1 }), 5000));
    const { unsent } = await Promise.race([prepareSignOut(), timeout]);
    signOut();
    navigate("/");
    if (unsent === 0) toast.success("Logged out");
    else toast.info("Logged out", { description: "Some changes had not reached your account. They are kept on this device until you log in again." });
  };

  return (
    <motion.header
      animate={{ y: hidden && !open ? "-100%" : "0%" }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      onFocusCapture={() => setHidden(false)}
      className="no-print fixed inset-x-0 top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-md"
    >
      <div className="container flex h-16 items-center justify-between gap-4 px-4">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {LINKS.map(({ to, label }) => (
            <NavLink key={to} to={to} className={({ isActive }) => cn("relative rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground", isActive && "text-foreground")}>
              {({ isActive }) => (
                <>
                  {label}
                  {isActive && <motion.span layoutId="nav-active" className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-meter" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button size="sm" className="hidden sm:inline-flex" onClick={() => navigate("/new-trip")}>
            <Plus /> New trip
          </Button>
          <div className="hidden lg:block">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="max-w-40">
                    <UserRound /> <span className="truncate">{user.name}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel className="space-y-1 font-normal">
                    <p className="truncate text-sm font-medium">{user.email}</p>
                    <SyncBadge />
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => navigate("/account")}><Settings className="mr-2 h-4 w-4" /> Account</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void logOut()}><LogOut className="mr-2 h-4 w-4" /> Log out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="outline" size="sm" onClick={() => navigate("/login")}>Log in</Button>
            )}
          </div>
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      <motion.div className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gradient-to-r from-meter to-secondary" style={{ scaleX: progress }} aria-hidden />

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            aria-label="Mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-border/60 bg-background lg:hidden"
          >
            <div className="container space-y-1 px-4 py-4">
              {[...LINKS, { to: "/new-trip", label: "New trip" }].map(({ to, label }) => (
                <NavLink key={to} to={to} className={({ isActive }) => cn("block rounded-md px-3 py-3 font-medium", isActive ? "bg-muted" : "text-muted-foreground")}>{label}</NavLink>
              ))}
              <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                {user ? (
                  <>
                    <div className="min-w-0">
                      <Link to="/account" className="block truncate font-medium underline-offset-4 hover:underline">{user.name}</Link>
                      <SyncBadge />
                    </div>
                    <Button variant="outline" size="sm" onClick={() => void logOut()}><LogOut /> Log out</Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" className="flex-1" onClick={() => navigate("/login")}>Log in</Button>
                    <Button className="flex-1" onClick={() => navigate("/signup")}>Sign up</Button>
                  </>
                )}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
};

export default Navbar;
