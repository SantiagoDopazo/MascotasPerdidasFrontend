import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import PublicApp from "./PublicApp.jsx";
import "./shared/ui.js";

createRoot(document.getElementById("public-app")).render(
  <BrowserRouter><PublicApp /></BrowserRouter>
);
