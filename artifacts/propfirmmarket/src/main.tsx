import { createRoot } from "react-dom/client";
import { setCatalogMode } from "./data/catalogStore";
import { hydrateAds, hydrateCatalog } from "./data/hydrate";
import "./index.css";

// Load the live catalog first (bundled data on failure or after 3 s), then import App so
// every module that derives data from `firms` at load time sees the hydrated array.
// Ad banners load in parallel with the same timeout, so ad slots know before the first render
// whether they have a banner (no layout shift); on failure no ads render.
// Hydration never blocks mounting: an unexpected throw is treated as the bundled fallback.
async function start() {
  await Promise.all([
    hydrateCatalog().catch(() => {
      setCatalogMode("fallback");
      return "fallback" as const;
    }),
    hydrateAds().catch(() => 0),
  ]);
  const { default: App } = await import("./App");
  createRoot(document.getElementById("root")!).render(<App />);
}

void start();
