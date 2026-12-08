import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceKm, formatDistance, formatPrix, depuis } from '../lib/geo.js';

test('distance Paris – Versailles ≈ 17 km', () => {
  const d = distanceKm({ lat: 48.8566, lon: 2.3522 }, { lat: 48.8049, lon: 2.1204 });
  assert.ok(d > 16 && d < 18, `distance obtenue : ${d}`);
});

test('distance nulle entre un point et lui-même', () => {
  assert.equal(distanceKm({ lat: 45, lon: 4 }, { lat: 45, lon: 4 }), 0);
});

test('formatage des distances et des prix', () => {
  assert.equal(formatDistance(0.45), '450 m');
  assert.equal(formatDistance(3.26), '3,3 km');
  assert.equal(formatPrix(1.9), '1,900 €/L');
});

test('ancienneté d’un prix', () => {
  const maintenant = Date.parse('2026-12-09T12:00:00Z');
  assert.equal(depuis('2026-12-09T11:30:00Z', maintenant), 'il y a 30 min');
  assert.equal(depuis('2026-12-09T09:00:00Z', maintenant), 'il y a 3 h');
  assert.equal(depuis('2026-12-06T12:00:00Z', maintenant), 'il y a 3 j');
  assert.equal(depuis(null, maintenant), null);
});
