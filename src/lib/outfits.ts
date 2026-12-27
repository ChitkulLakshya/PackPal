import type { TripItem, WeatherDay } from "./types";
import { isSnow, isWet } from "./weather";

/** What to put on for one day of the trip, chosen from what is on the list. */
export function wearOn(day: WeatherDay, items: Pick<TripItem, "name">[]): string[] {
  const hot = day.max >= 26;
  const cold = day.min < 10;
  const wet = isWet(day);
  const snow = isSnow(day.code);
  /** Each line is one thing to wear; the first match on the list wins. */
  const wanted: (RegExp | false)[] = [
    day.min < 3 && /thermal/i,
    /t-shirts/i,
    cold && /sweater|fleece/i,
    hot ? /shorts|skirts/i : /trousers|jeans/i,
    snow ? /ski jacket|insulated jacket/i : wet ? /rain jacket/i : cold ? /insulated jacket|light jacket/i : day.min < 18 && /light jacket/i,
    snow ? /waterproof boots|hiking boots/i : hot && !wet ? /sandals|flip-flops/i : /walking shoes|hiking boots/i,
    day.max < 5 && /warm hat/i,
    day.max < 5 && /gloves/i,
    hot && !wet && /sun hat|cap\b/i,
    wet && !snow && /umbrella/i,
  ];
  const found = wanted.flatMap((pattern) => (pattern ? items.find((i) => pattern.test(i.name))?.name ?? [] : []));
  return [...new Set(found)];
}
