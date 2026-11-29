import { prepararTurnos, seleccionarAgenda } from './agenda-modelo.js';
import { paginar, crearPaginacion } from './paginacion.js';

const el = id => document.getElementById(id);
const mes = el('agenda-mes');
const filtro = el('agenda-filtro');
const asignacion = el('agenda-persona');
const hoy = new Date();
const fechaLocal = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
mes.value = fechaLocal.slice(0, 7);
el('agenda-fecha').value = fechaLocal;
let datos = null;
const TAMANO_PAGINA = 6;
const paginas = { agenda: 1, sinFecha: 1 };
const diaSemana = new Intl.DateTimeFormat('es-MX', { weekday: 'short', timeZone: 'UTC' });

function fichaFecha(fecha) {
  const ficha = document.createElement('time');
  ficha.className = 'date-tile';
  ficha.dateTime = fecha;
  const dia = document.createElement('small');
  dia.textContent = diaSemana.format(new Date(`${fecha}T00:00:00Z`)).toUpperCase();
  const numero = document.createElement('strong');
  numero.textContent = fecha.slice(-2);
  ficha.append(dia, numero);
  return ficha;
}

function mostrarLista(id, tareas, vacio, clave) {
  const pagina = paginar(tareas, paginas[clave], TAMANO_PAGINA);
  paginas[clave] = pagina.pagina;
  const lista = pagina.elementos.map(t => {
    const item = document.createElement('li');
    const titulo = document.createElement('strong');
    titulo.textContent = t.titulo;
    const detalle = document.createElement('span');
    detalle.textContent = `${t.responsable ?? 'Sin asignar'} · ${t.estado.replace('_', ' ')}`;
    if (t.fecha) item.append(fichaFecha(t.fecha));
    const contenido = document.createElement('div');
    contenido.append(titulo, detalle);
    item.append(contenido);
    return item;
  });
  if (!lista.length) {
    const item = document.createElement('li');
    item.textContent = vacio;
    lista.push(item);
  }
  const navId = `agenda-paginacion-${clave}`;
  document.getElementById(navId)?.remove();
  const nav = crearPaginacion({
    etiqueta: id === 'agenda-dias' ? 'turnos' : 'tareas sin fecha',
    pagina: pagina.pagina, paginas: pagina.paginas, id: navId,
    onCambio: (nueva) => {
      paginas[clave] = nueva;
      pintar();
      document.getElementById(id)?.scrollIntoView({ block: 'nearest' });
      document.getElementById(navId)?.querySelector('button:not([aria-disabled="true"])')?.focus();
    },
  });
  el(id).replaceChildren(...lista);
  el(id).after(nav);
}

function pintar() {
  if (!datos) return;
  const { conFecha, sinFecha } = seleccionarAgenda(datos.tareas, mes.value, filtro.value);
  el('agenda-status').textContent = `${conFecha.length} ${conFecha.length === 1 ? 'turno' : 'turnos'} en el mes seleccionado.`;
  mostrarLista('agenda-dias', conFecha, 'No hay turnos para este mes y responsable.', 'agenda');
  mostrarLista('agenda-sin-fecha', sinFecha, 'No hay tareas sin fecha para este responsable.', 'sinFecha');
}

function opciones(select, iniciales, integrantes) {
  const anterior = select.value;
  select.replaceChildren(...iniciales, ...integrantes.map(p => new Option(p.nombre, p.id)));
  if ([...select.options].some(o => o.value === anterior)) select.value = anterior;
}

export function actualizarAgenda(snapshot, aviso = '') {
  datos = snapshot;
  el('agenda-campos').disabled = !datos;
  el('agenda-mes').disabled = filtro.disabled = !datos;
  if (!datos) {
    el('agenda-status').textContent = aviso;
    el('agenda-dias').replaceChildren();
    el('agenda-sin-fecha').replaceChildren();
    el('agenda-paginacion-agenda')?.remove();
    el('agenda-paginacion-sinFecha')?.remove();
    return;
  }
  opciones(filtro, [new Option('Todo el equipo', ''), new Option('Sin asignar', 'sin-asignar')], datos.integrantes);
  opciones(asignacion, [new Option('Sin asignar', ''), new Option('Rotar entre integrantes', 'rotar')], datos.integrantes);
  reiniciarPaginas();
  pintar();
}

function reiniciarPaginas() {
  paginas.agenda = 1;
  paginas.sinFecha = 1;
}
filtro.addEventListener('change', () => { reiniciarPaginas(); pintar(); });
mes.addEventListener('change', () => {
  if (!mes.value) mes.value = fechaLocal.slice(0, 7);
  reiniciarPaginas();
  pintar();
});
el('agenda-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!datos) return;
  try {
    const fecha = el('agenda-fecha').value;
    const programa = prepararTurnos({
      titulo: el('agenda-titulo').value, fecha,
      veces: el('agenda-veces').valueAsNumber, asignacion: asignacion.value,
    }, datos);
    el('agenda-mensaje').textContent = '';
    mes.value = fecha.slice(0, 7);
    filtro.value = '';
    reiniciarPaginas();
    pintar();
    window.dispatchEvent(new CustomEvent('autotask:preparar-programa', { detail: programa }));
  } catch (error) {
    el('agenda-mensaje').textContent = error.message;
  }
});

const tema = el('theme-toggle');
function aplicarTema(oscuro) {
  document.documentElement.dataset.theme = oscuro ? 'dark' : 'light';
  tema.setAttribute('aria-pressed', String(oscuro));
}
let oscuro = matchMedia('(prefers-color-scheme: dark)').matches;
try { const valor = localStorage.getItem('autotask-tema'); if (valor) oscuro = valor === 'dark'; } catch {}
aplicarTema(oscuro);
tema.addEventListener('click', () => {
  aplicarTema(document.documentElement.dataset.theme !== 'dark');
  try { localStorage.setItem('autotask-tema', document.documentElement.dataset.theme); } catch {}
});
