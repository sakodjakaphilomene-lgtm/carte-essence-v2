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
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import Recherche from './Recherche';
import ListeStations from './ListeStations';
import { distanceKm, formatPrix } from '@/lib/geo';

const CARBURANTS = [
  { cle: 'gazole', label: 'Gazole' },
  { cle: 'sp95', label: 'SP95' },
  { cle: 'e10', label: 'SP95-E10' },
  { cle: 'sp98', label: 'SP98' },
  { cle: 'e85', label: 'E85' },
  { cle: 'gplc', label: 'GPLc' },
];

const RAYONS = [2, 5, 10, 20];
const CENTRE_DEFAUT = [48.8566, 2.3522];

function couleur(prix, min, max) {
  const ratio = max === min ? 0 : Math.min(1, Math.max(0, (prix - min) / (max - min)));
  const teinte = 120 - ratio * 120;
  return `hsl(${teinte}, 80%, 42%)`;
}

// Déplace la carte quand on choisit un lieu ou une station
function Deplacement({ position, rayon, cible }) {
  const map = useMap();
  useEffect(() => {
    if (!position) return;
    const zoom = rayon <= 2 ? 14 : rayon <= 5 ? 13 : rayon <= 10 ? 12 : 11;
    map.flyTo([position.lat, position.lon], zoom, { duration: 0.8 });
  }, [map, position, rayon]);
  useEffect(() => {
    if (!cible) return;
    map.flyTo([cible.lat, cible.lon], Math.max(map.getZoom(), 15), { duration: 0.6 });
  }, [map, cible]);
  return null;
}

