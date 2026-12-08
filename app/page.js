import CarteChargee from '@/components/CarteChargee';

export default function Page() {
  return (
    <main className="flex min-h-dvh flex-col bg-white md:h-dvh">
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 text-slate-900">
        <span className="text-2xl" aria-hidden>
          ⛽
        </span>
        <div>
          <h1 className="text-lg font-bold leading-tight">Carte des stations-service</h1>
          <p className="text-xs text-slate-500">
            Trouvez le carburant le moins cher près de chez vous, partout en France
          </p>
        </div>
      </header>
      <CarteChargee />
      <footer className="border-t border-slate-200 bg-white px-4 py-2 text-center text-xs text-slate-500">
        Réalisé par <strong>DJAKA</strong> · Données : ministère de l&apos;Économie (prix), IGN
        (adresses), OpenStreetMap (fond de carte)
      </footer>
    </main>
  );
}
