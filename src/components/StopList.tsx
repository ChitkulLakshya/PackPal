import { GripVertical, X } from "lucide-react";
import { Reorder, useDragControls } from "framer-motion";
import type { KeyboardEvent } from "react";
import type { Stop } from "@/lib/types";

interface StopListProps {
  stops: Stop[];
  onChange: (stops: Stop[]) => void;
}

const Row = ({ stop, index, onRemove, onMove }: { stop: Stop; index: number; onRemove: () => void; onMove: (by: number) => void }) => {
  const controls = useDragControls();
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    onMove(event.key === "ArrowUp" ? -1 : 1);
  };
  return (
    <Reorder.Item value={stop} dragListener={false} dragControls={controls} className="flex items-center gap-2 rounded-lg border border-border bg-card py-1 pl-1 pr-2">
      <button type="button" className="cursor-grab touch-none rounded p-2 text-muted-foreground hover:text-foreground active:cursor-grabbing" aria-label={`Move ${stop.name}. Use the arrow keys.`} onPointerDown={(e) => controls.start(e)} onKeyDown={onKeyDown}>
        <GripVertical className="h-4 w-4" />
      </button>
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground" aria-hidden>{index + 1}</span>
      <span className="min-w-0 flex-1 truncate"><span className="font-medium">{stop.name}</span>{stop.country && <span className="ml-2 text-sm text-muted-foreground">{stop.country}</span>}</span>
      <button type="button" className="rounded p-2 text-muted-foreground hover:text-destructive" aria-label={`Remove ${stop.name}`} onClick={onRemove}><X className="h-4 w-4" /></button>
    </Reorder.Item>
  );
};

const StopList = ({ stops, onChange }: StopListProps) => {
  const move = (index: number, by: number) => {
    const target = index + by;
    if (target < 0 || target >= stops.length) return;
    const next = [...stops];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  if (stops.length === 0) return null;
  return (
    <Reorder.Group axis="y" values={stops} onReorder={onChange} className="space-y-2">
      {stops.map((stop, i) => (
        <Row key={stop.id} stop={stop} index={i} onRemove={() => onChange(stops.filter((s) => s.id !== stop.id))} onMove={(by) => move(i, by)} />
      ))}
    </Reorder.Group>
  );
};

export default StopList;
