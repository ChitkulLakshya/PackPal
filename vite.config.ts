import react from "@vitejs/plugin-react-swc";
import { createHash } from "crypto";
import { readFileSync } from "fs";
import { componentTagger } from "lovable-tagger";
import path from "path";
import { defineConfig, type Plugin } from "vite";

/** Lists every built script, style and Latin font in the service worker, so all pages open offline. */
const offline = (): Plugin => ({
  name: "packpal-offline",
  apply: "build",
  generateBundle(_, bundle) {
    const files = Object.keys(bundle).filter((f) => /\.(js|css)$/.test(f) || /latin-(?!ext).*\.woff2$/.test(f)).sort();
    const list = ["/index.html", "/icon.svg", "/manifest.webmanifest", ...files.map((f) => `/${f}`)];
    const html = readFileSync(path.resolve(__dirname, "index.html"), "utf8");
    const version = createHash("sha256").update(list.join()).update(html).digest("hex").slice(0, 10);
    const source = readFileSync(path.resolve(__dirname, "src/sw.js"), "utf8")
      .replace("__VERSION__", version)
      .replace("__FILES__", JSON.stringify(list));
    this.emitFile({ type: "asset", fileName: "sw.js", source });
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), offline(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
