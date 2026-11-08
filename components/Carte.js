'use client';
import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const CARBURANTS = [
  { cle: 'gazole', label: 'Gazole' },
  { cle: 'sp95', label: 'SP95' },
  { cle: 'e10', label: 'SP95-E10' },
  { cle: 'sp98', label: 'SP98' },
  { cle: 'e85', label: 'E85' },
  { cle: 'gplc', label: 'GPLc' },
];

function couleur(prix, min, max) {
  const ratio = max === min ? 0 : Math.min(1, Math.max(0, (prix - min) / (max - min)));
  const teinte = 120 - ratio * 120;
  return `hsl(${teinte}, 80%, 42%)`;
}

export default function Carte() {
  const [stations, setStations] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [carburant, setCarburant] = useState('gazole');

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

    const stationsFiltrees = stations.filter((s) => s.prix[carburant] !== null);
  const prixListe = stationsFiltrees.map((s) => s.prix[carburant]);
  const prixMin = prixListe.length ? Math.min(...prixListe) : 0;
  const prixMax = prixListe.length ? Math.max(...prixListe) : 0;

  // Échelle de couleurs : on ignore les 5 % de prix les plus extrêmes
  const tries = [...prixListe].sort((a, b) => a - b);
  const echelleMin = tries.length ? tries[Math.floor(tries.length * 0.05)] : 0;
  const echelleMax = tries.length ? tries[Math.floor(tries.length * 0.95)] : 0;
  return (
    <div>
      <div style={{ margin: '12px 0' }}>
        <label htmlFor='carburant'>Carburant : </label>
        <select
          id='carburant'
          value={carburant}
          onChange={(e) => setCarburant(e.target.value)}
        >
          {CARBURANTS.map((c) => (
            <option key={c.cle} value={c.cle}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {chargement && <p>Chargement des stations...</p>}
      {erreur && <p style={{ color: 'red' }}>{erreur}</p>}
      {!chargement && !erreur && (
        <p>
          {stationsFiltrees.length} stations vendent ce carburant · le moins cher :{' '}
          <strong style={{ color: 'green' }}>{prixMin.toFixed(3)} €/L</strong> · le plus
          cher : <strong style={{ color: 'red' }}>{prixMax.toFixed(3)} €/L</strong>
        </p>
      )}
             <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '8px 0', fontSize: 14 }}>
        <span>Moins cher</span>
        <div
          style={{
            width: 160,
            height: 12,
            borderRadius: 6,
            background:
              'linear-gradient(to right, hsl(120,80%,42%), hsl(60,80%,42%), hsl(0,80%,42%))',
          }}
        />
        <span>Plus cher</span>
      </div>
      
      <MapContainer
        center={[48.8566, 2.3522]}
        zoom={10}
        style={{ height: '75vh', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
        />
        {stationsFiltrees.map((s) => (
          <CircleMarker
            key={`${s.id}-${carburant}`}
            center={[s.lat, s.lon]}
            radius={8}
            pathOptions={{
              color: '#333',
              weight: 1,
              fillColor: couleur(s.prix[carburant], echelleMin, echelleMax),
              fillOpacity: 0.9,
            }}
          >
            <Tooltip>{s.prix[carburant].toFixed(3)} €/L</Tooltip>
            <Popup>
              <strong>{s.nom}</strong>
              <br />
              {s.adresse}, {s.cp} {s.ville}
              {s.h24 && <div>Ouvert 24h/24</div>}
              <ul style={{ margin: '8px 0 0', paddingLeft: 16 }}>
                {CARBURANTS.filter((c) => s.prix[c.cle] !== null).map((c) => (
                  <li key={c.cle}>
                    {c.label} : {s.prix[c.cle].toFixed(3)} €/L
                  </li>
                ))}
              </ul>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}