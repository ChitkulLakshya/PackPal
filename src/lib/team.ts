export interface Member {
  name: string;
  /** GitHub user name; the picture comes from there too. */
  github: string;
}

/** Shown at the end of the home page. Add a line to add a person. */
export const TEAM: Member[] = [
  { name: "Lakshya Chitkul", github: "ChitkulLakshya" },
  { name: "Eeshitha Gone", github: "eesha264" },
];
