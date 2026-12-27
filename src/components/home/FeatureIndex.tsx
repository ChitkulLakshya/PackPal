import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import Reveal from "@/components/motion/Reveal";
import { CARRY_ON_ITEMS } from "@/lib/carryOn";
import { TEMPLATES } from "@/lib/templates";

const GROUPS: { title: string; to: string; link: string; items: [string, string][] }[] = [
  {
    title: "Make the list", to: "/new-trip", link: "Start a list",
    items: [
      ["Built from the forecast", "Real weather for up to 16 days ahead, and last year’s for trips further away."],
      ["A reason for everything", "Each suggestion says why it is there."],
      ["Six kinds of trip, ten activities", "Beach, snow, work, camping, a baby along: each brings its own gear."],
      ["The right number of socks", "Counts follow the length of the trip and whether you will wash clothes."],
      [`${TEMPLATES.length} ready-made trips`, "Start from one that looks like yours and change what you like."],
      ["Quick add", "Type “3 socks” or “Socks x3”, and give it a category, weight and owner."],
    ],
  },
  {
    title: "Plan the way", to: "/trip-planner", link: "Plan a route",
    items: [
      ["Routes on a map", "Search a town or a landmark, tap the map, or use where you are."],
      ["Ways to travel, compared", "Time, price and CO₂ for flying, train, bus and driving."],
      ["Weather at every stop", "One list that works for the beach and the mountains after it."],
      ["To-dos with dates", "They count back from departure and turn up in time."],
      ["Calendar export", "The trip and its to-dos, in the calendar you already use."],
      ["Notes", "Booking codes, addresses, the name of that restaurant."],
    ],
  },
  {
    title: "Pack the bags", to: "/my-trips", link: "Open my trips",
    items: [
      ["Pack with me", "One thing at a time, in the order it goes in. Tap or swipe."],
      ["Weight per bag", "See what is left of your allowance as you go."],
      ["Arrange for me", "Spreads everything over your bags by the rules and the room left."],
      ["Ways to pack lighter", "When a bag is too heavy, it says what to wear, leave or take fewer of."],
      ["Airline rules, checked", "A power bank in the hold gets flagged, with one tap to fix it."],
      ["Luggage tags", "Print one per bag, with a code that gives a finder your contact details."],
    ],
  },
  {
    title: "Get there and back", to: "/carry-on", link: "Look something up",
    items: [
      ["Can I bring it?", `Cabin and hold rules for ${CARRY_ON_ITEMS.length} things people ask about.`],
      ["The door check", "What you use until the last minute, waiting for you at the door."],
      ["What to wear today", "Chosen per day from what you packed."],
      ["Changes when the weather does", "New forecast, new suggestions. You decide whether to take them."],
      ["Coming home", "Tick everything off again before you leave the room."],
      ["Works offline", "Every page and every list, with no connection at all."],
    ],
  },
  {
    title: "Get better at it", to: "/insights", link: "See your insights",
    items: [
      ["Trip review", "Say what stayed in the bag and what you missed."],
      ["It remembers", "Forgotten things come back marked essential. Unused things stay home."],
      ["Insights", "What you always pack, never use and keep forgetting."],
      ["Copy a trip", "Going again? Take last year’s list and new dates."],
    ],
  },
  {
    title: "Share it, keep it yours", to: "/privacy", link: "Read about privacy",
    items: [
      ["Travel together", "A list per person, and shared things only once."],
      ["Share with a link", "The list is in the link. No account, nothing uploaded."],
      ["Print, text or spreadsheet", "Take it out of PackPal any way you like."],
      ["No account needed", "Everything works without one. Log in only to use more devices."],
      ["No ads, no tracking", "And one button deletes your account with everything in it."],
      ["Light and dark", "Follows your device, or pick one yourself."],
    ],
  },
];

/** Every feature in words, so nothing is only shown in a moving picture. */
const FeatureIndex = () => (
  <section aria-labelledby="everything" className="container px-4 py-24 lg:py-32">
    <Reveal><h2 id="everything" className="max-w-3xl text-4xl font-bold sm:text-6xl">Everything that is in the bag</h2></Reveal>
    <div className="mt-12 lg:mt-16">
      {GROUPS.map((group) => (
        <div key={group.title} className="relative grid gap-8 py-10 lg:grid-cols-[20rem_1fr] lg:gap-16 lg:py-14">
          <motion.span initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: "0px 0px -15% 0px" }} transition={{ duration: 1, ease: [0.21, 0.6, 0.35, 1] }} className="absolute inset-x-0 top-0 h-0.5 origin-left bg-foreground" aria-hidden />
          <div className="lg:sticky lg:top-24 lg:self-start">
            <h3 className="text-3xl font-bold sm:text-4xl">{group.title}</h3>
            <Link to={group.to} className="group mt-3 inline-flex items-center gap-1.5 font-semibold text-brand underline-offset-4 hover:underline">{group.link} <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></Link>
          </div>
          <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
            {group.items.map(([name, text]) => <div key={name}><dt className="text-lg font-bold">{name}</dt><dd className="mt-1 text-muted-foreground">{text}</dd></div>)}
          </dl>
        </div>
      ))}
    </div>
  </section>
);

export default FeatureIndex;
