export const levels = {
  COUNTRY: { title: "Países", singular: "País", add: "Agregar país", parents: [], next: "PROVINCE" },
  PROVINCE: { title: "Provincias", singular: "Provincia", add: "Agregar provincia", parents: ["COUNTRY"], next: "DISTRICT" },
  DISTRICT: { title: "Departamentos o partidos", singular: "Departamento o partido", add: "Agregar departamento o partido", parents: ["PROVINCE"], next: "MUNICIPALITY" },
  MUNICIPALITY: { title: "Municipios", singular: "Municipio", add: "Agregar municipio", parents: ["DISTRICT"], next: "LOCALITY" },
  LOCALITY: { title: "Localidades y barrios", singular: "Localidad o barrio", add: "Agregar localidad o barrio", parents: ["PROVINCE", "DISTRICT", "MUNICIPALITY"] },
};

export function catalogUrl(parentId, kind) {
  const params = new URLSearchParams();
  if (parentId) params.set("dentro", parentId);
  if (kind) params.set("nivel", kind);
  return "zonas.html" + (params.size ? "?" + params : "");
}

export function ancestry(place, byId) {
  const path = [];
  for (let current = place; current; current = byId.get(current.parentId)) path.unshift(current);
  return path;
}

export function placePath(place, byId) {
  const path = ancestry(place, byId).map(item => item.name);
  if (place.legacyJurisdiction) path.unshift(place.legacyJurisdiction);
  return path.join(" / ");
}
