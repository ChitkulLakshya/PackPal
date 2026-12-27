import { Loader2, MapPin, Search } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";
import { searchLandmarks, searchPlaces, type Place } from "@/lib/geo";
import { cn } from "@/lib/utils";

interface PlaceSearchProps {
  id?: string;
  onSelect: (place: Place) => void;
  placeholder?: string;
  autoFocus?: boolean;
}

/** Type-ahead place search that also works from the keyboard. */
const PlaceSearch = ({ id, onSelect, placeholder = "Search for a city", autoFocus }: PlaceSearchProps) => {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [landmarks, setLandmarks] = useState(false);
  const request = useRef<AbortController | null>(null);

  const run = async (search: typeof searchPlaces, text: string) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setState("loading");
    try {
      const found = await search(text, controller.signal);
      if (controller.signal.aborted) return;
      setPlaces(found);
      setActive(0);
      setState("done");
    } catch {
      if (controller.signal.aborted) return;
      setPlaces([]);
      setState("error");
    }
  };

  useEffect(() => {
    setLandmarks(false);
    if (query.trim().length < 2) {
      request.current?.abort();
      setPlaces([]);
      setState("idle");
      return;
    }
    const timer = setTimeout(() => void run(searchPlaces, query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => () => request.current?.abort(), []);

  const choose = (place: Place) => {
    onSelect(place);
    setQuery("");
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") setOpen(false);
    if (event.key === "Enter" && query.trim()) {
      // Never submit the surrounding form from the search box.
      event.preventDefault();
      if (open && places[active]) choose(places[active]);
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      if (places.length) setActive((i) => (i + (event.key === "ArrowDown" ? 1 : -1) + places.length) % places.length);
    }
  };

  const showPanel = open && state !== "idle" && !(state === "loading" && places.length === 0);

  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        id={id}
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showPanel && places.length ? `${listId}-${active}` : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        value={query}
        placeholder={placeholder}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="px-10"
      />
      {state === "loading" && <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-muted-foreground" />}
      {showPanel && (
        <div className="absolute z-40 mt-2 max-h-72 w-full animate-scale-in overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-xl">
          <ul id={listId} role="listbox" aria-label="Places">
            {places.map((place, i) => (
              <li
                key={`${place.lat},${place.lon},${i}`}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                // Mouse down, because the input loses focus before a click arrives.
                onMouseDown={(e) => { e.preventDefault(); choose(place); }}
                className={cn("flex cursor-pointer items-start gap-2 rounded-md px-3 py-2", i === active && "bg-muted")}
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{place.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{place.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          {state !== "loading" && places.length === 0 && (
            <p className="px-3 py-2 text-sm text-muted-foreground" role="status">
              {state === "error" ? "Place search is not reachable right now. Try again in a moment." : `Nothing found for “${query}”.`}
            </p>
          )}
          {state === "done" && !landmarks && (
            <button type="button" className="w-full rounded-md px-3 py-2 text-left text-sm font-medium text-brand hover:bg-muted" onClick={() => { setLandmarks(true); void run(searchLandmarks, query); }}>
              Search villages and landmarks for “{query}”
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default PlaceSearch;
