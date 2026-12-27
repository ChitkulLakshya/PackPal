import { encode } from "uqr";
import { readJson, TAG_KEY, writeJson } from "./storage";

export interface TagOwner {
  name: string;
  phone: string;
  email: string;
}

const text = (value: unknown) => (typeof value === "string" ? value : "");

/** Kept in this browser only: a phone number has no reason to reach our server. */
export function loadOwner(): TagOwner {
  const saved = readJson<Partial<TagOwner>>(TAG_KEY);
  return { name: text(saved?.name), phone: text(saved?.phone), email: text(saved?.email) };
}
export const saveOwner = (owner: TagOwner): boolean => writeJson(TAG_KEY, owner);

const escape = (value: string) => value.trim().replace(/[\\;,]/g, "\\$&").replace(/\s+/g, " ");

/** A contact card, which every phone camera can open without an app or a connection. */
export function contactCard({ name, phone, email }: TagOwner): string {
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escape(name)};;;;`,
    `FN:${escape(name)}`,
    phone.trim() && `TEL;TYPE=CELL:${phone.replace(/[^\d+]/g, "")}`,
    email.trim() && `EMAIL:${escape(email)}`,
    "NOTE:You found my bag. Thank you! Please call or write to me.",
    "END:VCARD",
  ].filter(Boolean).join("\r\n");
}

/** One SVG path with a square for every dark module, on a grid of `size` by `size`. */
export function qrPath(content: string): { size: number; path: string } {
  const { data, size } = encode(content, { ecc: "M", border: 2 });
  let path = "";
  data.forEach((row, y) => row.forEach((dark, x) => { if (dark) path += `M${x} ${y}h1v1h-1z`; }));
  return { size, path };
}
