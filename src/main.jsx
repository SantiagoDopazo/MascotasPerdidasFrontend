import { useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import HomeIntro from "./HomeIntro.jsx";
import PublicApp from "./PublicApp.jsx";
import "./shared/ui.js";

function HomePage() {
  useLayoutEffect(() => {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);
  return <HomeIntro />;
}

const { pathname, search, hash } = window.location;
const home = pathname === "/" || pathname.endsWith("/index.html");
const params = new URLSearchParams(search);
const oldFeedLink = ["#publicaciones", "#busqueda"].includes(hash)
  || ["zoneId", "species", "type", "dateFrom", "dateTo", "view", "page"].some(key => params.has(key));

if (home && oldFeedLink) {
  window.location.replace("/publicaciones.html" + search + hash);
} else {
  createRoot(document.getElementById("public-app")).render(
    home ? <HomePage /> : <BrowserRouter><PublicApp /></BrowserRouter>
  );
}

