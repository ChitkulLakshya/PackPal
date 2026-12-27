import { Printer } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import LuggageTag from "@/components/LuggageTag";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loadOwner, saveOwner } from "@/lib/luggageTag";
import type { Trip } from "@/lib/types";

/** One tag per bag, to print, cut out and fold into a holder. */
const TagDialog = ({ trip, onClose }: { trip: Trip; onClose: () => void }) => {
  const [owner, setOwner] = useState(loadOwner);
  const to = trip.stops[trip.stops.length - 1]?.name ?? "";
  const ready = owner.name.trim() !== "" && (owner.phone.trim() !== "" || owner.email.trim() !== "");
  const change = (field: keyof typeof owner) => (event: React.ChangeEvent<HTMLInputElement>) => setOwner({ ...owner, [field]: event.target.value });

  useEffect(() => { saveOwner(owner); }, [owner]);
  // While this is open, printing gives the tags and not the packing list.
  useEffect(() => {
    document.body.classList.add("printing-tags");
    return () => document.body.classList.remove("printing-tags");
  }, []);

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-h-dvh max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Luggage tags</DialogTitle>
            <DialogDescription>Whoever finds your bag scans the code and gets your contact details, even without a connection. They stay in this browser.</DialogDescription>
          </DialogHeader>
          <div className="grid items-center gap-6 sm:grid-cols-2">
            <div className="space-y-4">
              <div className="space-y-2"><Label htmlFor="tag-name">Name</Label><Input id="tag-name" autoComplete="name" maxLength={60} value={owner.name} onChange={change("name")} /></div>
              <div className="space-y-2"><Label htmlFor="tag-phone">Phone, with country code</Label><Input id="tag-phone" type="tel" autoComplete="tel" maxLength={24} placeholder="+91 98765 43210" value={owner.phone} onChange={change("phone")} /></div>
              <div className="space-y-2"><Label htmlFor="tag-email">Email (optional)</Label><Input id="tag-email" type="email" autoComplete="email" maxLength={80} value={owner.email} onChange={change("email")} /></div>
              <p className="text-sm text-muted-foreground">Leave your home address off. It tells people nobody is there.</p>
              <Button className="w-full" disabled={!ready} onClick={() => window.print()}><Printer /> Print {trip.bags.length === 1 ? "the tag" : `${trip.bags.length} tags`}</Button>
              {!ready && <p className="text-sm text-muted-foreground">Add your name and a phone number or email to print.</p>}
            </div>
            <LuggageTag owner={owner} bag={trip.bags[0]?.name ?? ""} to={to} className="mx-auto w-full max-w-72" />
          </div>
        </DialogContent>
      </Dialog>
      {createPortal(
        <div className="print-tags hidden flex-wrap gap-6 p-4">
          {trip.bags.map((bag) => <LuggageTag key={bag.id} owner={owner} bag={bag.name} to={to} className="break-inside-avoid" />)}
        </div>,
        document.body
      )}
    </>
  );
};

export default TagDialog;
