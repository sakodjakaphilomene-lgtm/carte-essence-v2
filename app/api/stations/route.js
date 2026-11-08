import stations from '@/data/stations.json';

// Un prix inférieur à 0,5 € est une erreur dans les données : on l'ignore
const propre = (prix) => (prix != null && prix > 0.5 ? prix : null);

export async function GET() {
  const liste = stations.map((s) => ({
    id: s.id,
    nom: s.name,
    marque: s.brand,
    adresse: s.address,
    ville: s.city,
    cp: s.cp,
    lat: s.geo_point.lat,
    lon: s.geo_point.lon,
    h24: s.automate_24_24 === 'Oui',
    prix: {
      gazole: propre(s.price_gazole),
      sp95: propre(s.price_sp95),
      e10: propre(s.price_e10),
      sp98: propre(s.price_sp98),
      e85: propre(s.price_e85),
      gplc: propre(s.price_gplc),
    },
  }));
  return Response.json(liste);
}