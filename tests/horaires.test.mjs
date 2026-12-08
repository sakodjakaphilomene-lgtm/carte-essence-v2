import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statutOuverture } from '../lib/horaires.js';

const semaine = (plages) =>
  ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'].map((jour) => ({
    jour,
    ferme: false,
    plages,
  }));

// Mercredi 9 décembre 2026, heure de Paris (UTC+1)
const a = (heure) => new Date(`2026-12-09T${heure}:00+01:00`);

test('ouverte pendant ses horaires', () => {
  const s = { h24: false, horaires: semaine([['07.00', '21.00']]) };
  assert.deepEqual(statutOuverture(s, a('10:00')), { ouvert: true, texte: "Ouvert jusqu'à 21h00" });
});

test('fermée avant l’ouverture, avec l’heure d’ouverture', () => {
  const s = { h24: false, horaires: semaine([['07.00', '21.00']]) };
  assert.deepEqual(statutOuverture(s, a('06:15')), { ouvert: false, texte: 'Ouvre à 07h00' });
});

test('pause de midi gérée avec deux plages', () => {
  const s = { h24: false, horaires: semaine([['08.00', '12.00'], ['14.00', '19.00']]) };
  assert.equal(statutOuverture(s, a('13:00')).texte, 'Ouvre à 14h00');
  assert.equal(statutOuverture(s, a('15:00')).ouvert, true);
});

test('automate 24h/24 en dehors des horaires', () => {
  const s = { h24: true, horaires: semaine([['07.00', '21.00']]) };
  assert.deepEqual(statutOuverture(s, a('23:30')), { ouvert: true, texte: 'Automate 24h/24' });
});

test('horaires non communiqués', () => {
  assert.equal(statutOuverture({ h24: false, horaires: null }, a('10:00')).ouvert, null);
});
