import { createRoot } from "react-dom/client";
import { toast } from "sonner";
import App from "./App.tsx";
import { startTripStore } from "./lib/tripStore";
import "./index.css";

startTripStore({
  onStorageFull: () => toast.error("Your browser storage is full, so the last change may not be saved.", { id: "storage-full" }),
});

createRoot(document.getElementById("root")!).render(<App />);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    // Offline support is an extra, so the app carries on without it.
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}
