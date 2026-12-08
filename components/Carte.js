'use client';
import { useState, useEffect, useMemo, useRef } from 'react';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Circle,
  Popup,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import Recherche from './Recherche';
import ListeStations from './ListeStations';
import { distanceKm, formatPrix, depuis } from '@/lib/geo';
import { statutOuverture } from '@/lib/horaires';
import { CARBURANTS, nomStation } from '@/lib/stations';

const RAYONS = [2, 5, 10, 20];
const RESERVOIRS = [30, 40, 50, 60, 70];
const DEPART = { lat: 48.8566, lon: 2.3522, label: 'Paris' };

function couleur(prix, min, max) {
  const ratio = max === min ? 0 : Math.min(1, Math.max(0, (prix - min) / (max - min)));
  const teinte = 120 - ratio * 120;
  return `hsl(${teinte}, 80%, 42%)`;
}

// Déplace la carte quand on choisit un lieu ou une station, et signale ses déplacements
function Pilote({ position, rayon, cible, onDeplacement }) {
  const map = useMap();
  useEffect(() => {
    const zoom = rayon <= 2 ? 14 : rayon <= 5 ? 13 : rayon <= 10 ? 12 : 11;
    map.flyTo([position.lat, position.lon], zoom, { duration: 0.8 });
  }, [map, position, rayon]);
  useEffect(() => {
    if (!cible) return;
    map.flyTo([cible.lat, cible.lon], Math.max(map.getZoom(), 15), { duration: 0.6 });
  }, [map, cible]);
  useMapEvents({
    moveend: () => {
      const c = map.getCenter();
      onDeplacement({ lat: c.lat, lon: c.lng });
    },
  });
  return null;
}

