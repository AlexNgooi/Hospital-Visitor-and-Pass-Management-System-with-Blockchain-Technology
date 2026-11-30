import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource/geist/latin-400.css";
import "@fontsource/geist/latin-500.css";
import "@fontsource/geist/latin-600.css";
import "./index.css";
import App from "./App.tsx";
import { ToastProvider } from "./components/ui/toast";
import "./app/entry";
import { registrationFeatures } from "./features/registration";
import { counterReviewFeatures } from "./features/counter/review";
import { counterLifecycleFeatures, adminInventoryFeatures } from "./features/counter/lifecycle";
import { notificationFeatures } from "./features/notifications/slots";
import { administrationFeatures } from "./features/administration";
// Load the shared presentation layer after feature styles for consistent cross-module controls.
import "./app/workspace-theme.css";

// Compose reviewed modules under their existing role gates; ADMIN inventory never inherits staff issue/return authority.
// Entry fragment capture above still runs before rendering or authenticated API activity.
const applicationFeatures = [
  ...registrationFeatures,
  ...counterReviewFeatures,
  ...counterLifecycleFeatures,
  ...adminInventoryFeatures,
  ...administrationFeatures,
  ...notificationFeatures,
];

// Capture/clear the entry fragment before React bootstrap or any API request runs.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider><App features={applicationFeatures} /></ToastProvider>
    </BrowserRouter>
  </StrictMode>,
);
