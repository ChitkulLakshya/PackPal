import {
  Baby, Backpack, BookOpen, Briefcase, Camera, Car, Dumbbell, FileText, HeartPulse, Laptop, Luggage, Mountain,
  Package, Plug, Shirt, ShoppingBag, Snowflake, Sparkles, Tent, Waves, type LucideIcon,
} from "lucide-react";
import type { ActivityId, BagType, CategoryId, TripType } from "./types";

export const TRIP_TYPES: { id: TripType; label: string; emoji: string }[] = [
  { id: "leisure", label: "Leisure", emoji: "🏖️" },
  { id: "business", label: "Business", emoji: "💼" },
  { id: "adventure", label: "Adventure", emoji: "⛰️" },
  { id: "family", label: "Family", emoji: "👨‍👩‍👧‍👦" },
  { id: "romantic", label: "Romantic", emoji: "💑" },
  { id: "solo", label: "Solo travel", emoji: "🧳" },
];
export const tripTypeInfo = (id: TripType) => TRIP_TYPES.find((t) => t.id === id) ?? TRIP_TYPES[0];

export const ACTIVITIES: { id: ActivityId; label: string; icon: LucideIcon }[] = [
  { id: "beach", label: "Beach & swimming", icon: Waves },
  { id: "hiking", label: "Hiking", icon: Mountain },
  { id: "camping", label: "Camping", icon: Tent },
  { id: "snow", label: "Snow sports", icon: Snowflake },
  { id: "fitness", label: "Gym & running", icon: Dumbbell },
  { id: "photography", label: "Photography", icon: Camera },
  { id: "work", label: "Working", icon: Laptop },
  { id: "formal", label: "Dressing up", icon: Sparkles },
  { id: "roadtrip", label: "Road trip", icon: Car },
  { id: "baby", label: "With a baby", icon: Baby },
];

export const CATEGORIES: { id: CategoryId; label: string; icon: LucideIcon }[] = [
  { id: "documents", label: "Documents & money", icon: FileText },
  { id: "clothing", label: "Clothing", icon: Shirt },
  { id: "toiletries", label: "Toiletries", icon: ShoppingBag },
  { id: "health", label: "Health", icon: HeartPulse },
  { id: "electronics", label: "Electronics", icon: Plug },
  { id: "gear", label: "Activity gear", icon: Backpack },
  { id: "kids", label: "Baby & kids", icon: Baby },
  { id: "other", label: "Everything else", icon: Package },
];
export const categoryInfo = (id: CategoryId) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

export const BAG_TYPES: Record<BagType, { label: string; hint: string; icon: LucideIcon; limitKg: number; emptyKg: number }> = {
  personal: { label: "Personal item", hint: "Goes under the seat", icon: BookOpen, limitKg: 5, emptyKg: 0.7 },
  cabin: { label: "Cabin bag", hint: "Goes in the overhead locker", icon: Briefcase, limitKg: 7, emptyKg: 2.2 },
  checked: { label: "Checked bag", hint: "Travels in the hold", icon: Luggage, limitKg: 23, emptyKg: 3.5 },
};
