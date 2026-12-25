import { CalendarPlus, Download, FileSpreadsheet, FileText, Link2, Pencil, Printer, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { download, fileName, toCsv, toIcs, toText, tripTitle } from "@/lib/exporters";
import { shareUrl } from "@/lib/share";
import type { Trip } from "@/lib/types";

const copy = async (text: string, message: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch {
    toast.error("Your browser blocked copying. Try exporting instead.");
  }
};

const TripActions = ({ trip, onEdit }: { trip: Trip; onEdit: () => void }) => {
  const share = async () => {
    try {
      const url = await shareUrl(trip);
      // Touch devices have a share sheet worth using. Desktop ones mostly do not.
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: `Packing list for ${tripTitle(trip)}`, url });
        return;
      }
      await copy(url, "Link copied. Anyone who has it can see the list.");
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast.error("Could not create a link in this browser. Try copying the list as text.");
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={onEdit}><Pencil /> Edit trip</Button>
      <Button variant="outline" onClick={() => void share()}><Share2 /> Share</Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="outline"><Download /> Export</Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setTimeout(() => window.print(), 100)}><Printer className="mr-2 h-4 w-4" /> Print or save as PDF</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void copy(toText(trip), "List copied")}><FileText className="mr-2 h-4 w-4" /> Copy as text</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => download(fileName(trip, "csv"), toCsv(trip), "text/csv")}><FileSpreadsheet className="mr-2 h-4 w-4" /> Spreadsheet (CSV)</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => download(fileName(trip, "ics"), toIcs(trip), "text/calendar")}><CalendarPlus className="mr-2 h-4 w-4" /> Calendar (ICS)</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void shareUrl(trip).then((url) => copy(url, "Link copied")).catch(() => toast.error("Could not create a link in this browser."))}><Link2 className="mr-2 h-4 w-4" /> Copy link</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export default TripActions;
