import { newId } from "./ids";
import type { Trip, TripTask } from "./types";

const task = (offsetDays: number, title: string): TripTask => ({ id: newId(), title, offsetDays, done: false, custom: false });

export function defaultTasks(trip: Pick<Trip, "international" | "activities">): TripTask[] {
  const tasks = [
    task(-14, "Check what you already own and order anything missing"),
    task(-7, "Tell your bank you are travelling"),
    task(-5, "Refill prescriptions"),
    task(-3, "Do laundry so everything you want to take is clean"),
    task(-2, "Start packing"),
    task(-1, "Check in online and save your boarding pass"),
    task(-1, "Charge your devices and power bank"),
    task(-1, "Weigh your bags"),
    task(0, "Empty the bins and fridge"),
    task(0, "Lock up and check you have your keys, wallet and phone"),
  ];
  if (trip.international) {
    tasks.push(
      task(-60, "Check your passport has at least six months left"),
      task(-45, "Look up visa and entry rules"),
      task(-30, "Ask a doctor about vaccinations"),
      task(-14, "Buy travel insurance"),
      task(-3, "Get some local currency"),
      task(-1, "Set up roaming or an eSIM")
    );
  }
  if (trip.activities.includes("roadtrip")) tasks.push(task(-3, "Check tyres, oil and washer fluid"));
  if (trip.activities.includes("hiking") || trip.activities.includes("camping")) tasks.push(task(-2, "Download offline maps"));
  return sortTasks(tasks);
}

export const sortTasks = (tasks: TripTask[]): TripTask[] => [...tasks].sort((a, b) => a.offsetDays - b.offsetDays);
