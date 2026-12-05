import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import HomeIntro from "./HomeIntro.jsx";
import PublicationDetail from "./publications/PublicationDetail.jsx";
import PublicationFeed from "./publications/PublicationFeed.jsx";
import { plainClick } from "./publications/navigation.js";

function DetailDialog({ children, onClose }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog className="detail-dialog" ref={dialog} aria-label="Detalle de publicación"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    {children}
  </dialog>;
}

export default function PublicApp() {
  const location = useLocation();
  const navigate = useNavigate();
  const detail = location.pathname.endsWith("/detalle.html");
  const search = new URLSearchParams(location.search);
  const feedSearch = new URLSearchParams(search);
  feedSearch.delete("id");
  feedSearch.delete("dateTo");
  const saved = useRef(null);
  const detailPanel = useRef(null);
  const returning = detail && location.state?.fromFeed && saved.current !== null;

  useEffect(() => {
    // The header and footer are shared with the pages that still use plain HTML.
    function followHomeLink(event) {
      const link = event.target.closest("a");
      if (!link || event.defaultPrevented || !plainClick(event) || link.target || link.origin !== window.location.origin) return;
      if (link.pathname === "/index.html") {
        event.preventDefault();
        navigate(link.pathname + link.search + link.hash);
      }
    }
    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";
    document.addEventListener("click", followHomeLink);
    return () => {
      document.removeEventListener("click", followHomeLink);
      history.scrollRestoration = previous;
    };
  }, [navigate]);

  useLayoutEffect(() => {
    document.title = detail ? "Detalle de publicación | Mascotas Perdidas" : "Mascotas perdidas y encontradas";
    if (returning) {
      window.scrollTo({ top: saved.current.y, behavior: "instant" });
      return;
    }
    if (detail) {
      detailPanel.current.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (saved.current?.key === location.key) {
      saved.current.link.focus({ preventScroll: true });
      window.scrollTo({ top: saved.current.y, behavior: "instant" });
    } else {
      if (location.state?.appliedFilters && document.activeElement?.closest(".filters")) return;
      const section = document.getElementById(location.hash.slice(1));
      if (section) section.scrollIntoView({ behavior: "instant" });
      else window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [location.key, location.hash, detail, returning]);

  function rememberCard(event) {
    const link = event.target.closest(".pet-card a, .map-preview a");
    if (link && plainClick(event)) saved.current = { key: location.key, link, y: window.scrollY };
  }

  return <>
    {(!detail || returning) && <div onClickCapture={rememberCard}>
      <HomeIntro />
      <section className="section publicaciones" id="publicaciones">
        <div className="container">
          <h2 className="section-title">Publicaciones recientes</h2>
          <p className="section-subtitle">Buscá entre las mascotas perdidas y encontradas.</p>
          <div id="publication-feed">
            <PublicationFeed search={feedSearch} />
          </div>
        </div>
      </section>
    </div>}
    {returning && <DetailDialog onClose={() => navigate(-1)}>
      <PublicationDetail key={search.get("id")} search={search} backToFeed preview={location.state.preview} />
    </DetailDialog>}
    {detail && !returning && <section className="section container" ref={detailPanel} tabIndex={-1} aria-label="Detalle de publicación">
      <PublicationDetail key={search.get("id")} search={search} backToFeed={returning} />
    </section>}
  </>;
}

