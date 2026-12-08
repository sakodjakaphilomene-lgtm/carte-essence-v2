// Distance à vol d'oiseau entre deux points (formule de haversine), en km
export function distanceKm(a, b) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(km) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1).replace('.', ',')} km`;
}

export function formatPrix(prix) {
  return `${prix.toFixed(3).replace('.', ',')} €/L`;
}

// Géocodage avec le service officiel de la Géoplateforme (IGN), gratuit et sans clé
const URL_GEOCODAGE = 'https://data.geopf.fr/geocodage/search';

export async function chercherAdresse(texte, signal) {
  const params = new URLSearchParams({ q: texte, limit: '5', autocomplete: '1' });
  const reponse = await fetch(`${URL_GEOCODAGE}?${params}`, { signal });
  if (!reponse.ok) throw new Error('Recherche indisponible');
  const json = await reponse.json();
  return json.features.map((f) => ({
    id: f.properties.id ?? f.properties.label,
    label: f.properties.label,
    contexte: f.properties.context,
    lat: f.geometry.coordinates[1],
    lon: f.geometry.coordinates[0],
  }));
}
