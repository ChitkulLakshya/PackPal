import { AnimatePresence, motion } from "framer-motion";
import { Feather, Plus, Settings2, ShieldAlert, Shuffle, Tag, TriangleAlert } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { autoAssign, bagLoad, bagWarnings, formatWeight, itemWeight, lighterIdeas } from "@/lib/baggage";
import { BAG_TYPES } from "@/lib/constants";
import { createBag } from "@/lib/createTrip";
import { updateTrip } from "@/lib/tripStore";
import type { Bag, BagType, Trip, TripItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import TagDialog from "./TagDialog";

const BagDialog = ({ bag, onClose, onSave, onRemove }: { bag: Bag; onClose: () => void; onSave: (bag: Bag) => void; onRemove: () => void }) => {
  const [name, setName] = useState(bag.name);
  const [limit, setLimit] = useState(String(bag.limitKg));
  const [empty, setEmpty] = useState(String(bag.emptyKg));
  const kg = (value: string, max: number) => Math.min(max, Math.max(0, Number(value) || 0));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({ ...bag, name: name.trim() || BAG_TYPES[bag.type].label, limitKg: kg(limit, 100), emptyKg: kg(empty, 30) });
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>{BAG_TYPES[bag.type].label}</DialogTitle><DialogDescription>Your ticket or the airline’s website shows the allowance.</DialogDescription></DialogHeader>
          <div className="space-y-2"><Label htmlFor="bag-name">Name</Label><Input id="bag-name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label htmlFor="bag-limit">Allowance (kg)</Label><Input id="bag-limit" type="number" inputMode="decimal" step="0.1" min={0} max={100} value={limit} onChange={(e) => setLimit(e.target.value)} /><p className="text-xs text-muted-foreground">0 means no limit</p></div>
            <div className="space-y-2"><Label htmlFor="bag-empty">Empty bag (kg)</Label><Input id="bag-empty" type="number" inputMode="decimal" step="0.1" min={0} max={30} value={empty} onChange={(e) => setEmpty(e.target.value)} /></div>
          </div>
          <DialogFooter className="gap-2 sm:justify-between"><Button type="button" variant="ghost" className="text-destructive" onClick={onRemove}>Remove bag</Button><Button type="submit">Save bag</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const BagsTab = ({ trip }: { trip: Trip }) => {
  const [editing, setEditing] = useState<string | null>(null);
  const [tagging, setTagging] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const loads = useMemo(() => trip.bags.map((bag) => bagLoad(bag, trip.items)), [trip.bags, trip.items]);
  const warnings = useMemo(() => bagWarnings(trip), [trip]);
  const loose = trip.items.filter((i) => !trip.bags.some((b) => b.id === i.bagId));

  const move = (itemId: string, bagId: string | null) => updateTrip(trip.id, (t) => ({ items: t.items.map((i) => (i.id === itemId ? { ...i, bagId } : i)) }));
  const arrange = () => {
    const before = trip.items;
    updateTrip(trip.id, (t) => ({ items: autoAssign(t) }));
    toast.success("Items spread over your bags", { action: { label: "Undo", onClick: () => updateTrip(trip.id, (t) => ({ items: t.items.map((i) => ({ ...i, bagId: before.find((b) => b.id === i.id)?.bagId ?? null })) })) } });
  };
  const addBag = (type: BagType) => updateTrip(trip.id, (t) => {
    const twins = t.bags.filter((b) => b.type === type).length;
    return { bags: [...t.bags, createBag(type, twins ? `${BAG_TYPES[type].label} ${twins + 1}` : undefined)] };
  });

  const ItemChip = ({ item }: { item: TripItem }) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", item.id); e.dataTransfer.effectAllowed = "move"; setDragging(item.id); }} onDragEnd={() => { setDragging(null); setOver(null); }}
          className={cn("inline-flex cursor-grab items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors hover:bg-muted active:cursor-grabbing", dragging === item.id && "opacity-40", warnings.some((w) => w.itemId === item.id && w.severity === "blocker") ? "border-destructive text-destructive" : "border-border")}>
          {item.name}{item.qty > 1 && ` ×${item.qty}`}{item.weight > 0 && <span className="text-xs text-muted-foreground">{formatWeight(itemWeight(item))}</span>}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {trip.bags.filter((b) => b.id !== item.bagId).map((b) => <DropdownMenuItem key={b.id} onSelect={() => move(item.id, b.id)}>Move to {b.name}</DropdownMenuItem>)}
        {item.bagId && <DropdownMenuItem onSelect={() => move(item.id, null)}>Take out of the bag</DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const dropZone = (bagId: string | null) => ({
    onDragOver: (e: React.DragEvent) => { if (dragging) { e.preventDefault(); setOver(bagId ?? "loose"); } },
    onDragLeave: (e: React.DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); },
    onDrop: (e: React.DragEvent) => { e.preventDefault(); if (dragging) move(dragging, bagId); setDragging(null); setOver(null); },
  });

  const editBag = trip.bags.find((b) => b.id === editing);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={arrange} disabled={trip.bags.length === 0 || trip.items.length === 0}><Shuffle /> Arrange for me</Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="outline"><Plus /> Add a bag</Button></DropdownMenuTrigger>
          <DropdownMenuContent>{(Object.keys(BAG_TYPES) as BagType[]).map((type) => <DropdownMenuItem key={type} onSelect={() => addBag(type)}>{BAG_TYPES[type].label}</DropdownMenuItem>)}</DropdownMenuContent>
        </DropdownMenu>
        {trip.bags.length > 0 && <Button variant="outline" onClick={() => setTagging(true)}><Tag /> Luggage tags</Button>}
        <p className="text-sm text-muted-foreground">Drag items between bags, or tap one to move it.</p>
      </div>

      <AnimatePresence initial={false}>
        {warnings.map((w) => (
          <motion.div key={w.itemId} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className={cn("flex flex-wrap items-center gap-3 rounded-xl border p-4", w.severity === "blocker" ? "border-destructive/40 bg-destructive/5" : "border-warning/40 bg-warning/5")}>
              {w.severity === "blocker" ? <ShieldAlert className="h-5 w-5 text-destructive" /> : <TriangleAlert className="h-5 w-5 text-warning" />}
              <p className="min-w-48 flex-1 text-sm"><strong className="block text-base">{w.itemName}</strong>{w.message}</p>
              {w.moveTo && <Button size="sm" variant="outline" onClick={() => move(w.itemId, w.moveTo!.id)}>Move to {w.moveTo.name}</Button>}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        {loads.map(({ bag, items, grams, limitGrams, over: tooHeavy, ratio }) => {
          const Icon = BAG_TYPES[bag.type].icon;
          const ideas = tooHeavy ? lighterIdeas(items) : [];
          return (
            <section key={bag.id} {...dropZone(bag.id)} className={cn("rounded-2xl border bg-card p-5 transition-all", over === bag.id ? "border-meter ring-4 ring-meter/20" : "border-border")}>
              <div className="flex items-center gap-3">
                <Icon className="h-6 w-6 text-brand" />
                <h3 className="flex-1 truncate text-lg font-bold">{bag.name}</h3>
                <Button variant="ghost" size="icon" aria-label={`Settings for ${bag.name}`} onClick={() => setEditing(bag.id)}><Settings2 /></Button>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <p className="text-2xl font-bold">{(grams / 1000).toFixed(1)} kg</p>
                <p className={cn("text-sm", tooHeavy ? "font-semibold text-destructive" : "text-muted-foreground")}>{limitGrams === 0 ? "No limit" : tooHeavy ? `${formatWeight(grams - limitGrams)} too heavy` : `${formatWeight(limitGrams - grams)} left of ${bag.limitKg} kg`}</p>
              </div>
              {limitGrams > 0 && (
                <div className={cn("mt-2 h-2.5 overflow-hidden rounded-full", tooHeavy ? "bg-destructive/15" : ratio > 0.9 ? "bg-warning/15" : "bg-meter/15")} role="meter" aria-label={`Weight of ${bag.name}`} aria-valuemin={0} aria-valuemax={bag.limitKg} aria-valuenow={grams / 1000} aria-valuetext={`${(grams / 1000).toFixed(1)} of ${bag.limitKg} kg`}>
                  <motion.div className={cn("h-full rounded-full", tooHeavy ? "bg-destructive" : ratio > 0.9 ? "bg-warning" : "bg-meter")} initial={false} animate={{ width: `${Math.min(100, ratio * 100)}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
                </div>
              )}
              {ideas.length > 0 && (
                <div className="mt-4 rounded-xl bg-muted p-4 text-sm">
                  <p className="mb-2 flex items-center gap-2 font-semibold"><Feather className="h-4 w-4 text-brand" /> Easy ways to lose weight</p>
                  <ul className="space-y-1">{ideas.map((i) => <li key={i.itemId} className="flex justify-between gap-3"><span>{i.name}: <span className="text-muted-foreground">{i.how}</span></span><span className="shrink-0 font-medium">−{formatWeight(i.savedGrams)}</span></li>)}</ul>
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {items.length ? items.map((item) => <ItemChip key={item.id} item={item} />) : <p className="w-full rounded-xl border-2 border-dashed border-border py-6 text-center text-sm text-muted-foreground">Empty. Drop something here.</p>}
              </div>
            </section>
          );
        })}
      </div>

      {(loose.length > 0 || trip.bags.length === 0) && (
        <section {...dropZone(null)} className={cn("rounded-2xl border-2 border-dashed p-5", over === "loose" ? "border-meter" : "border-border")}>
          <h3 className="text-lg font-bold">Not in a bag</h3>
          <p className="mb-4 text-sm text-muted-foreground">{trip.bags.length === 0 ? "Add a bag to see its weight." : "Things you wear or carry, or that have no suitable bag."}</p>
          <div className="flex flex-wrap gap-2">{loose.map((item) => <ItemChip key={item.id} item={item} />)}</div>
        </section>
      )}
      <p className="text-sm text-muted-foreground">Weights are typical values. Edit an item to enter the real one.</p>

      {tagging && <TagDialog trip={trip} onClose={() => setTagging(false)} />}
      {editBag && (
        <BagDialog bag={editBag} onClose={() => setEditing(null)}
          onSave={(bag) => { updateTrip(trip.id, (t) => ({ bags: t.bags.map((b) => (b.id === bag.id ? bag : b)) })); setEditing(null); }}
          onRemove={() => { updateTrip(trip.id, (t) => ({ bags: t.bags.filter((b) => b.id !== editBag.id), items: t.items.map((i) => (i.bagId === editBag.id ? { ...i, bagId: null } : i)) })); setEditing(null); }} />
      )}
    </div>
  );
};

export default BagsTab;
