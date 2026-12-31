import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/theme.css";
import "./styles/globals.css";
import { applyTimings } from "./animations/timings";
import { App } from "./App";
import { applyColours } from "./utils/colours";
import { trackDevicePixels } from "./utils/devicePixels";

applyColours();
applyTimings();
trackDevicePixels();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
