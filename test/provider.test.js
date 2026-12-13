import test from 'node:test';
import assert from 'node:assert/strict';
import { FilmpalastProvider } from '../src/providers/filmpalast.js';

test('provider exposes expected source identity', () => {
  const p = new FilmpalastProvider({ baseUrl: 'https://example.test/', id: 'filmpalast' });
  assert.equal(p.base, 'https://example.test/');
});