export default function Carte() {
  const [stations, setStations] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [carburant, setCarburant] = useState('gazole');
  const [position, setPosition] = useState(null);
  const [rayon, setRayon] = useState(5);
  const [tri, setTri] = useState('prix');
  const [cible, setCible] = useState(null);
  const marqueurs = useRef({});

  useEffect(() => {
    const charger = async () => {
      try {
        const reponse = await fetch('/api/stations');
        if (!reponse.ok) {
          throw new Error(`Erreur serveur : code ${reponse.status}`);
        }
        setStations(await reponse.json());
      } catch (err) {
        setErreur(err.message);
      } finally {
        setChargement(false);
      }
    };
    charger();
  }, []);

  const stationsFiltrees = useMemo(
    () => stations.filter((s) => s.prix[carburant] !== null),
    [stations, carburant]
  );

  // Échelle de couleurs : on ignore les 5 % de prix les plus extrêmes
  const { prixMin, prixMax, echelleMin, echelleMax } = useMemo(() => {
    const tries = stationsFiltrees.map((s) => s.prix[carburant]).sort((a, b) => a - b);
    if (!tries.length) return { prixMin: 0, prixMax: 0, echelleMin: 0, echelleMax: 0 };
    return {
      prixMin: tries[0],
      prixMax: tries[tries.length - 1],
      echelleMin: tries[Math.floor(tries.length * 0.05)],
      echelleMax: tries[Math.floor(tries.length * 0.95)],
    };
  }, [stationsFiltrees, carburant]);

  // Stations dans le rayon choisi autour du lieu recherché
  const proches = useMemo(() => {
    if (!position) return [];
    return stationsFiltrees
      .map((s) => ({ ...s, distance: distanceKm(position, s) }))
      .filter((s) => s.distance <= rayon)
      .sort((a, b) =>
        tri === 'prix'
          ? a.prix[carburant] - b.prix[carburant] || a.distance - b.distance
          : a.distance - b.distance
      );
  }, [stationsFiltrees, position, rayon, tri, carburant]);

  const selectionner = (s) => {
    setCible({ lat: s.lat, lon: s.lon, id: s.id, t: Date.now() });
    // On ouvre la bulle une fois l'animation de la carte terminée
    setTimeout(() => marqueurs.current[s.id]?.openPopup(), 650);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <aside className="flex w-full flex-col gap-4 border-b border-slate-200 bg-slate-50 p-4 text-slate-900 md:h-full md:w-96 md:overflow-y-auto md:border-b-0 md:border-r">
        <Recherche onChoisir={setPosition} />

        <div className="grid grid-cols-2 gap-2 text-sm">
          <label className="flex flex-col gap-1">
            <span className="font-medium text-slate-600">Carburant</span>
            <select
              value={carburant}
              onChange={(e) => setCarburant(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5"
            >
              {CARBURANTS.map((c) => (
                <option key={c.cle} value={c.cle}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-medium text-slate-600">Rayon</span>
            <select
              value={rayon}
              onChange={(e) => setRayon(Number(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5"
            >
              {RAYONS.map((r) => (
                <option key={r} value={r}>
                  {r} km
                </option>
              ))}
            </select>
          </label>
        </div>

        {chargement && <p className="text-sm text-slate-500">Chargement des stations…</p>}
        {erreur && <p className="text-sm text-red-600">{erreur}</p>}

        {!chargement && !erreur && (
          <div className="rounded-lg bg-white p-3 text-sm shadow-sm">
            <p>
              <strong>{stationsFiltrees.length}</strong> stations vendent ce carburant en
              Île-de-France
            </p>
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-green-700">{formatPrix(prixMin)}</span>
              <div
                className="h-2 flex-1 rounded-full"
                style={{
                  background:
                    'linear-gradient(to right, hsl(120,80%,42%), hsl(60,80%,42%), hsl(0,80%,42%))',
                }}
              />
              <span className="font-semibold text-red-700">{formatPrix(prixMax)}</span>
            </div>
          </div>
        )}

        {position ? (
          <ListeStations
            stations={proches}
            carburant={carburant}
            tri={tri}
            onTri={setTri}
            rayon={rayon}
            lieu={position.label}
            selection={cible?.id}
            onSelection={selectionner}
          />
        ) : (
          !chargement && (
            <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">
              Recherchez une ville ou utilisez « Me localiser » pour voir les stations les
              moins chères et les plus proches.
            </p>
          )
        )}
      </aside>

      <div className="relative h-[60vh] shrink-0 md:h-auto md:flex-1">
        <MapContainer center={CENTRE_DEFAUT} zoom={10} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Deplacement position={position} rayon={rayon} cible={cible} />

          {position && (
            <>
              <Circle
                center={[position.lat, position.lon]}
                radius={rayon * 1000}
                pathOptions={{ color: '#059669', weight: 1, fillOpacity: 0.05 }}
              />
              <CircleMarker
                center={[position.lat, position.lon]}
                radius={7}
                pathOptions={{ color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }}
              >
                <Tooltip>{position.label}</Tooltip>
              </CircleMarker>
            </>
          )}

          {stationsFiltrees.map((s) => (
            <CircleMarker
              key={`${s.id}-${carburant}`}
              ref={(m) => {
                if (m) marqueurs.current[s.id] = m;
              }}
              center={[s.lat, s.lon]}
              radius={cible?.id === s.id ? 11 : 8}
              pathOptions={{
                color: cible?.id === s.id ? '#0f172a' : '#333',
                weight: cible?.id === s.id ? 3 : 1,
                fillColor: couleur(s.prix[carburant], echelleMin, echelleMax),
                fillOpacity: 0.9,
              }}
              eventHandlers={{ click: () => setCible({ lat: s.lat, lon: s.lon, id: s.id, t: Date.now() }) }}
            >
              <Tooltip>{formatPrix(s.prix[carburant])}</Tooltip>
              <Popup>
                <strong>{s.nom}</strong>
                <br />
                {s.adresse}, {s.cp} {s.ville}
                {s.h24 && <div>Automate 24h/24</div>}
                <ul style={{ margin: '8px 0 0', paddingLeft: 16 }}>
                  {CARBURANTS.filter((c) => s.prix[c.cle] !== null).map((c) => (
                    <li key={c.cle} style={{ fontWeight: c.cle === carburant ? 700 : 400 }}>
                      {c.label} : {formatPrix(s.prix[c.cle])}
                    </li>
                  ))}
                </ul>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Itinéraire →
                </a>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
