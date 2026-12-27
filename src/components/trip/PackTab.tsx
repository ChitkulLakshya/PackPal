import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Layers, MoreHorizontal, PartyPopper, Pencil, Plus, Trash2 } from "lucide-react";
import { memo, useCallback, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES } from "@/lib/constants";
import { createItem } from "@/lib/packingEngine";
import { getTrip, updateTrip } from "@/lib/tripStore";
import type { CategoryId, Trip, TripItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import ItemDialog from "./ItemDialog";
import PackSession from "./PackSession";

export type PackMode = "out" | "home";

/** Things you cannot simply buy when you arrive. Flagging every sock would make the label useless. */
const isCritical = (item: TripItem) => item.essential && (item.custom || item.category === "documents" || item.category === "health");

interface RowProps {
  item: TripItem;
  done: boolean;
  bag?: string;
  person?: string;
  onToggle: (id: string) => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
}

const Row = memo(({ item, done, bag, person, onToggle, onEdit, onRemove }: RowProps) => (
  <motion.li layout="position" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.2 }} className="group flex items-center rounded-lg hover:bg-muted/60">
    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 py-2.5">
      <input type="checkbox" className="peer sr-only" checked={done} onChange={() => onToggle(item.id)} />
      <span aria-hidden className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2", done ? "border-meter bg-meter text-card" : "border-muted-foreground/40 group-hover:border-meter")}>
        {done && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}><Check className="h-4 w-4" strokeWidth={3} /></motion.span>}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("transition-colors", done && "text-muted-foreground line-through")}>{item.name}{item.qty > 1 && <span className="ml-1.5 font-semibold tabular-nums">×{item.qty}</span>}</span>
        {isCritical(item) && !done && <span className="ml-2 text-xs font-semibold text-warning">Essential</span>}
        {(item.reason || person || bag) && <span className="block truncate text-xs text-muted-foreground">{[person, item.reason, bag].filter(Boolean).join(" · ")}</span>}
      </span>
    </label>
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="text-muted-foreground" aria-label={`Options for ${item.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onEdit(item.id)}><Pencil className="mr-2 h-4 w-4" /> Edit</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onRemove(item.id)} className="text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Remove</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </motion.li>
));
Row.displayName = "Row";

const PackTab = ({ trip, mode, onMode }: { trip: Trip; mode: PackMode; onMode: (mode: PackMode) => void }) => {
  const [person, setPerson] = useState<string | null>(null);
  const [hideDone, setHideDone] = useState(false);
  const [closed, setClosed] = useState<CategoryId[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [session, setSession] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<CategoryId>("other");

  const field = mode === "out" ? "packed" : "returned";
  // Only what came along has to go home again.
  const scope = trip.items.filter((i) => (mode === "out" || i.packed) && (!person || i.travellerId === person));
  const done = scope.filter((i) => i[field]).length;
  const essentialsLeft = scope.filter((i) => isCritical(i) && !i[field]).length;
  const complete = scope.length > 0 && done === scope.length;

  const toggle = useCallback((id: string) => updateTrip(trip.id, (t) => ({ items: t.items.map((i) => (i.id === id ? { ...i, [field]: !i[field] } : i)) })), [trip.id, field]);
  const remove = useCallback((id: string) => {
    const items = getTrip(trip.id)?.items ?? [];
    const index = items.findIndex((i) => i.id === id);
    if (index < 0) return;
    const item = items[index];
    updateTrip(trip.id, (t) => ({ items: t.items.filter((i) => i.id !== id) }));
    toast(`${item.name} removed`, { action: { label: "Undo", onClick: () => updateTrip(trip.id, (t) => ({ items: [...t.items.slice(0, index), item, ...t.items.slice(index)] })) } });
  }, [trip.id]);

  const add = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    // "Socks x3" and "3 socks" both work.
    const match = trimmed.match(/^(.*?)\s*[x×]\s*(\d{1,2})$/i) ?? trimmed.match(/^(\d{1,2})\s+(.+)$/);
    const [itemName, qty] = !match ? [trimmed, 1] : /^\d/.test(match[1]) ? [match[2], Number(match[1])] : [match[1], Number(match[2])];
    updateTrip(trip.id, (t) => ({ items: [...t.items, createItem({ name: itemName || trimmed, qty: Math.max(1, qty), category, custom: true, travellerId: person, bagId: t.bags.length === 1 ? t.bags[0].id : null })] }));
    setClosed((c) => c.filter((x) => x !== category));
    setName("");
  };

  const editItem = trip.items.find((i) => i.id === editing);

  return (
    <div className="space-y-5">
      <div className={cn("rounded-2xl border p-5 transition-colors duration-500 sm:p-6", complete ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="flex items-center gap-3 text-2xl font-bold">
              {complete ? <><motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}><PartyPopper className="h-7 w-7" /></motion.span>{mode === "out" ? "All packed. Have a great trip!" : "Nothing left behind. Safe travels!"}</> : `${done} of ${scope.length} ${mode === "out" ? "packed" : "back in the bag"}`}
            </p>
            {!complete && <p className="mt-1 text-muted-foreground">{scope.length === 0 ? (mode === "home" ? "Tick things off as packed first. They will show up here for the way back." : "Add your first item below.") : essentialsLeft > 0 ? `${essentialsLeft} essential ${essentialsLeft === 1 ? "item" : "items"} still to go` : "All essentials are in"}</p>}
          </div>
          <div className="flex rounded-lg bg-muted p-1 text-foreground" role="group" aria-label="Direction">
            {(["out", "home"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => onMode(m)} className="relative rounded-md px-4 py-2 text-sm font-medium">
                {mode === m && <motion.span layoutId="pack-mode" className="absolute inset-0 rounded-md bg-card shadow" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                <span className="relative">{m === "out" ? "Going" : "Coming home"}</span>
              </button>
            ))}
          </div>
        </div>
        {!complete && <Progress value={scope.length ? (done / scope.length) * 100 : 0} className="mt-5 h-3" aria-label="Packing progress" />}
        {!complete && scope.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button onClick={() => setSession(true)}><Layers /> {mode === "out" ? "Pack with me" : "Check the room"}</Button>
            <p className="text-sm text-muted-foreground">{mode === "out" ? "One thing at a time, in the order it goes into the bag." : "One thing at a time, so nothing stays behind."}</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {trip.travellers.length > 1 && [null, ...trip.travellers].map((t) => (
          <button key={t?.id ?? "all"} type="button" aria-pressed={person === (t?.id ?? null)} onClick={() => setPerson(t?.id ?? null)} className={cn("rounded-full border px-3.5 py-1.5 text-sm font-medium", person === (t?.id ?? null) ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted")}>{t?.name ?? "Everyone"}</button>
        ))}
        <Button variant="ghost" size="sm" className="ml-auto" aria-pressed={hideDone} onClick={() => setHideDone(!hideDone)}>{hideDone ? "Show" : "Hide"} finished</Button>
      </div>

      {mode === "out" && (
        <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Add something, like “Snorkel” or “Socks x3”" aria-label="Item to add" className="h-11 bg-card" />
          <div className="flex gap-2">
            <Select value={category} onValueChange={(v) => setCategory(v as CategoryId)}>
              <SelectTrigger className="h-11 bg-card sm:w-52" aria-label="Category"><SelectValue /></SelectTrigger>
              <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}</SelectContent>
            </Select>
            <Button type="submit" className="h-11" disabled={!name.trim()}><Plus /> Add</Button>
          </div>
        </form>
      )}

      <div className="gap-4 lg:columns-2">
        {CATEGORIES.map(({ id, label, icon: Icon }) => {
          const all = scope.filter((i) => i.category === id);
          if (all.length === 0) return null;
          const items = hideDone ? all.filter((i) => !i[field]) : all;
          const left = all.filter((i) => !i[field]).length;
          const open = !closed.includes(id);
          return (
            <section key={id} className="mb-4 break-inside-avoid rounded-2xl border border-border bg-card">
              <h3>
                <button type="button" aria-expanded={open} onClick={() => setClosed((c) => (open ? [...c, id] : c.filter((x) => x !== id)))} className="flex w-full items-center gap-3 px-5 py-4 text-left">
                  <Icon className="h-5 w-5 text-brand" />
                  <span className="flex-1 text-lg font-bold">{label}</span>
                  <span className="font-sans text-sm tracking-normal text-muted-foreground">{left === 0 ? "Done" : `${left} left`}</span>
                  <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                    <ul className="px-2 pb-3">
                      <AnimatePresence initial={false}>
                        {items.map((item) => (
                          <Row key={item.id} item={item} done={item[field]} onToggle={toggle} onEdit={setEditing} onRemove={remove}
                            bag={trip.bags.length > 1 ? trip.bags.find((b) => b.id === item.bagId)?.name : undefined}
                            person={trip.travellers.length > 1 && !person ? trip.travellers.find((t) => t.id === item.travellerId)?.name : undefined} />
                        ))}
                      </AnimatePresence>
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })}
      </div>

      {session && <PackSession trip={trip} mode={mode} scope={scope} onClose={() => setSession(false)} />}
      {editItem && <ItemDialog item={editItem} trip={trip} onClose={() => setEditing(null)} onSave={(next) => { updateTrip(trip.id, (t) => ({ items: t.items.map((i) => (i.id === next.id ? { ...next, packed: i.packed, returned: i.returned } : i)) })); setEditing(null); }} />}
    </div>
  );
};

export default PackTab;
