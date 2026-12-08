import { cacheLife } from 'next/cache';
import noms from '@/data/noms-stations.json';

// Données officielles du ministère de l'Économie, mises à jour toutes les 10 minutes
// https://data.economie.gouv.fr/explore/dataset/prix-des-carburants-en-france-flux-instantane-v2/
const API =
  process.env.PRIX_CARBURANTS_API ??
  'https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-instantane-v2/records';

export const CARBURANTS = ['gazole', 'sp95', 'e10', 'sp98', 'e85', 'gplc'];

const PAR_PAGE = 100; // maximum autorisé par l'API
const PAGES_MAX = 10; // au-delà de 1 000 stations, on s'arrête

// Un prix inférieur à 0,5 € est une erreur de saisie : on l'ignore
const propre = (prix) => (prix != null && prix > 0.5 ? prix : null);

function lireJson(texte, defaut) {
  try {
    return texte ? JSON.parse(texte) : defaut;
  } catch {
    return defaut;
  }
}

// Les horaires arrivent sous forme de texte JSON issu d'un fichier XML
function lireHoraires(texte) {
  const brut = lireJson(texte, null);
  if (!brut?.jour) return null;
  const jours = Array.isArray(brut.jour) ? brut.jour : [brut.jour];
  return jours.map((j) => {
    const plages = j.horaire ? (Array.isArray(j.horaire) ? j.horaire : [j.horaire]) : [];
    return {
      jour: j['@nom'],
      ferme: j['@ferme'] === '1',
      plages: plages.map((p) => [p['@ouverture'], p['@fermeture']]),
    };
  });
}

// Transforme un enregistrement de l'API en objet simple pour le front
export function normaliser(r) {
  const nom = noms[String(r.id)];
  const prix = {};
  const maj = {};
  for (const c of CARBURANTS) {
    prix[c] = propre(r[`${c}_prix`]);
    maj[c] = prix[c] !== null ? r[`${c}_maj`] : null;
  }
  return {
    id: String(r.id),
    nom: nom?.[0] ?? null,
    marque: nom?.[1] ?? null,
    adresse: r.adresse,
    ville: r.ville,
    cp: r.cp,
    lat: r.geom.lat,
    lon: r.geom.lon,
    h24: r.horaires_automate_24_24 === 'Oui',
    prix,
    maj,
    ruptures: r.carburants_rupture_temporaire
      ? String(r.carburants_rupture_temporaire).split(';')
      : [],
    services: r.services_service ?? [],
    horaires: lireHoraires(r.horaires),
  };
}

async function appeler(params) {
  const reponse = await fetch(`${API}?${new URLSearchParams(params)}`);
  if (!reponse.ok) {
    throw new Error(`API des prix indisponible (code ${reponse.status})`);
  }
  return reponse.json();
}

// Stations dans un rayon (km) autour d'un point, mises en cache 10 minutes
export async function stationsAutour(lat, lon, rayon) {
  'use cache';
  cacheLife({ stale: 300, revalidate: 600, expire: 3600 });

  const where = `within_distance(geom, geom'POINT(${lon} ${lat})', ${rayon}km)`;
  const resultats = [];
  for (let page = 0; page < PAGES_MAX; page++) {
    const json = await appeler({
      where,
      limit: String(PAR_PAGE),
      offset: String(page * PAR_PAGE),
    });
    resultats.push(...json.results);
    if (resultats.length >= json.total_count || json.results.length < PAR_PAGE) break;
  }
  return resultats.filter((r) => r.geom).map(normaliser);
}

// Prix moyen de chaque carburant en France, mis en cache 1 heure
export async function moyennesNationales() {
  'use cache';
  cacheLife('hours');

  const select = CARBURANTS.map(
    (c) => `avg(${c}_prix) as ${c}`
  ).join(', ');
  const where = CARBURANTS.map((c) => `(${c}_prix > 0.5 or ${c}_prix is null)`).join(' and ');
  const json = await appeler({ select, where, limit: '1' });
  const ligne = json.results[0] ?? {};
  return Object.fromEntries(CARBURANTS.map((c) => [c, ligne[c] ?? null]));
}
