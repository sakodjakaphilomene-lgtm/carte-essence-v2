'use client';
import { formatDistance, formatPrix } from '@/lib/geo';

// Liste des stations autour du lieu recherché, avec les deux « meilleurs choix » en tête
export default function ListeStations({
  stations,
  carburant,
  tri,
  onTri,
  rayon,
  lieu,
  selection,
  onSelection,
}) {
  if (stations.length === 0) {
    return (
      <p className="rounded-lg bg-white p-4 text-sm text-slate-600 shadow-sm">
        Aucune station à moins de {rayon} km de <strong>{lieu}</strong> pour ce carburant.
        Essayez un rayon plus grand. Les données couvrent l&apos;Île-de-France.
      </p>
    );
  }

  const moinsChere = stations.reduce((a, b) => (b.prix[carburant] < a.prix[carburant] ? b : a));
  const plusProche = stations.reduce((a, b) => (b.distance < a.distance ? b : a));

  return (
    <section className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <Meilleur
          titre="La moins chère"
          station={moinsChere}
          carburant={carburant}
          accent="emerald"
          onClick={() => onSelection(moinsChere)}
        />
        <Meilleur
          titre="La plus proche"
          station={plusProche}
          carburant={carburant}
          accent="blue"
          onClick={() => onSelection(plusProche)}
        />
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-600">
          {stations.length} station{stations.length > 1 ? 's' : ''} à moins de {rayon} km
        </span>
        <div className="flex overflow-hidden rounded-lg border border-slate-300 text-xs">
          {[
            ['prix', 'Prix'],
            ['distance', 'Distance'],
          ].map(([cle, label]) => (
            <button
              key={cle}
              type="button"
              onClick={() => onTri(cle)}
              aria-pressed={tri === cle}
              className={`px-2.5 py-1 ${
                tri === cle ? 'bg-slate-800 text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ol className="flex flex-col gap-1.5">
        {stations.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onSelection(s)}
              className={`flex w-full items-center justify-between gap-3 rounded-lg border bg-white px-3 py-2 text-left text-sm shadow-sm hover:border-emerald-400 ${
                selection === s.id ? 'border-emerald-500 ring-2 ring-emerald-200' : 'border-slate-200'
              }`}
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{s.nom}</span>
                <span className="block truncate text-xs text-slate-500">
                  {s.adresse}, {s.ville}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-semibold">{formatPrix(s.prix[carburant])}</span>
                <span className="block text-xs text-slate-500">{formatDistance(s.distance)}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

const ACCENTS = {
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  blue: 'border-blue-200 bg-blue-50 text-blue-800',
};

function Meilleur({ titre, station, carburant, accent, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-2.5 text-left text-sm hover:shadow ${ACCENTS[accent]}`}
    >
      <span className="block text-xs font-semibold uppercase tracking-wide">{titre}</span>
      <span className="block text-lg font-bold">{formatPrix(station.prix[carburant])}</span>
      <span className="block truncate text-xs text-slate-700">{station.nom}</span>
      <span className="block text-xs text-slate-500">{formatDistance(station.distance)}</span>
    </button>
  );
}
