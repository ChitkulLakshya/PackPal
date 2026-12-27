import { CATEGORIES } from "@/lib/constants";
import { formatRange } from "@/lib/dates";
import { tripTitle } from "@/lib/exporters";
import type { Trip } from "@/lib/types";

/** Only visible on paper. */
const PrintList = ({ trip }: { trip: Trip }) => (
  <div className="print-only hidden">
    <h1 className="text-2xl font-bold">{tripTitle(trip)}</h1>
    <p className="mb-4">{formatRange(trip.startDate, trip.endDate)}</p>
    <div className="columns-2 gap-8 text-sm">
      {CATEGORIES.map((c) => {
        const items = trip.items.filter((i) => i.category === c.id);
        return items.length > 0 && (
          <div key={c.id} className="mb-4 break-inside-avoid">
            <h2 className="mb-1 border-b font-bold">{c.label}</h2>
            <ul>
              {items.map((i) => {
                const who = trip.travellers.length > 1 && trip.travellers.find((t) => t.id === i.travellerId)?.name;
                return <li key={i.id}>{i.packed ? "☑" : "☐"} {i.name}{i.qty > 1 && ` ×${i.qty}`}{who && ` (${who})`}</li>;
              })}
            </ul>
          </div>
        );
      })}
    </div>
  </div>
);

export default PrintList;
