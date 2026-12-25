import type { ActivityId, BagType, TripType } from "./types";

export interface Template {
  id: string;
  title: string;
  blurb: string;
  emoji: string;
  tripType: TripType;
  activities: ActivityId[];
  days: number;
  international: boolean;
  laundry: boolean;
  bags: BagType[];
  /** Weather the preview assumes; a real trip uses the real forecast. */
  climate: { min: number; max: number; rainyDays: number; snowyDays: number; uvMax: number };
  tip: string;
}

export const TEMPLATES: Template[] = [
  { id: "beach-week", title: "Beach week", blurb: "Sun, salt and very little else", emoji: "🏝️", tripType: "leisure", activities: ["beach"], days: 7, international: false, laundry: false, bags: ["cabin", "personal"], climate: { min: 23, max: 32, rainyDays: 0, snowyDays: 0, uvMax: 10 }, tip: "Two swimsuits means one is always dry." },
  { id: "weekend-city", title: "City weekend", blurb: "Two nights with one small bag", emoji: "🏙️", tripType: "leisure", activities: [], days: 3, international: false, laundry: false, bags: ["cabin"], climate: { min: 12, max: 21, rainyDays: 1, snowyDays: 0, uvMax: 4 }, tip: "One pair of comfortable shoes beats two smart ones." },
  { id: "carry-on-europe", title: "Two weeks, one cabin bag", blurb: "Pack for five days and wash twice", emoji: "🎒", tripType: "solo", activities: ["photography"], days: 14, international: true, laundry: true, bags: ["cabin", "personal"], climate: { min: 11, max: 24, rainyDays: 3, snowyDays: 0, uvMax: 6 }, tip: "Stick to two colours so that everything matches everything." },
  { id: "mountain-trek", title: "Mountain trek", blurb: "Layers for cold mornings and warm climbs", emoji: "🥾", tripType: "adventure", activities: ["hiking", "camping"], days: 6, international: false, laundry: false, bags: ["checked", "cabin"], climate: { min: 1, max: 15, rainyDays: 2, snowyDays: 0, uvMax: 7 }, tip: "Wear your boots on the way. They are the heaviest thing you own." },
  { id: "ski-trip", title: "Ski trip", blurb: "Warm, dry and ready for first lift", emoji: "⛷️", tripType: "adventure", activities: ["snow"], days: 6, international: true, laundry: false, bags: ["checked", "cabin"], climate: { min: -9, max: 1, rainyDays: 0, snowyDays: 3, uvMax: 3 }, tip: "Keep goggles and gloves in your cabin bag in case the suitcase is late." },
  { id: "work-trip", title: "Work trip", blurb: "In, out and wrinkle-free", emoji: "💼", tripType: "business", activities: ["work", "fitness"], days: 3, international: false, laundry: false, bags: ["cabin", "personal"], climate: { min: 14, max: 23, rainyDays: 0, snowyDays: 0, uvMax: 4 }, tip: "Hang shirts in the bathroom while you shower to loosen the creases." },
  { id: "with-baby", title: "First trip with a baby", blurb: "Everything small people insist on", emoji: "🍼", tripType: "family", activities: ["baby"], days: 5, international: false, laundry: true, bags: ["checked", "cabin", "personal"], climate: { min: 18, max: 27, rainyDays: 1, snowyDays: 0, uvMax: 6 }, tip: "Put a full change of clothes for you, not just the baby, in your cabin bag." },
  { id: "road-trip", title: "Road trip", blurb: "Snacks within reach, tent in the back", emoji: "🚐", tripType: "leisure", activities: ["roadtrip", "camping"], days: 5, international: false, laundry: false, bags: ["checked", "personal"], climate: { min: 10, max: 25, rainyDays: 1, snowyDays: 0, uvMax: 6 }, tip: "Pack a separate overnight bag so you never have to unload the whole car." },
];
