'use client';
import { useEffect, useState } from 'react';
import { chercherAdresse } from '@/lib/geo';

// Barre de recherche avec suggestions (ville ou adresse) + bouton de géolocalisation
export default function Recherche({ onChoisir }) {
  const [texte, setTexte] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [ouvert, setOuvert] = useState(false);
  const [actif, setActif] = useState(-1);
  const [erreur, setErreur] = useState(null);
  const [localisation, setLocalisation] = useState(false);

  // On attend 250 ms après la dernière frappe avant d'interroger l'API
  useEffect(() => {
    if (texte.trim().length < 3) return;
    const controleur = new AbortController();
    const minuteur = setTimeout(async () => {
      try {
        setSuggestions(await chercherAdresse(texte, controleur.signal));
        setErreur(null);
      } catch (err) {
        if (err.name !== 'AbortError') setErreur(err.message);
      }
    }, 250);
    return () => {
      clearTimeout(minuteur);
      controleur.abort();
    };
  }, [texte]);

  // Moins de 3 lettres : on n'affiche pas de suggestions
  const visibles = texte.trim().length >= 3 ? suggestions : [];

  const choisir = (s) => {
    setTexte(s.label);
    setOuvert(false);
    setActif(-1);
    onChoisir({ lat: s.lat, lon: s.lon, label: s.label });
  };

  const clavier = (e) => {
    if (!ouvert || visibles.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActif((i) => (i + 1) % visibles.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActif((i) => (i <= 0 ? visibles.length - 1 : i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choisir(visibles[actif >= 0 ? actif : 0]);
    } else if (e.key === 'Escape') {
      setOuvert(false);
    }
  };

  const meLocaliser = () => {
    if (!navigator.geolocation) {
      setErreur("Votre navigateur ne permet pas la géolocalisation");
      return;
    }
    setLocalisation(true);
    setErreur(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocalisation(false);
        setTexte('');
        onChoisir({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          label: 'Ma position',
        });
      },
      () => {
        setLocalisation(false);
        setErreur("Impossible d'obtenir votre position");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <input
          type="search"
          value={texte}
          onChange={(e) => {
            setTexte(e.target.value);
            setOuvert(true);
            setActif(-1);
          }}
          onFocus={() => setOuvert(true)}
          onBlur={() => setTimeout(() => setOuvert(false), 150)}
          onKeyDown={clavier}
          placeholder="Ville ou adresse (ex. Versailles)"
          aria-label="Rechercher une ville ou une adresse"
          role="combobox"
          aria-expanded={ouvert && visibles.length > 0}
          aria-controls="suggestions"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
        />
        {ouvert && visibles.length > 0 && (
          <ul
            id="suggestions"
            role="listbox"
            className="absolute z-[1000] mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 shadow-lg"
          >
            {visibles.map((s, i) => (
              <li
                key={s.id}
                role="option"
                aria-selected={i === actif}
                onMouseDown={() => choisir(s)}
                className={`cursor-pointer px-3 py-2 text-sm ${
                  i === actif ? 'bg-emerald-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="font-medium">{s.label}</div>
                {s.contexte && <div className="text-xs text-slate-500">{s.contexte}</div>}
              </li>
            ))}
          </ul>
        )}
      </div>
      <button
        type="button"
        onClick={meLocaliser}
        disabled={localisation}
        className="flex items-center justify-center gap-2 rounded-lg border border-emerald-600 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
      >
        <span aria-hidden>📍</span>
        {localisation ? 'Localisation en cours…' : 'Me localiser'}
      </button>
      {erreur && <p className="text-sm text-red-600">{erreur}</p>}
    </div>
  );
}
