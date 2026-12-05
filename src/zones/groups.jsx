import { useId } from "react";

export const zoneCount = count => count === 1 ? "1 zona" : count + " zonas";

export function ZoneGroup({ jurisdiction, zones, searching, expanded, onToggle, onEdit }) {
  const listId = useId();
  const [district, ...region] = jurisdiction.split(", ");
  const label = <>
    <span>{district}{region.length > 0 && <span className="group-region">, {region.join(", ")}</span>}</span>
    <small>{zoneCount(zones.length)}</small>
  </>;

  return <section className="zone-group">
    <h3>{searching ? <span className="group-label">{label}</span> :
      <button type="button" className="group-toggle" aria-expanded={expanded} aria-controls={listId} onClick={onToggle}>
        {label}<span className="admin-chevron" aria-hidden="true" />
      </button>}
    </h3>
    <ul className="zone-catalog" id={listId} hidden={!searching && !expanded}>
      {zones.map(zone => <li key={zone.id}>
        <span>{zone.name}</span>
        <button id={"edit-zone-" + zone.id} className="zone-edit" type="button"
          aria-label={`Editar ${zone.name}, ${zone.jurisdiction}`} onClick={() => onEdit(zone)}>Editar</button>
      </li>)}
    </ul>
  </section>;
}

