import { useQuery } from "@tanstack/react-query";
import { isDay } from "@/lib/dates";
import type { Stop } from "@/lib/types";
import { fetchTripWeather } from "@/lib/weather";

export function useTripWeather(stops: Stop[], startDate: string, endDate: string) {
  const located = stops.filter((s) => s.lat !== null && s.lon !== null);
  return useQuery({
    queryKey: ["weather", located.map((s) => [s.name, s.lat, s.lon]), startDate, endDate],
    queryFn: ({ signal }) => fetchTripWeather(located, startDate, endDate, signal),
    enabled: located.length > 0 && isDay(startDate) && isDay(endDate) && endDate >= startDate,
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });
}
