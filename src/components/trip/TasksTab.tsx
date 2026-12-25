import { AnimatePresence, motion } from "framer-motion";
import { CalendarPlus, Check, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { daysBetween, formatDay, shiftDay, today } from "@/lib/dates";
import { download, fileName, toIcs } from "@/lib/exporters";
import { newId } from "@/lib/ids";
import { sortTasks } from "@/lib/timeline";
import { updateTrip } from "@/lib/tripStore";
import type { Trip, TripTask } from "@/lib/types";
import { cn } from "@/lib/utils";

const Notes = ({ trip }: { trip: Trip }) => {
  const [notes, setNotes] = useState(trip.notes);
  const latest = useRef(notes);
  const saved = useRef(trip.notes);
  latest.current = notes;

  const save = () => {
    if (latest.current === saved.current) return;
    saved.current = latest.current;
    updateTrip(trip.id, { notes: latest.current });
  };
  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => {
    const timer = setTimeout(() => saveRef.current(), 600);
    return () => clearTimeout(timer);
  }, [notes]);
  // Leaving the tab before the timer runs must not lose anything.
  useEffect(() => () => saveRef.current(), []);

  return (
    <div className="space-y-2">
      <Label htmlFor="notes" className="font-display text-xl font-bold">Notes</Label>
      <Textarea id="notes" rows={7} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Booking numbers, gate codes, that café someone told you about…" className="bg-card" />
      <p className="text-xs text-muted-foreground">Notes are never part of a shared link.</p>
    </div>
  );
};

const TasksTab = ({ trip }: { trip: Trip }) => {
  const [title, setTitle] = useState("");
  const [day, setDay] = useState("");
  const now = today();
  const groups = new Map<number, TripTask[]>();
  for (const t of sortTasks(trip.tasks)) groups.set(t.offsetDays, [...(groups.get(t.offsetDays) ?? []), t]);

  const setTasks = (change: (tasks: TripTask[]) => TripTask[]) => updateTrip(trip.id, (t) => ({ tasks: change(t.tasks) }));
  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const offsetDays = day ? daysBetween(trip.startDate, day) : -1;
    setTasks((tasks) => [...tasks, { id: newId(), title: title.trim(), offsetDays: Math.max(-365, Math.min(365, offsetDays)), done: false, custom: true }]);
    setTitle("");
  };

  const when = (offset: number) => (offset === 0 ? "Departure day" : offset === -1 ? "The day before" : offset < 0 ? `${-offset} days before` : `Day ${offset + 1} of the trip`);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground">{trip.tasks.filter((t) => t.done).length} of {trip.tasks.length} done</p>
          <Button variant="outline" size="sm" onClick={() => download(fileName(trip, "ics"), toIcs(trip), "text/calendar")}><CalendarPlus /> Add to my calendar</Button>
        </div>
        <form onSubmit={add} className="mb-8 flex flex-col gap-2 sm:flex-row">
          <Input value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} placeholder="Add a to-do" aria-label="To-do" className="h-11 bg-card" />
          <div className="flex gap-2"><Input type="date" value={day} onChange={(e) => setDay(e.target.value)} aria-label="Due date (the day before you leave if empty)" className="h-11 bg-card sm:w-44" /><Button type="submit" className="h-11" disabled={!title.trim()}><Plus /> Add</Button></div>
        </form>
        <ol className="relative space-y-7 border-l-2 border-border pl-7">
          {[...groups].map(([offset, tasks]) => {
            const date = shiftDay(trip.startDate, offset);
            const allDone = tasks.every((t) => t.done);
            const passed = !allDone && date < now && now <= trip.startDate;
            // Tasks that were already due when the trip was made are not anyone's fault.
            const late = passed && date >= trip.createdAt.slice(0, 10);
            return (
              <li key={offset} className="relative">
                <span aria-hidden className={cn("absolute -left-[37px] top-1 h-4 w-4 rounded-full ring-4 ring-background", allDone ? "bg-meter" : late ? "bg-warning" : date === now ? "bg-secondary" : "bg-muted-foreground/40")} />
                <h3 className="font-bold">{when(offset)} <span className="ml-1 font-sans text-sm font-normal text-muted-foreground">{formatDay(date, "EEE d MMM")}</span>{passed && <span className={cn("ml-2 font-sans text-sm font-semibold", late ? "text-warning" : "text-brand")}>{late ? "Overdue" : "As soon as you can"}</span>}{date === now && !allDone && <span className="ml-2 font-sans text-sm font-semibold text-brand">Today</span>}</h3>
                <ul className="mt-2">
                  <AnimatePresence initial={false}>
                    {tasks.map((task) => (
                      <motion.li key={task.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: 30 }} className="group flex items-center rounded-lg hover:bg-muted/60">
                        <label className="flex flex-1 cursor-pointer items-center gap-3 px-2 py-2">
                          <input type="checkbox" className="peer sr-only" checked={task.done} onChange={() => setTasks((all) => all.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)))} />
                          <span aria-hidden className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2", task.done ? "border-meter bg-meter text-card" : "border-muted-foreground/40")}>{task.done && <Check className="h-3 w-3" strokeWidth={4} />}</span>
                          <span className={cn(task.done && "text-muted-foreground line-through")}>{task.title}</span>
                        </label>
                        <Button variant="ghost" size="icon" className="text-muted-foreground lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100" aria-label={`Delete ${task.title}`} onClick={() => setTasks((all) => all.filter((t) => t.id !== task.id))}><Trash2 /></Button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </li>
            );
          })}
        </ol>
      </div>
      <Notes trip={trip} />
    </div>
  );
};

export default TasksTab;
