import { useMemo } from "react";
import { contactCard, qrPath, type TagOwner } from "@/lib/luggageTag";
import { cn } from "@/lib/utils";

/** Always dark on white, because phone cameras need it and printers save ink. */
const LuggageTag = ({ owner, bag, to, className }: { owner: TagOwner; bag: string; to: string; className?: string }) => {
  const { size, path } = useMemo(() => qrPath(contactCard(owner)), [owner]);
  return (
    <div className={cn("relative w-72 overflow-hidden rounded-[1.4rem] border-2 border-[#26343d] bg-white text-[#26343d]", className)}>
      <div className="flex h-12 items-center justify-center bg-[#80ff80] [print-color-adjust:exact]"><span className="h-5 w-12 rounded-full border-2 border-[#26343d] bg-white" /></div>
      <div className="px-5 pb-5 pt-4">
        <p className="truncate font-display text-2xl font-extrabold leading-tight">{owner.name || "Your name"}</p>
        <p className="truncate text-lg font-semibold tabular-nums">{owner.phone || owner.email || "Your phone number"}</p>
        <div className="mt-3 flex items-end gap-4">
          <svg viewBox={`0 0 ${size} ${size}`} className="h-32 w-32 shrink-0" shapeRendering="crispEdges" role="img" aria-label="QR code with your contact details"><path d={path} fill="#101820" /></svg>
          <div className="min-w-0 pb-1 text-sm leading-snug">
            <p className="font-semibold">Found my bag?</p>
            <p>Scan this to reach me.</p>
            <p className="mt-2 line-clamp-2 font-semibold">{bag}</p>
            <p className="truncate">{to}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LuggageTag;
