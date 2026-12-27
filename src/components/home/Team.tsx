import { motion } from "framer-motion";
import { Github } from "lucide-react";
import { useState } from "react";
import { TEAM, type Member } from "@/lib/team";

const initials = (name: string) => name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

const NameTag = ({ member, index }: { member: Member; index: number }) => {
  const [noPhoto, setNoPhoto] = useState(false);
  const lean = index % 2 ? -5 : 4;
  return (
    <motion.li
      initial={{ rotate: lean * 5, y: -120, opacity: 0 }}
      whileInView={{ rotate: [lean * 5, lean * -2.5, lean * 1.8, lean], y: 0, opacity: 1 }}
      viewport={{ once: true, margin: "0px 0px -20% 0px" }}
      transition={{ duration: 1.9, delay: index * 0.15, y: { type: "spring", stiffness: 120, damping: 15, delay: index * 0.15 }, opacity: { duration: 0.3, delay: index * 0.15 } }}
      whileHover={{ rotate: 0, transition: { type: "spring", stiffness: 160, damping: 7 } }}
      className="relative w-60 origin-top pt-24 sm:w-64"
    >
      {/* The strap it hangs from. */}
      <span className="absolute left-1/2 top-0 h-28 w-3 -translate-x-1/2 bg-[#1f8a5b] shadow-inner" aria-hidden />
      <a href={`https://github.com/${member.github}`} target="_blank" rel="noopener noreferrer" className="group block overflow-hidden rounded-[1.6rem] border-2 border-[#26343d] bg-white text-[#17222c] shadow-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring">
        <span className="flex h-14 items-center justify-center bg-primary" aria-hidden><span className="h-5 w-14 rounded-full border-2 border-[#26343d] bg-[#1f8a5b]" /></span>
        <span className="block px-6 pb-7 pt-6 text-center">
          {noPhoto
            ? <span className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-[#26343d] font-display text-4xl font-bold text-white" aria-hidden>{initials(member.name)}</span>
            : <img src={`https://avatars.githubusercontent.com/${member.github}?s=224`} alt="" width={112} height={112} loading="lazy" onError={() => setNoPhoto(true)} className="mx-auto h-28 w-28 rounded-full bg-[#e4e9ec] object-cover" />}
          <span className="mt-5 block text-balance font-display text-2xl font-extrabold leading-tight">{member.name}</span>
          <span className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#4b5a66] underline-offset-4 group-hover:underline"><Github className="h-4 w-4" /> {member.github}</span>
        </span>
      </a>
    </motion.li>
  );
};

const Team = () => (
  <section aria-labelledby="team" className="overflow-hidden bg-muted/60 pb-24">
    <div className="container px-4 pt-20 text-center"><h2 id="team" className="text-4xl font-bold sm:text-6xl">Built by</h2></div>
    <div className="mt-12 h-2 bg-[#26343d]" aria-hidden />
    <ul className="container flex flex-wrap justify-center gap-x-10 px-4 lg:gap-x-16">
      {TEAM.map((member, i) => <NameTag key={member.github} member={member} index={i} />)}
    </ul>
  </section>
);

export default Team;
