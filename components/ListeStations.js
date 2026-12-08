'use client';
import { formatDistance, formatPrix, formatEuros, depuis } from '@/lib/geo';
import { nomStation } from '@/lib/stations';

// Liste des stations autour du lieu recherché, avec les « meilleurs choix » en tête
export default function ListeStations({
  stations,
  carburant,
  tri,
  onTri,
  rayon,
  reservoir,
  lieu,
  selection,
  onSelection,
}) {
  if (stations.length === 0) {
    return (
      <p className="rounded-lg bg-white p-4 text-sm text-slate-600 shadow-sm">
        Aucune station à moins de {rayon} km de <strong>{lieu}</strong> pour ce carburant.
        Essayez un rayon plus grand ou un autre carburant.
      </p>
    );
  }

  const prixDe = (s) => s.prix[carburant];
  const moinsChere = stations.reduce((a, b) => (prixDe(b) < prixDe(a) ? b : a));
  const plusProche = stations.reduce((a, b) => (b.distance < a.distance ? b : a));
  const plusChere = stations.reduce((a, b) => (prixDe(b) > prixDe(a) ? b : a));
  const economie = (prixDe(plusChere) - prixDe(moinsChere)) * reservoir;

  return (
    <section className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <Meilleur titre="La moins chère" station={moinsChere} carburant={carburant}
          reservoir={reservoir} accent="emerald" onClick={() => onSelection(moinsChere)} />
        <Meilleur titre="La plus proche" station={plusProche} carburant={carburant}
          reservoir={reservoir} accent="blue" onClick={() => onSelection(plusProche)} />
      </div>

      {economie >= 0.5 && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          💰 Jusqu&apos;à <strong>{formatEuros(economie)}</strong> d&apos;économie sur un plein de{' '}
          {reservoir} L en choisissant la moins chère plutôt que la plus chère du secteur.
        </p>
      )}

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
              } ${s.statut.ouvert === false ? 'opacity-60' : ''}`}
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{nomStation(s)}</span>
                <span className="block truncate text-xs text-slate-500">
                  {s.adresse}, {s.ville}
                </span>
                <Statut statut={s.statut} />
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-semibold">{formatPrix(prixDe(s))}</span>
                <span className="block text-xs text-slate-500">{formatDistance(s.distance)}</span>
                <span className="block text-[11px] text-slate-400">{depuis(s.maj[carburant])}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Statut({ statut }) {
  const style =
    statut.ouvert === true
      ? 'text-green-700'
      : statut.ouvert === false
        ? 'text-red-700'
        : 'text-slate-400';
  return <span className={`block text-xs font-medium ${style}`}>{statut.texte}</span>;
}

const ACCENTS = {
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  blue: 'border-blue-200 bg-blue-50 text-blue-800',
};

function Meilleur({ titre, station, carburant, reservoir, accent, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-2.5 text-left text-sm hover:shadow ${ACCENTS[accent]}`}
    >
      <span className="block text-xs font-semibold uppercase tracking-wide">{titre}</span>
      <span className="block text-lg font-bold">{formatPrix(station.prix[carburant])}</span>
      <span className="block truncate text-xs text-slate-700">{nomStation(station)}</span>
      <span className="block text-xs text-slate-500">
        {formatDistance(station.distance)} · plein {formatEuros(station.prix[carburant] * reservoir)}
      </span>
    </button>
  );
}
