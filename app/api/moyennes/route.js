import { moyennesNationales } from '@/lib/prix-carburants';

// GET /api/moyennes : prix moyen de chaque carburant en France
export async function GET() {
  try {
    return Response.json(await moyennesNationales());
  } catch (err) {
    return Response.json({ erreur: err.message }, { status: 502 });
  }
}
