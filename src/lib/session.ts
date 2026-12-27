import { useSyncExternalStore } from "react";
import { readJson, removeKey, writeJson } from "./storage";

export interface User {
  _id: string;
  name: string;
  email: string;
}

const isUser = (value: unknown): value is User =>
  !!value && typeof value === "object" && typeof (value as User)._id === "string" && typeof (value as User).name === "string";

const load = (): User | null => {
  const user = readJson("user");
  return isUser(user) && localStorage.getItem("token") ? user : null;
};

let current: User | null = typeof localStorage === "undefined" ? null : load();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export const getUser = (): User | null => current;

export function signIn(token: string, user: User): void {
  localStorage.setItem("token", token);
  writeJson("user", user);
  current = user;
  emit();
}

export function signOut(): void {
  removeKey("token");
  removeKey("user");
  current = null;
  emit();
}

export function onSessionChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

if (typeof window !== "undefined") {
  // Signing in or out in another tab.
  window.addEventListener("storage", (event) => {
    if (event.key !== "user" && event.key !== "token") return;
    const next = load();
    if (next?._id === current?._id) return;
    current = next;
    emit();
  });
}

export const useUser = (): User | null => useSyncExternalStore(onSessionChange, getUser, () => null);
