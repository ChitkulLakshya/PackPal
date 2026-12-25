import axios, { isAxiosError } from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: API_BASE_URL,
  // Free hosting tiers can take most of a minute to wake up.
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const apiStatus = (error: unknown): number | null => (isAxiosError(error) ? error.response?.status ?? null : null);

/** A sentence that is safe to show to people. */
export function apiMessage(error: unknown, fallback: string): string {
  if (!isAxiosError(error)) return fallback;
  if (!error.response) return "Could not reach the PackPal server. Check your connection and try again.";
  const message = (error.response.data as { message?: unknown } | undefined)?.message;
  return typeof message === "string" ? message : fallback;
}

export default api;
