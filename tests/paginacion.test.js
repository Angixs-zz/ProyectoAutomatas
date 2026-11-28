import test from 'node:test';
import assert from 'node:assert/strict';
import { paginar } from '../paginacion.js';

test('pagina listas largas, ajusta la página y conserva los extremos', () => {
  const datos = Array.from({ length: 23 }, (_, i) => i + 1);
  assert.deepEqual(paginar(datos, 1, 10).elementos, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(paginar(datos, 3, 10).elementos, [21, 22, 23]);
  assert.equal(paginar(datos, 3, 10).paginas, 3);
  assert.equal(paginar(datos, 9, 10).pagina, 3);
  assert.equal(paginar(datos, 0, 10).pagina, 1);
  assert.deepEqual(paginar([], 4, 10), { pagina: 1, paginas: 1, elementos: [] });
});
