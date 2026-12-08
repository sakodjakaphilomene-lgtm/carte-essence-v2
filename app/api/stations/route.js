import { stationsAutour } from '@/lib/prix-carburants';

const RAYON_MAX = 30;

// GET /api/stations?lat=45.76&lon=4.83&rayon=5
export async function GET(request) {
  const params = request.nextUrl.searchParams;
  const lat = Number(params.get('lat'));
  const lon = Number(params.get('lon'));
  const rayon = Number(params.get('rayon') ?? 5);

  const valide =
    Number.isFinite(lat) && Math.abs(lat) <= 90 &&
    Number.isFinite(lon) && Math.abs(lon) <= 180 &&
    rayon > 0 && rayon <= RAYON_MAX;
  if (!params.has('lat') || !params.has('lon') || !valide) {
    return Response.json(
      { erreur: `Paramètres attendus : lat, lon et rayon (1 à ${RAYON_MAX} km)` },
      { status: 400 }
    );
  }

  try {
    // On arrondit (environ 100 m) pour que des recherches voisines partagent le cache
    const stations = await stationsAutour(
      Math.round(lat * 1000) / 1000,
      Math.round(lon * 1000) / 1000,
      rayon
    );
    return Response.json(stations);
  } catch (err) {
    return Response.json({ erreur: err.message }, { status: 502 });
  }
}
