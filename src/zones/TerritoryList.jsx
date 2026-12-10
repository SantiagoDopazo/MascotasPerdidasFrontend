import { useRef, useState } from "react";
import PageControls from "../shared/PageControls.jsx";
import { catalogUrl, levels, placePath } from "./territories.js";

const pageSize = 20;

export default function TerritoryList({ items, byId, showPath, onEdit }) {
  const [page, setPage] = useState(0);
  const list = useRef(null);
  const totalPages = Math.ceil(items.length / pageSize);
  const currentPage = Math.min(page, totalPages - 1);
  const start = currentPage * pageSize;

  function changePage(nextPage) {
    setPage(nextPage);
    list.current.focus({ preventScroll: true });
    list.current.scrollIntoView({ block: "start" });
  }

  return <>
    <ul className="territory-list" ref={list} tabIndex={-1} aria-label="Lugares del catálogo">
      {items.slice(start, start + pageSize).map(item => {
        const level = levels[item.kind];
        const parent = byId.get(item.parentId);
        const location = showPath && parent ? placePath(parent, byId) : item.legacyJurisdiction;
        return <li key={item.id}>
          <div>
            {level.next ? <a href={catalogUrl(item.id)}>{item.name}<span aria-hidden="true"> ›</span></a> : <strong>{item.name}</strong>}
            {showPath && <small>{level.singular}{location && " · " + location}</small>}
          </div>
          <button type="button" className="zone-edit" aria-label={`Editar ${item.name}`} onClick={() => onEdit(item)}>Editar</button>
        </li>;
      })}
    </ul>
    <PageControls className="zone-actions" label="Páginas de lugares" page={currentPage} totalPages={totalPages} onPageChange={changePage} />
  </>;
}
