import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import Reveal from "@/components/motion/Reveal";
import { Button } from "@/components/ui/button";
import { TEMPLATES } from "@/lib/templates";
import FeatureIndex from "./FeatureIndex";
import Journey from "./Journey";
import ListLab from "./ListLab";
import PackingStory from "./PackingStory";
import SecurityBelt from "./SecurityBelt";
import Team from "./Team";
import ZipProgress from "./ZipProgress";

/** Everything below the first screen of the home page. */
const Showcase = () => (
  <>
    <ZipProgress />
    <PackingStory />
    <ListLab />
    <Journey />
    <SecurityBelt />

    <section aria-labelledby="templates" className="overflow-hidden border-b border-border bg-muted/40 py-20">
      <Reveal className="container mb-10 flex flex-wrap items-end justify-between gap-4 px-4">
        <h2 id="templates" className="text-4xl font-bold sm:text-5xl">Start from a trip like yours</h2>
        <Button asChild variant="link" className="px-0 text-base"><Link to="/templates">See all templates <ArrowRight /></Link></Button>
      </Reveal>
      <div className="flex w-max animate-marquee gap-5 hover:[animation-play-state:paused] focus-within:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:overflow-x-auto">
        {[...TEMPLATES, ...TEMPLATES].map((t, i) => (
          <Link key={i} to={`/new-trip?template=${t.id}`} aria-hidden={i >= TEMPLATES.length} tabIndex={i >= TEMPLATES.length ? -1 : 0} className="w-64 shrink-0 rounded-2xl border border-border bg-card p-6 transition-shadow hover:shadow-lg">
            <span className="text-4xl" aria-hidden>{t.emoji}</span>
            <h3 className="mt-4 text-lg font-bold">{t.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t.blurb}</p>
          </Link>
        ))}
      </div>
    </section>

    <FeatureIndex />

    <section className="bg-primary px-4 py-28 text-center text-primary-foreground lg:py-36">
      <Reveal from="scale">
        <h2 className="mx-auto max-w-4xl text-5xl font-extrabold sm:text-7xl lg:text-8xl">Where are you going next?</h2>
        <p className="mx-auto mt-6 max-w-xl text-lg">Your list is ready about a minute after you decide.</p>
        <Button asChild size="lg" className="mt-8 h-14 bg-primary-foreground px-9 text-lg text-primary hover:bg-primary-foreground/90"><Link to="/new-trip">Make a packing list <ArrowRight /></Link></Button>
      </Reveal>
    </section>

    <Team />
  </>
);

export default Showcase;
