import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import Reveal from "@/components/motion/Reveal";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";

const STEPS = [
  { title: "Tell us about the trip", text: "Where, when, who is coming and what you will do there. Several stops are fine." },
  { title: "We check the weather", text: "Up to 16 days ahead you get the real forecast for each stop. Further out, we look at what the same dates were like last year." },
  { title: "You get a list with reasons", text: "Quantities follow the length of your trip. Each suggestion says why it is there, so it is easy to disagree with." },
  { title: "Everything gets a bag", text: "Items are shared out by weight and by what is allowed in the cabin or the hold. Move anything you like." },
  { title: "Pack, travel, pack again", text: "Pack one thing at a time in the order it goes in, or tick things off yourself, even offline. Before you go home, return mode checks that nothing stays behind." },
  { title: "Next time is better", text: "Tell us what you never used and what you missed. The next list takes it into account." },
];

const About = () => (
  <div className="container max-w-3xl px-4 py-12">
    <PageHeader title="About PackPal">PackPal started with a simple annoyance: arriving somewhere and noticing what is still at home.</PageHeader>
    <h2 className="mb-6 text-2xl font-bold">How it works</h2>
    <ol className="relative space-y-8 border-l-2 border-border pl-8">
      {STEPS.map((step, i) => (
        <li key={step.title} className="relative">
          <span className="absolute -left-[calc(2rem+17px)] grid h-8 w-8 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground ring-4 ring-background" aria-hidden>{i + 1}</span>
          <Reveal from="left">
            <h3 className="text-xl font-bold">{step.title}</h3>
            <p className="mt-1 text-muted-foreground">{step.text}</p>
          </Reveal>
        </li>
      ))}
    </ol>
    <Reveal className="mt-14 rounded-2xl bg-muted p-8">
      <h2 className="text-2xl font-bold">Good to know</h2>
      <p className="mt-2 text-muted-foreground">Weights, travel times, costs and CO₂ figures are estimates. Weigh your bags before you leave, and check prices and entry rules with the airline or embassy.</p>
      <Button asChild className="mt-6"><Link to="/new-trip">Plan a trip <ArrowRight /></Link></Button>
    </Reveal>
  </div>
);

export default About;
