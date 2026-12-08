export const CARBURANTS = [
  { cle: 'gazole', label: 'Gazole' },
  { cle: 'sp95', label: 'SP95' },
  { cle: 'e10', label: 'SP95-E10' },
  { cle: 'sp98', label: 'SP98' },
  { cle: 'e85', label: 'E85' },
  { cle: 'gplc', label: 'GPLc' },
];

// L'API officielle ne donne pas le nom des stations : on l'affiche quand on le connaît
export const nomStation = (s) =>
  s.nom ?? (s.marque ? `${s.marque} ${s.ville}` : `Station-service ${s.ville}`);
