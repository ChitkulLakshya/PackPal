import { useState, type FormEvent } from "react";
import PlaceSearch from "@/components/PlaceSearch";
import StopList from "@/components/StopList";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ACTIVITIES, TRIP_TYPES } from "@/lib/constants";
import { isDay } from "@/lib/dates";
import { newId } from "@/lib/ids";
import { updateTrip } from "@/lib/tripStore";
import type { Trip, TripType } from "@/lib/types";
import { cn } from "@/lib/utils";

const EditTripDialog = ({ trip, onClose }: { trip: Trip; onClose: () => void }) => {
  const [draft, setDraft] = useState({ stops: trip.stops, startDate: trip.startDate, endDate: trip.endDate, tripType: trip.tripType, activities: trip.activities, international: trip.international, laundry: trip.laundry });
  const [error, setError] = useState("");
  const change = (part: Partial<typeof draft>) => { setDraft((d) => ({ ...d, ...part })); setError(""); };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (draft.stops.length === 0) return setError("Add at least one destination.");
    if (!isDay(draft.startDate) || !isDay(draft.endDate)) return setError("Pick both dates.");
    if (draft.endDate < draft.startDate) return setError("The return date is before the departure date.");
    const placeKey = (t: Pick<Trip, "stops" | "startDate" | "endDate">) => JSON.stringify([t.stops.map((s) => [s.lat, s.lon]), t.startDate, t.endDate]);
    // The old weather no longer applies to new places or dates.
    updateTrip(trip.id, (t) => ({ ...draft, weather: placeKey(t) === placeKey(draft) ? t.weather : null }));
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader><DialogTitle>Edit trip</DialogTitle><DialogDescription>Your list stays as it is. If the new plan needs more, you can add it with one tap.</DialogDescription></DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="edit-place">Destinations</Label>
            <PlaceSearch id="edit-place" placeholder="Add a place" onSelect={(p) => change({ stops: [...draft.stops, { id: newId(), name: p.name, country: p.country, lat: p.lat, lon: p.lon }] })} />
            <StopList stops={draft.stops} onChange={(stops) => change({ stops })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label htmlFor="edit-start">Leaving</Label><Input id="edit-start" type="date" value={draft.startDate} onChange={(e) => change({ startDate: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="edit-end">Back home</Label><Input id="edit-end" type="date" min={draft.startDate} value={draft.endDate} onChange={(e) => change({ endDate: e.target.value })} /></div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-type">Trip type</Label>
            <Select value={draft.tripType} onValueChange={(v) => change({ tripType: v as TripType })}>
              <SelectTrigger id="edit-type"><SelectValue /></SelectTrigger>
              <SelectContent>{TRIP_TYPES.map((t) => <SelectItem key={t.id} value={t.id}>{t.emoji} {t.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Activities">
            {ACTIVITIES.map(({ id, label }) => {
              const on = draft.activities.includes(id);
              return <button key={id} type="button" aria-pressed={on} onClick={() => change({ activities: on ? draft.activities.filter((a) => a !== id) : [...draft.activities, id] })} className={cn("rounded-full border px-3 py-1.5 text-sm", on ? "border-primary bg-primary font-medium text-primary-foreground" : "border-border hover:bg-muted")}>{label}</button>;
            })}
          </div>
          <div className="flex items-center justify-between"><Label htmlFor="edit-border">Crossing a border</Label><Switch id="edit-border" checked={draft.international} onCheckedChange={(international) => change({ international })} /></div>
          <div className="flex items-center justify-between"><Label htmlFor="edit-laundry">I can wash clothes there</Label><Switch id="edit-laundry" checked={draft.laundry} onCheckedChange={(laundry) => change({ laundry })} /></div>
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit">Save trip</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditTripDialog;
