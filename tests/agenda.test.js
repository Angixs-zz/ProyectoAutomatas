import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { prepararTurnos, seleccionarAgenda } from '../agenda-modelo.js';
import { paginar } from '../paginacion.js';
import { crearAplicacion } from '../src/api/servidor.js';
import { crearServiciosEnMemoria } from '../src/ejecutor/servicios-memoria.js';

const personas = [{ id: 'a', nombre: 'Ana' }, { id: 'b', nombre: 'Luis' }];
const plan = { titulo: 'Lavar el baño', fecha: '2026-11-28', veces: 2, asignacion: 'rotar' };

test('planificador, consola y agenda comparten tareas, asignaciones y cambios de estado', async t => {
  const servicios = crearServiciosEnMemoria({ tareas: [], usuarios: personas });
  const server = http.createServer(crearAplicacion({ servicios }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/api`;
  const leer = () => fetch(`${url}/tablero`).then(r => r.json());
  const enviar = (ruta, programa) => fetch(`${url}/${ruta}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ programa }),
  }).then(r => r.json());
  const vacio = await leer();
  assert.deepEqual(vacio.integrantes, personas);
  const programa = prepararTurnos(plan, vacio);
  assert.equal((await enviar('validar', programa)).ok, true);
  assert.deepEqual(await leer(), vacio);
  assert.equal((await enviar('ejecutar', programa)).ok, true);
  assert.equal((await enviar('ejecutar', [
    'ASIGNAR TAREA "Lavar el baño · 2026-11-28" A "Luis"',
    'CAMBIAR ESTADO TAREA "Lavar el baño · 2026-11-28" A COMPLETADA',
    'CREAR TAREA "Sin programar"',
  ].join('\n'))).ok, true);
  const { tareas, historial } = await leer();
  const nov = seleccionarAgenda(tareas, '2026-11', 'b');
  assert.deepEqual(nov.conFecha.map(t => [t.responsable, t.fecha, t.estado]), [['Luis', '2026-11-28', 'COMPLETADA']]);
  assert.deepEqual(seleccionarAgenda(tareas, '2026-12', 'b').conFecha.map(t => t.fecha), ['2026-12-05']);
  assert.deepEqual(seleccionarAgenda(tareas, '2026-11', 'sin-asignar').sinFecha.map(t => t.titulo), ['Sin programar']);
  assert.equal(historial.length, 7);
  assert.deepEqual(paginar(nov.conFecha, 1, 6).elementos.map(t => t.fecha), ['2026-11-28']);
});

test('la rotación respeta turnos ocupados, títulos existentes y los literales del lenguaje', () => {
  const datos = { integrantes: personas, tareas: [{ titulo: 'Barrer', responsableId: 'a', fecha: plan.fecha, estado: 'PENDIENTE' }] };
  assert.match(prepararTurnos(plan, datos), /2026-11-28" A "Luis"[\s\S]*2026-12-05" A "Ana"/);
  assert.throws(() => prepararTurnos({ ...plan, titulo: 'Barrer', veces: 1 }, datos), /Ya existe/);
  assert.throws(() => prepararTurnos({ ...plan, titulo: 'Lavar "algo"' }, datos), /comillas/);
});
