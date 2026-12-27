import { Lightbulb } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import CountUp from "@/components/motion/CountUp";
import Reveal from "@/components/motion/Reveal";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatWeight } from "@/lib/baggage";
import { formatDay } from "@/lib/dates";
import { buildInsights, type Ranked } from "@/lib/insights";
import { useTrips } from "@/lib/tripStore";

interface Bar { key: string; label: string; value: number; text: string; detail: string }

/** Horizontal bars in one colour: every row is the same measure. */
const Bars = ({ rows }: { rows: Bar[] }) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-1">
      {rows.map((r) => (
        <li key={r.key}>
          <Tooltip>
            <TooltipTrigger asChild>
              <div tabIndex={0} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 rounded-md py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[minmax(0,12rem)_1fr]">
                <span className="truncate">{r.label}</span>
                <span className="flex items-center gap-2">
                  <span className="h-4 rounded-r bg-meter" style={{ width: `${(r.value / max) * 78}%` }} aria-hidden />
                  <span className="whitespace-nowrap tabular-nums text-muted-foreground">{r.text}</span>
                </span>
              </div>
            </TooltipTrigger>
            <TooltipContent>{r.detail}</TooltipContent>
          </Tooltip>
        </li>
      ))}
    </ul>
  );
};

const ranked = (rows: Ranked[], verb: string): Bar[] =>
  rows.map((r) => ({ key: r.name, label: r.name, value: r.count, text: `${r.count}×`, detail: `${r.name}: ${verb} on ${r.count} ${r.count === 1 ? "trip" : "trips"}` }));

const Insights = () => {
  const trips = useTrips();
  const data = useMemo(() => buildInsights(trips), [trips]);

  if (trips.length === 0) {
    return (
      <div className="container px-4 py-12">
        <PageHeader title="Insights" />
        <div className="rounded-3xl border-2 border-dashed border-border px-6 py-20 text-center">
          <Lightbulb className="mx-auto h-16 w-16 text-brand" strokeWidth={1.25} />
          <h2 className="mt-5 text-2xl font-bold">Nothing to learn from yet</h2>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">Finish a trip and tell us what you never used. Your packing habits show up here.</p>
          <Button asChild className="mt-6"><Link to="/new-trip">Plan a trip</Link></Button>
        </div>
      </div>
    );
  }

  const tiles = [
    { label: "Trips finished", value: data.past, format: undefined },
    { label: "Days away", value: data.daysAway, format: undefined },
    { label: "Places visited", value: data.places, format: undefined },
    { label: "Usual load per person", value: data.averageGrams ?? 0, format: formatWeight },
  ];

  return (
    <div className="container max-w-5xl px-4 py-12">
      <PageHeader title="Insights">What your trips say about how you pack.</PageHeader>
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t, i) => (
          <Reveal key={t.label} delay={i * 0.06} className="flex flex-col-reverse justify-end rounded-2xl border border-border bg-card p-5">
            <dt className="text-sm text-muted-foreground">{t.label}</dt>
            <dd className="text-3xl font-bold"><CountUp value={t.value} format={t.format} /></dd>
          </Reveal>
        ))}
      </dl>

      {data.unusedGrams > 0 && (
        <Reveal className="mt-6 flex items-start gap-4 rounded-2xl bg-primary p-6 text-primary-foreground">
          <Lightbulb className="mt-0.5 h-6 w-6 shrink-0" />
          <p className="text-lg"><strong>You carried {formatWeight(data.unusedGrams)} you never used.</strong> Things that go unused twice are left off your next list.</p>
        </Reveal>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Reveal className="rounded-2xl border border-border bg-card p-6">
          <h2 className="text-xl font-bold">Packed but never used</h2>
          <p className="mb-4 text-sm text-muted-foreground">Number of trips</p>
          {data.mostUnused.length ? <Bars rows={ranked(data.mostUnused, "not used")} /> : <p className="text-muted-foreground">Review a finished trip to see this.</p>}
        </Reveal>
        <Reveal delay={0.08} className="rounded-2xl border border-border bg-card p-6">
          <h2 className="text-xl font-bold">Most often forgotten</h2>
          <p className="mb-4 text-sm text-muted-foreground">Number of trips</p>
          {data.mostForgotten.length ? <Bars rows={ranked(data.mostForgotten, "forgotten")} /> : <p className="text-muted-foreground">Nothing yet. Long may it last.</p>}
        </Reveal>
        <Reveal className="rounded-2xl border border-border bg-card p-6 lg:col-span-2">
          <h2 className="text-xl font-bold">Load per trip</h2>
          <p className="mb-4 text-sm text-muted-foreground">Estimated weight per person, without the bags</p>
          {data.weights.length ? (
            <Bars rows={data.weights.map((w) => ({ key: w.id, label: w.name, value: w.grams, text: formatWeight(w.grams), detail: `${w.name}, ${formatDay(w.startDate)}: ${formatWeight(w.grams)}` }))} />
          ) : <p className="text-muted-foreground">Create a packing list to see this.</p>}
        </Reveal>
      </div>
    </div>
  );
};

export default Insights;
