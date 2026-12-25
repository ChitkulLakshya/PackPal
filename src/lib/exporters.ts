import { formatWeight, itemWeight } from "./baggage";
import { CATEGORIES, categoryInfo } from "./constants";
import { formatRange, shiftDay } from "./dates";
import type { Trip } from "./types";

export const tripTitle = (trip: Pick<Trip, "stops">): string => trip.stops.map((s) => s.name).join(" → ");

const travellerName = (trip: Trip, id: string | null) => trip.travellers.find((t) => t.id === id)?.name ?? "";

export function toText(trip: Trip): string {
  const lines = [`Packing list: ${tripTitle(trip)}`, formatRange(trip.startDate, trip.endDate)];
  for (const category of CATEGORIES) {
    const items = trip.items.filter((i) => i.category === category.id);
    if (items.length === 0) continue;
    lines.push("", category.label.toUpperCase());
    for (const item of items) {
      const who = travellerName(trip, item.travellerId);
      lines.push(`[${item.packed ? "x" : " "}] ${item.name}${item.qty > 1 ? ` x${item.qty}` : ""}${who ? ` (${who})` : ""}`);
    }
  }
  const total = trip.items.reduce((sum, item) => sum + itemWeight(item), 0);
  lines.push("", `Estimated weight: ${formatWeight(total)}`);
  return lines.join("\n");
}

const csvCell = (value: string | number): string => {
  let text = String(value);
  // Spreadsheets run cells that start with these characters as formulas.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function toCsv(trip: Trip): string {
  const rows: (string | number)[][] = [["Item", "Category", "Quantity", "Weight each (g)", "Bag", "Traveller", "Essential", "Packed"]];
  for (const item of trip.items) {
    rows.push([
      item.name,
      categoryInfo(item.category).label,
      item.qty,
      item.weight,
      trip.bags.find((b) => b.id === item.bagId)?.name ?? "",
      travellerName(trip, item.travellerId),
      item.essential ? "yes" : "no",
      item.packed ? "yes" : "no",
    ]);
  }
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

const icsText = (text: string) => text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsDay = (day: string) => day.replace(/-/g, "");

/** Calendar lines may be at most 75 bytes, so longer ones continue on the next line. */
const fold = (line: string): string => {
  const encoder = new TextEncoder();
  const out: string[] = [];
  let current = "";
  for (const char of line) {
    if (encoder.encode(current + char).length > 73) {
      out.push(current);
      current = "";
    }
    current += char;
  }
  return [...out, current].join("\r\n ");
};

/** The trip plus every open to-do as all-day events, with a reminder on the to-dos. */
export function toIcs(trip: Trip, now = new Date()): string {
  const stampTime = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const event = (uid: string, start: string, end: string, title: string, alarm: boolean) => [
    "BEGIN:VEVENT",
    `UID:${uid}@packpal`,
    `DTSTAMP:${stampTime}`,
    `DTSTART;VALUE=DATE:${icsDay(start)}`,
    // The end day is exclusive in calendar files.
    `DTEND;VALUE=DATE:${icsDay(shiftDay(end, 1))}`,
    `SUMMARY:${icsText(title)}`,
    ...(alarm ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(title)}`, "TRIGGER:PT9H", "END:VALARM"] : []),
    "END:VEVENT",
  ];
  const title = tripTitle(trip);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PackPal//Trip//EN",
    "CALSCALE:GREGORIAN",
    ...event(trip.id, trip.startDate, trip.endDate, `Trip: ${title}`, false),
    ...trip.tasks
      .filter((t) => !t.done)
      .flatMap((t) => {
        const day = shiftDay(trip.startDate, t.offsetDays);
        return event(t.id, day, day, `${t.title} (${title})`, true);
      }),
    "END:VCALENDAR",
  ];
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

export const fileName = (trip: Trip, extension: string): string =>
  `packpal-${tripTitle(trip).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "trip"}.${extension}`;

export function download(name: string, content: string, type: string): void {
  // The byte-order mark makes Excel read the file as UTF-8.
  const url = URL.createObjectURL(new Blob([type === "text/csv" ? `\uFEFF${content}` : content], { type: `${type};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
