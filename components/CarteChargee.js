'use client';
import dynamic from 'next/dynamic';

// Leaflet utilise window : on le charge uniquement dans le navigateur
const Carte = dynamic(() => import('./Carte'), {
  ssr: false,
  loading: () => <p>Chargement de la carte...</p>,
});

export default function CarteChargee() {
  return <Carte />;
}