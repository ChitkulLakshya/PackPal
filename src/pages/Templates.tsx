import { ArrowRight, Lightbulb } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Reveal from "@/components/motion/Reveal";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatWeight, itemWeight } from "@/lib/baggage";
import { BAG_TYPES, CATEGORIES } from "@/lib/constants";
import { shiftDay, today } from "@/lib/dates";
import { generatePackingList } from "@/lib/packingEngine";
import { TEMPLATES, type Template } from "@/lib/templates";

const preview = (t: Template) => {
  const startDate = today();
  return generatePackingList({
    ...t, startDate, endDate: shiftDay(startDate, t.days - 1), travellers: [],
    weather: { source: "climate", windMax: 0, fetchedAt: "", stops: [], ...t.climate },
  }).items;
};

const Templates = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState<Template | null>(null);
  const lists = useMemo(() => new Map(TEMPLATES.map((t) => [t.id, preview(t)])), []);
  const items = open ? lists.get(open.id)! : [];

  return (
    <div className="container px-4 py-12">
      <PageHeader title="Templates">Pick the trip that looks most like yours. Your own dates and weather adjust the list from there.</PageHeader>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {TEMPLATES.map((t, i) => {
          const list = lists.get(t.id)!;
          return (
            <Reveal key={t.id} delay={(i % 4) * 0.06}>
              <button type="button" onClick={() => setOpen(t)} className="group flex h-full w-full flex-col rounded-2xl border border-border bg-card p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="text-5xl transition-transform duration-300 group-hover:scale-110" aria-hidden>{t.emoji}</span>
                <h2 className="mt-5 text-xl font-bold">{t.title}</h2>
                <p className="mt-1 flex-1 text-muted-foreground">{t.blurb}</p>
                <p className="mt-5 text-sm font-medium">{t.days} days, {list.length} items, about {formatWeight(list.reduce((sum, item) => sum + itemWeight(item), 0))}</p>
              </button>
            </Reveal>
          );
        })}
      </div>

      <Dialog open={!!open} onOpenChange={(value) => !value && setOpen(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl">{open.emoji} {open.title}</DialogTitle>
                <DialogDescription>{open.days} days with {open.bags.map((b) => BAG_TYPES[b].label.toLowerCase()).join(" and ")}, assuming {open.climate.min} to {open.climate.max}°C.</DialogDescription>
              </DialogHeader>
              <p className="flex gap-3 rounded-lg bg-muted p-4 text-sm"><Lightbulb className="h-5 w-5 shrink-0 text-brand" /> {open.tip}</p>
              <div className="gap-8 sm:columns-2">
                {CATEGORIES.map((c) => {
                  const inside = items.filter((item) => item.category === c.id);
                  return inside.length > 0 && (
                    <div key={c.id} className="mb-5 break-inside-avoid">
                      <h3 className="mb-1.5 flex items-center gap-2 font-semibold"><c.icon className="h-4 w-4 text-brand" /> {c.label}</h3>
                      <ul className="space-y-0.5 text-sm text-muted-foreground">
                        {inside.map((item) => <li key={item.id}>{item.name}{item.qty > 1 && ` ×${item.qty}`}</li>)}
                      </ul>
                    </div>
                  );
                })}
              </div>
              <Button variant="hero" size="lg" onClick={() => navigate(`/new-trip?template=${open.id}`)}>Use this template <ArrowRight /></Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Templates;
