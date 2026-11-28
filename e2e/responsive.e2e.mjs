// Prueba visual/funcional aislada: Chrome headless + API en memoria; no toca PostgreSQL.
// npm run test:responsive (CHROME_BIN permite elegir otro Chromium).
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { crearAplicacion } from '../src/api/servidor.js';
import { crearServiciosEnMemoria } from '../src/ejecutor/servicios-memoria.js';

async function abrirNavegador() {
  const perfil = await mkdtemp(path.join(tmpdir(), 'autotask-responsive-'));
  const chrome = spawn(process.env.CHROME_BIN ?? 'google-chrome', [
    '--headless=new', '--remote-debugging-pipe', `--user-data-dir=${perfil}`,
    '--no-first-run', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  let secuencia = 0;
  let buffer = '';
  const pendientes = new Map();
  const cerrado = new Promise(resolve => {
    chrome.once('exit', resolve);
    chrome.once('error', resolve);
  });
  const rechazarPendientes = error => {
    for (const p of pendientes.values()) {
      clearTimeout(p.reloj);
      p.reject(error);
    }
    pendientes.clear();
  };
  chrome.on('error', rechazarPendientes);
  chrome.on('exit', () => rechazarPendientes(new Error('Chrome se cerró.')));
  chrome.stdio[4].setEncoding('utf8').on('data', datos => {
    buffer += datos;
    let fin;
    while ((fin = buffer.indexOf('\0')) >= 0) {
      const mensaje = JSON.parse(buffer.slice(0, fin));
      buffer = buffer.slice(fin + 1);
      const p = pendientes.get(mensaje.id);
      if (!p) continue;
      clearTimeout(p.reloj);
      pendientes.delete(mensaje.id);
      if (mensaje.error) p.reject(new Error(JSON.stringify(mensaje.error)));
      else p.resolve(mensaje.result);
    }
  });
  const rpc = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++secuencia;
    const reloj = setTimeout(() => {
      pendientes.delete(id);
      reject(new Error(`Chrome agotó el tiempo: ${method}`));
    }, 10000);
    pendientes.set(id, { resolve, reject, reloj });
    chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });
  const cerrar = async () => {
    if (chrome.pid && chrome.exitCode === null && !chrome.killed) {
      await rpc('Browser.close').catch(() => chrome.kill());
    }
    await cerrado;
    await rm(perfil, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  };
  try {
    const { targetInfos } = await rpc('Target.getTargets');
    const { sessionId } = await rpc('Target.attachToTarget', {
      targetId: targetInfos.find(t => t.type === 'page').targetId, flatten: true,
    });
    const js = async expression => {
      const r = await rpc('Runtime.evaluate', {
        expression, returnByValue: true, awaitPromise: true,
      }, sessionId);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    const esperar = async condicion => {
      await js(`new Promise((resolve,reject)=>{
        const limite=Date.now()+8000;
        function revisar(){
          if(${condicion}) return resolve(true);
          if(Date.now()>limite) return reject(new Error('La interfaz no terminó de cargar'));
          setTimeout(revisar,30);
        }
        revisar();
      })`);
    };
    return { rpc: (metodo, params) => rpc(metodo, params, sessionId), js, esperar, cerrar };
  } catch (error) {
    await cerrar();
    throw error;
  }
}

async function comprobarAncho(navegador, ancho, contexto) {
  const medidas = await navegador.js(`(()=>{
    const raiz=document.querySelector('dialog[open]') ?? document.body;
    const fuera=[...raiz.querySelectorAll('button,input,select,textarea,.agenda-panel,.board-card,.history-item,.profile-task')]
      .filter(e=>{
        if(e.closest('.balance-scroll')) return false; // Tabla ancha con desplazamiento propio.
        const r=e.getBoundingClientRect();
        return r.width>0 && (r.left < -1 || r.right > ${ancho}+1);
      }).map(e=>e.id || e.className || e.tagName);
    const d=document.querySelector('dialog[open]');
    return {
      viewport:innerWidth,
      ancho:document.documentElement.clientWidth,
      contenido:document.documentElement.scrollWidth,
      fuera,
      dialogo:d ? {ancho:d.clientWidth,contenido:d.scrollWidth,alto:d.getBoundingClientRect().height} : null
    };
  })()`);
  assert.equal(medidas.viewport, ancho, `${contexto}: escala del viewport`);
  assert.ok(medidas.contenido <= medidas.ancho + 1, `${contexto}: desbordamiento de página ${JSON.stringify(medidas)}`);
  assert.deepEqual(medidas.fuera, [], `${contexto}: controles cortados`);
  if (medidas.dialogo) {
    assert.ok(medidas.dialogo.contenido <= medidas.dialogo.ancho + 1, `${contexto}: desbordamiento del diálogo`);
  }
}

test('todas las vistas se adaptan al teléfono, tablet y escritorio', { timeout: 120000 }, async () => {
  const usuarios = ['Yareli', 'Diego', 'Angel', 'Edwin', 'Melody', 'Miguel Angel']
    .map((nombre, i) => ({ id: `u${i}`, nombre }));
  const tareas = Array.from({ length: 60 }, (_, i) => ({
    id: i === 0 ? 'id_largo_'.repeat(20) : `t${i}`,
    titulo: i === 0 ? 'X'.repeat(100) : `Turno del equipo ${i + 1}`,
    estado: ['PENDIENTE', 'EN_PROGRESO', 'COMPLETADA', 'CANCELADA'][Math.floor(i / 15)],
    responsableId: `u${i % 6}`,
    fecha: i % 2 ? null : '2026-11-28',
  }));
  const servicios = crearServiciosEnMemoria({ tareas, usuarios });
  const server = http.createServer(crearAplicacion({
    servicios,
    historialInicial: Array.from({ length: 19 }, (_, i) => ({
      id: `h${i}`, fecha: '2026-11-27T10:00:00Z', tipo: 'operacion',
      operacion: 'crear', resultado: 'exito', detalle: 'Detalle'.repeat(40),
      instruccion: `CREAR TAREA "${'X'.repeat(100)}"`,
    })),
  }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let navegador;
  try {
    navegador = await abrirNavegador();
    const { rpc, js, esperar } = navegador;
    const url = `http://127.0.0.1:${server.address().port}`;
    for (const [ancho, alto] of [[320,700], [375,812], [414,896], [640,800], [741,900], [768,1024], [812,375], [1024,768], [1440,900]]) {
      await rpc('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: ancho < 900 });
      for (const ruta of ['/', '/calendario-local.html']) {
        await rpc('Page.navigate', { url: url + ruta });
        await esperar(ruta === '/' ? `document.querySelectorAll('.board-card').length===40` : `document.querySelectorAll('.week-row').length>0`);
        if (ruta === '/') {
          await js(`document.querySelector('#agenda-mes').value='2026-11';document.querySelector('#agenda-mes').dispatchEvent(new Event('change'))`);
        }
        await js('document.fonts.ready');
        for (const tema of ['light', 'dark']) {
          await js(`document.documentElement.dataset.theme='${tema}'`);
          await comprobarAncho(navegador, ancho, `${ruta} ${ancho}×${alto} ${tema}`);
        }
        if (ancho <= 640) {
          assert.deepEqual(await js(`Array.from(document.querySelectorAll('button')).filter(e=>{
            const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.height<43;
          }).map(e=>e.id||e.className)`), [], `${ruta} ${ancho}: botones táctiles`);
          assert.deepEqual(await js(`Array.from(document.querySelectorAll('input:not([type="checkbox"]),select,textarea')).filter(e=>{
            return e.getBoundingClientRect().width>0&&parseFloat(getComputedStyle(e).fontSize)<16;
          }).map(e=>e.id)`), [], `${ruta} ${ancho}: campos legibles sin zoom`);
        }
        if (ruta === '/') {
          for (const selector of ['#agenda-paginacion-agenda', '#agenda-paginacion-sinFecha', '#history-pagination', '[data-estado="PENDIENTE"] .paginacion']) {
            await js(`document.querySelector('${selector} button:last-child').click()`);
            assert.match(await js(`document.querySelector('${selector} span').textContent`), /Página 2 de/);
          }
          await comprobarAncho(navegador, ancho, `paginación ${ancho}`);
          await js(`document.querySelector('#agenda-titulo').value='Prueba de teléfono';document.querySelector('#agenda-fecha').value='2026-11-28';document.querySelector('#agenda-form').requestSubmit()`);
          assert.match(await js(`document.querySelector('#console-input').value`), /CREAR TAREA "Prueba de teléfono"/);
          await js(`document.querySelector('#console-validate').click()`);
          await esperar(`document.querySelector('#console-status').dataset.estado==='exito'`);
          assert.equal(servicios.obtenerEstado().tareas.length, 60, 'Validar no escribe');
          await comprobarAncho(navegador, ancho, `resultado consola ${ancho}`);
          await js(`document.querySelector('#console-input').value='CREAR TAREA';document.querySelector('#console-validate').click()`);
          await esperar(`document.querySelectorAll('.console-diagnostic').length>0`);
          await comprobarAncho(navegador, ancho, `error consola ${ancho}`);
        } else {
          if (ancho <= 640) {
            assert.ok(await js(`document.querySelector('.configuration').getBoundingClientRect().top>document.querySelector('.calendar-section').getBoundingClientRect().top`), 'El calendario precede a la configuración');
          }
          await js(`document.querySelector('#balance-button').click()`);
          await comprobarAncho(navegador, ancho, `reparto ${ancho}`);
          await js(`document.querySelector('#balance-dialog [data-profile]').click()`);
          assert.equal(await js(`document.querySelector('#person-dialog').open`), true);
          await comprobarAncho(navegador, ancho, `perfil ${ancho}`);
          await js(`document.querySelector('#close-person-dialog').click();document.querySelector('#tasks-button').click()`);
          await comprobarAncho(navegador, ancho, `tareas ${ancho}`);
          await js(`document.querySelector('#close-tasks-dialog').click()`);
        }
        console.log(`OK ${ruta} ${ancho}×${alto}: temas, controles, ${ruta === '/' ? 'paginación y consola' : 'reparto, perfil y formulario'}`);
      }
    }
  } finally {
    if (navegador) await navegador.cerrar();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
