function normalize(value) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/\bnunies\b/g, "nunez").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

// Allow a missing, extra, substituted or transposed letter in longer search terms.
function closeWord(term, word) {
  if (term.length < 4 || Math.abs(term.length - word.length) > 1) return false;
  let i = 0;
  while (i < term.length && term[i] === word[i]) i++;
  if (term.length < word.length) return term.slice(i) === word.slice(i + 1);
  if (term.length > word.length) return term.slice(i + 1) === word.slice(i);
  return term.slice(i + 1) === word.slice(i + 1) ||
    (term[i] === word[i + 1] && term[i + 1] === word[i] && term.slice(i + 2) === word.slice(i + 2));
}

export function matchesPlace(text, query) {
  const words = normalize(text).split(" ");
  return normalize(query).split(" ").every(term =>
    words.some(word => word.includes(term) || closeWord(term, word)));
}

export function filterZones(zones, query) {
  return zones.filter(zone => {
    const city = zone.jurisdiction === "CABA" ? " Ciudad Autónoma de Buenos Aires" : "";
    return matchesPlace(zone.name + " " + zone.jurisdiction + city, query);
  });
}