export default function Carte() {
  const [position, setPosition] = useState(DEPART);
  const [rayon, setRayon] = useState(5);
  const [reponse, setReponse] = useState({ cle: null, stations: [], erreur: null });
  const [moyennes, setMoyennes] = useState(null);
  const [carburant, setCarburant] = useState('gazole');
  const [tri, setTri] = useState('prix');
  const [reservoir, setReservoir] = useState(50);
  const [ouvertesSeulement, setOuvertesSeulement] = useState(false);
  const [cible, setCible] = useState(null);
  const [centreCarte, setCentreCarte] = useState(null);
  const marqueurs = useRef({});

  // Stations autour du lieu choisi, demandées à notre propre API
  const cle = `${position.lat},${position.lon},${rayon}`;
  const chargement = reponse.cle !== cle;
  useEffect(() => {
    const controleur = new AbortController();
    const params = new URLSearchParams({ lat: position.lat, lon: position.lon, rayon });
    fetch(`/api/stations?${params}`, { signal: controleur.signal })
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.erreur ?? `Erreur serveur : code ${r.status}`);
        setReponse({ cle, stations: json, erreur: null });
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setReponse({ cle, stations: [], erreur: err.message });
      });
    return () => controleur.abort();
  }, [cle, position, rayon]);

  useEffect(() => {
    fetch('/api/moyennes')
      .then((r) => (r.ok ? r.json() : null))
      .then(setMoyennes)
      .catch(() => setMoyennes(null));
  }, []);

  const { stations, erreur } = reponse;

  // Stations qui vendent le carburant choisi, avec distance et statut d'ouverture
  const proches = useMemo(() => {
    const maintenant = new Date();
    return stations
      .filter((s) => s.prix[carburant] !== null)
      .map((s) => ({ ...s, distance: distanceKm(position, s), statut: statutOuverture(s, maintenant) }))
      .filter((s) => s.distance <= rayon)
      .filter((s) => !ouvertesSeulement || s.statut.ouvert !== false)
      .sort((a, b) =>
        tri === 'prix'
          ? a.prix[carburant] - b.prix[carburant] || a.distance - b.distance
          : a.distance - b.distance
      );
  }, [stations, position, rayon, tri, carburant, ouvertesSeulement]);

  const { echelleMin, echelleMax, moyenneZone } = useMemo(() => {
    const tries = proches.map((s) => s.prix[carburant]).sort((a, b) => a - b);
    if (!tries.length) return { echelleMin: 0, echelleMax: 0, moyenneZone: null };
    return {
      echelleMin: tries[Math.floor(tries.length * 0.05)],
      echelleMax: tries[Math.floor((tries.length - 1) * 0.95)],
      moyenneZone: tries.reduce((a, b) => a + b, 0) / tries.length,
    };
  }, [proches, carburant]);

  const moyenneFrance = moyennes?.[carburant] ?? null;
  const ecart = moyenneZone && moyenneFrance ? moyenneZone - moyenneFrance : null;

  // Le bouton « Rechercher dans cette zone » apparaît quand on a déplacé la carte
  const zoneDeplacee =
    centreCarte && distanceKm(centreCarte, position) > Math.max(0.5, rayon * 0.25);

  const choisirLieu = (lieu) => {
    setCible(null);
    setCentreCarte(null);
    setPosition(lieu);
  };

  const selectionner = (s) => {
    setCible({ lat: s.lat, lon: s.lon, id: s.id, t: Date.now() });
    // On ouvre la bulle une fois l'animation de la carte terminée
    setTimeout(() => marqueurs.current[s.id]?.openPopup(), 650);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <aside className="flex w-full flex-col gap-4 border-b border-slate-200 bg-slate-50 p-4 text-slate-900 md:h-full md:w-[26rem] md:overflow-y-auto md:border-b-0 md:border-r">
        <Recherche onChoisir={choisirLieu} />

        <div className="grid grid-cols-3 gap-2 text-sm">
          <Choix label="Carburant" valeur={carburant} onChange={setCarburant}
            options={CARBURANTS.map((c) => [c.cle, c.label])} />
          <Choix label="Rayon" valeur={rayon} onChange={(v) => setRayon(Number(v))}
            options={RAYONS.map((r) => [r, `${r} km`])} />
          <Choix label="Réservoir" valeur={reservoir} onChange={(v) => setReservoir(Number(v))}
            options={RESERVOIRS.map((r) => [r, `${r} L`])} />
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={ouvertesSeulement}
            onChange={(e) => setOuvertesSeulement(e.target.checked)}
            className="h-4 w-4 accent-emerald-600"
          />
          Seulement les stations ouvertes maintenant
        </label>

        {erreur && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            Impossible de charger les prix : {erreur}
          </p>
        )}

        {!erreur && !chargement && moyenneZone && (
          <div className="rounded-lg bg-white p-3 text-sm shadow-sm">
            <p>
              Prix moyen autour de <strong>{position.label}</strong> :{' '}
              <strong>{formatPrix(moyenneZone)}</strong>
            </p>
            {ecart !== null && (
              <p className="mt-1 text-xs text-slate-600">
                Moyenne nationale {formatPrix(moyenneFrance)} ·{' '}
                <span className={ecart <= 0 ? 'font-semibold text-green-700' : 'font-semibold text-red-700'}>
                  {ecart <= 0 ? 'moins cher' : 'plus cher'} de{' '}
                  {Math.abs(ecart * 100).toFixed(1).replace('.', ',')} cts/L
                </span>
              </p>
            )}
          </div>
        )}

        {chargement ? (
          <p className="text-sm text-slate-500">Chargement des prix en temps réel…</p>
        ) : (
          !erreur && (
            <ListeStations
              stations={proches}
              carburant={carburant}
              tri={tri}
              onTri={setTri}
              rayon={rayon}
              reservoir={reservoir}
              lieu={position.label}
              selection={cible?.id}
              onSelection={selectionner}
            />
          )
        )}
        <p className="mt-auto pt-2 text-xs text-slate-400">
          Prix officiels du ministère de l&apos;Économie, mis à jour toutes les 10 minutes.
        </p>
      </aside>

      <div className="relative h-[60vh] shrink-0 md:h-auto md:flex-1">
        {zoneDeplacee && (
          <button
            type="button"
            onClick={() => choisirLieu({ ...centreCarte, label: 'cette zone' })}
            className="absolute left-1/2 top-3 z-[1000] -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-lg ring-1 ring-slate-200 hover:bg-slate-50"
          >
            🔍 Rechercher dans cette zone
          </button>
        )}
        <MapContainer center={[DEPART.lat, DEPART.lon]} zoom={13} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Pilote position={position} rayon={rayon} cible={cible} onDeplacement={setCentreCarte} />

          <Circle
            center={[position.lat, position.lon]}
            radius={rayon * 1000}
            pathOptions={{ color: '#059669', weight: 1, fillOpacity: 0.04 }}
          />
          <CircleMarker
            center={[position.lat, position.lon]}
            radius={7}
            pathOptions={{ color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }}
          >
            <Tooltip>{position.label}</Tooltip>
          </CircleMarker>

          {proches.map((s) => (
            <CircleMarker
              key={`${s.id}-${carburant}`}
              ref={(m) => {
                if (m) marqueurs.current[s.id] = m;
              }}
              center={[s.lat, s.lon]}
              radius={cible?.id === s.id ? 12 : 9}
              pathOptions={{
                color: cible?.id === s.id ? '#0f172a' : '#fff',
                weight: cible?.id === s.id ? 3 : 1.5,
                fillColor: couleur(s.prix[carburant], echelleMin, echelleMax),
                fillOpacity: s.statut.ouvert === false ? 0.45 : 0.95,
              }}
              eventHandlers={{ click: () => setCible({ lat: s.lat, lon: s.lon, id: s.id, t: Date.now() }) }}
            >
              <Tooltip>{formatPrix(s.prix[carburant])}</Tooltip>
              <Popup>
                <FicheStation station={s} carburant={carburant} />
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

function Choix({ label, valeur, onChange, options }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="font-medium text-slate-600">{label}</span>
      <select
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-slate-300 bg-white px-2 py-1.5"
      >
        {options.map(([v, texte]) => (
          <option key={v} value={v}>
            {texte}
          </option>
        ))}
      </select>
    </label>
  );
}

function FicheStation({ station: s, carburant }) {
  const couleurStatut =
    s.statut.ouvert === true ? '#15803d' : s.statut.ouvert === false ? '#b91c1c' : '#64748b';
  return (
    <div style={{ minWidth: 220 }}>
      <strong style={{ fontSize: 14 }}>{nomStation(s)}</strong>
      <br />
      {s.adresse}, {s.cp} {s.ville}
      <div style={{ color: couleurStatut, fontWeight: 600, marginTop: 4 }}>{s.statut.texte}</div>
      <table style={{ marginTop: 6, width: '100%', fontSize: 12 }}>
        <tbody>
          {CARBURANTS.filter((c) => s.prix[c.cle] !== null).map((c) => (
            <tr key={c.cle} style={{ fontWeight: c.cle === carburant ? 700 : 400 }}>
              <td>{c.label}</td>
              <td style={{ textAlign: 'right' }}>{formatPrix(s.prix[c.cle])}</td>
              <td style={{ textAlign: 'right', color: '#64748b' }}>{depuis(s.maj[c.cle])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {s.ruptures.length > 0 && (
        <div style={{ color: '#b45309', marginTop: 4 }}>Rupture : {s.ruptures.join(', ')}</div>
      )}
      {s.services.length > 0 && (
        <div style={{ color: '#475569', marginTop: 4, fontSize: 11 }}>
          {s.services.slice(0, 5).join(' · ')}
        </div>
      )}
      <a
        href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`}
        target="_blank"
        rel="noreferrer"
        style={{ display: 'inline-block', marginTop: 6 }}
      >
        Itinéraire →
      </a>
    </div>
  );
}
