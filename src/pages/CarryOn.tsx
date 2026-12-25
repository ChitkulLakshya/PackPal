import { AnimatePresence, motion } from "framer-motion";
import { Check, CircleAlert, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { Input } from "@/components/ui/input";
import { CARRY_ON_ITEMS, searchCarryOn, type Verdict } from "@/lib/carryOn";
import { cn } from "@/lib/utils";

const VERDICT: Record<Verdict, { label: string; icon: typeof Check; className: string }> = {
  yes: { label: "Yes", icon: Check, className: "text-brand" },
  limited: { label: "With limits", icon: CircleAlert, className: "text-warning" },
  no: { label: "No", icon: X, className: "text-destructive" },
};
const GROUPS = [...new Set(CARRY_ON_ITEMS.map((i) => i.group))];

const Answer = ({ place, verdict }: { place: string; verdict: Verdict }) => {
  const { label, icon: Icon, className } = VERDICT[verdict];
  return (
    <div className="min-w-28">
      <dt className="text-xs text-muted-foreground">{place}</dt>
      <dd className={cn("flex items-center gap-1.5 font-semibold", className)}><Icon className="h-4 w-4" aria-hidden /> {label}</dd>
    </div>
  );
};

const CarryOn = () => {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const results = useMemo(() => searchCarryOn(query).filter((i) => !group || i.group === group), [query, group]);

  return (
    <div className="container max-w-4xl px-4 py-12">
      <PageHeader title="Can I bring it?">Look up which bag something belongs in before you fly.</PageHeader>
      <div className="sticky top-0 z-20 -mx-4 bg-background/95 px-4 py-3 backdrop-blur">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Power bank, scissors, honey…" aria-label="Search for an item" className="h-14 rounded-xl bg-card pl-12 text-lg" />
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by type">
          {[null, ...GROUPS].map((g) => (
            <button key={g ?? "all"} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors", group === g ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted")}>{g ?? "Everything"}</button>
          ))}
        </div>
      </div>

      <p className="sr-only" role="status">{results.length} results</p>
      <ul className="mt-5 space-y-3">
        <AnimatePresence initial={false} mode="popLayout">
          {results.map((item) => (
            <motion.li key={item.name} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <h2 className="text-lg font-bold">{item.name}</h2>
                <dl className="flex gap-4"><Answer place="Cabin" verdict={item.cabin} /><Answer place="Checked" verdict={item.checked} /></dl>
              </div>
              <p className="mt-2 text-muted-foreground">{item.note}</p>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {results.length === 0 && (
        <div className="py-16 text-center">
          <p className="text-lg font-semibold">We do not have that one yet</p>
          <p className="mt-1 text-muted-foreground">Your airline’s website lists what it accepts, or search by a simpler word.</p>
        </div>
      )}
      <p className="mt-8 rounded-xl bg-muted p-5 text-sm text-muted-foreground">
        These are the general rules most airlines and airports share. Some countries and airlines are stricter, and security staff always decide. When it matters, check with your airline or the{" "}
        <a className="underline underline-offset-2" href="https://www.tsa.gov/travel/security-screening/whatcanibring/all" target="_blank" rel="noopener noreferrer">TSA</a> and{" "}
        <a className="underline underline-offset-2" href="https://www.faa.gov/hazmat/packsafe" target="_blank" rel="noopener noreferrer">FAA PackSafe</a> lists.
      </p>
    </div>
  );
};

export default CarryOn;
