export type TripType = "leisure" | "business" | "adventure" | "family" | "romantic" | "solo";

export type ActivityId =
  | "beach"
  | "hiking"
  | "camping"
  | "snow"
  | "fitness"
  | "photography"
  | "work"
  | "formal"
  | "roadtrip"
  | "baby";

export type CategoryId =
  | "documents"
  | "clothing"
  | "toiletries"
  | "health"
  | "electronics"
  | "gear"
  | "kids"
  | "other";

export type BagType = "personal" | "cabin" | "checked";

export interface Stop {
  id: string;
  name: string;
  country?: string;
  lat: number | null;
  lon: number | null;
}

export interface Traveller {
  id: string;
  name: string;
}

export interface Bag {
  id: string;
  name: string;
  type: BagType;
  /** Allowance in kg, including the bag itself. 0 means no limit. */
  limitKg: number;
  /** What the empty bag weighs, in kg. */
  emptyKg: number;
}

export interface TripItem {
  id: string;
  name: string;
  category: CategoryId;
  qty: number;
  /** Grams for a single piece. */
  weight: number;
  packed: boolean;
  /** Checked again before travelling home. */
  returned: boolean;
  essential: boolean;
  /** Marked in the trip review as "never used". */
  unused: boolean;
  custom: boolean;
  bagId: string | null;
  travellerId: string | null;
  /** Why PackPal suggested it. */
  reason: string;
}

export interface TripTask {
  id: string;
  title: string;
  /** Days relative to departure: -7 is a week before. */
  offsetDays: number;
  done: boolean;
  custom: boolean;
}

export interface WeatherDay {
  date: string;
  code: number;
  min: number;
  max: number;
  rain: number;
  rainChance: number | null;
}

export interface TripWeather {
  /** "climate" is the same dates last year, used when the trip is too far off to forecast. */
  source: "forecast" | "climate";
  min: number;
  max: number;
  rainyDays: number;
  snowyDays: number;
  uvMax: number | null;
  windMax: number;
  fetchedAt: string;
  stops: { name: string; days: WeatherDay[] }[];
}

export interface Trip {
  id: string;
  createdAt: string;
  updatedAt: string;
  stops: Stop[];
  tripType: TripType;
  activities: ActivityId[];
  /** Local calendar dates, YYYY-MM-DD. */
  startDate: string;
  endDate: string;
  international: boolean;
  laundry: boolean;
  travellers: Traveller[];
  bags: Bag[];
  items: TripItem[];
  tasks: TripTask[];
  weather: TripWeather | null;
  notes: string;
  forgotten: string[];
  reviewedAt: string | null;
}
