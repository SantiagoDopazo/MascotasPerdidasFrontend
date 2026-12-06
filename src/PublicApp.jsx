import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import PublicationDetail from "./publications/PublicationDetail.jsx";
import PublicationFeed from "./publications/PublicationFeed.jsx";
import { plainClick } from "./publications/navigation.js";

function isBackdrop(event) {
  if (event.target !== event.currentTarget) return false;
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
}

function DetailDialog({ children, onClose }) {
  const startedOnBackdrop = useRef(false);
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog className="detail-dialog" ref={dialog} aria-label="Detalle de publicación"
    onPointerDown={event => { startedOnBackdrop.current = event.button === 0 && isBackdrop(event); }}
    onPointerCancel={() => { startedOnBackdrop.current = false; }}
    onClick={event => {
      const dismiss = startedOnBackdrop.current && isBackdrop(event);
      startedOnBackdrop.current = false;
      if (dismiss) onClose();
    }}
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
    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";
    return () => {
      history.scrollRestoration = previous;
    };
  }, []);

  useLayoutEffect(() => {
    document.title = detail ? "Detalle de publicación | Mascotas Perdidas" : "Publicaciones | Mascotas Perdidas";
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
      <section className="section publicaciones" aria-labelledby="search-title">
        <div className="container">
          <h1 className="search-title" id="search-title">Buscá mascotas en tu zona</h1>
          <div id="publication-feed">
            <PublicationFeed search={feedSearch} />
          </div>
        </div>
      </section>
    </div>}
    {returning && <DetailDialog onClose={() => navigate(-1)}>
      <PublicationDetail key={search.get("id")} search={search} backToFeed preview={location.state.preview} />
    </DetailDialog>}
    {detail && !returning && <section className="section container publication-detail-page" ref={detailPanel} tabIndex={-1} aria-label="Detalle de publicación">
      <PublicationDetail key={search.get("id")} search={search} backToFeed={returning} />
    </section>}
  </>;
}

