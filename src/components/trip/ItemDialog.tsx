import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CATEGORIES } from "@/lib/constants";
import type { CategoryId, Trip, TripItem } from "@/lib/types";

const NONE = "none";

interface ItemDialogProps {
  item: TripItem;
  trip: Trip;
  onSave: (item: TripItem) => void;
  onClose: () => void;
}

const ItemDialog = ({ item, trip, onSave, onClose }: ItemDialogProps) => {
  const [draft, setDraft] = useState(item);
  const [qty, setQty] = useState(String(item.qty));
  const [weight, setWeight] = useState(String(item.weight));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) return;
    onSave({
      ...draft,
      name,
      qty: Math.min(99, Math.max(1, Math.round(Number(qty)) || 1)),
      weight: Math.min(50000, Math.max(0, Math.round(Number(weight)) || 0)),
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>Edit item</DialogTitle><DialogDescription>Weigh it once for a better total.</DialogDescription></DialogHeader>
          <div className="space-y-2"><Label htmlFor="item-name">Name</Label><Input id="item-name" required maxLength={120} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label htmlFor="item-qty">How many</Label><Input id="item-qty" type="number" inputMode="numeric" min={1} max={99} value={qty} onChange={(e) => setQty(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="item-weight">Grams each</Label><Input id="item-weight" type="number" inputMode="numeric" min={0} max={50000} value={weight} onChange={(e) => setWeight(e.target.value)} /></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="item-category">Category</Label>
              <Select value={draft.category} onValueChange={(v) => setDraft({ ...draft, category: v as CategoryId })}>
                <SelectTrigger id="item-category"><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-bag">Bag</Label>
              <Select value={draft.bagId ?? NONE} onValueChange={(v) => setDraft({ ...draft, bagId: v === NONE ? null : v })}>
                <SelectTrigger id="item-bag"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value={NONE}>No bag</SelectItem>{trip.bags.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {trip.travellers.length > 1 && (
              <div className="space-y-2">
                <Label htmlFor="item-person">Who packs it</Label>
                <Select value={draft.travellerId ?? NONE} onValueChange={(v) => setDraft({ ...draft, travellerId: v === NONE ? null : v })}>
                  <SelectTrigger id="item-person"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value={NONE}>Everyone</SelectItem>{trip.travellers.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between"><Label htmlFor="item-essential">Essential</Label><Switch id="item-essential" checked={draft.essential} onCheckedChange={(v) => setDraft({ ...draft, essential: v })} /></div>
          <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit">Save item</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ItemDialog;
