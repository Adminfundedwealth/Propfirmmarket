import { createRoot } from "react-dom/client";
import { setCatalogMode } from "./data/catalogStore";
import { hydrateCatalog } from "./data/hydrate";
import "./index.css";

// Load the live catalog first (bundled data on failure or after 3 s), then import App so
// every module that derives data from `firms` at load time sees the hydrated array.
// Hydration never blocks mounting: an unexpected throw is treated as the bundled fallback.
async function start() {
  await hydrateCatalog().catch(() => {
    setCatalogMode("fallback");
    return "fallback" as const;
  });
  const { default: App } = await import("./App");
  createRoot(document.getElementById("root")!).render(<App />);
}

void start();
