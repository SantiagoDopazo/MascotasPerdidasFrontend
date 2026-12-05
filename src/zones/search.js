function normalize(value) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/\bnunies\b/g, "nunez").replace(/[^a-z0-9]+/g, " ").trim();
}

export function filterZones(zones, query) {
  const words = normalize(query).split(" ").filter(Boolean);
  return zones.filter(zone => {
    const city = zone.jurisdiction === "CABA" ? " Ciudad Autónoma de Buenos Aires" : "";
    const text = normalize(zone.name + " " + zone.jurisdiction + city);
    return words.every(word => text.includes(word));
  });
}

