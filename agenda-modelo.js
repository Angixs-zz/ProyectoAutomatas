// La agenda proyecta tareas reales. Los turnos propuestos no son datos guardados.
export function seleccionarAgenda(tareas, mes, persona = '') {
  const visibles = tareas.filter(t => !persona || (persona === 'sin-asignar'
    ? !t.responsableId : t.responsableId === persona));
  return {
    conFecha: visibles.filter(t => t.fecha && t.fecha.slice(0, 7) === mes)
      .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.titulo.localeCompare(b.titulo, 'es')),
    sinFecha: visibles.filter(t => !t.fecha),
  };
}

function cadena(valor) {
  if (!valor.trim() || /["\r\n]/.test(valor)) throw new Error('Usa texto sin comillas dobles ni saltos de línea.');
  return `"${valor}"`;
}

export function prepararTurnos({ titulo, fecha, veces, asignacion }, { tareas, integrantes }) {
  const inicio = new Date(`${fecha}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !Number.isFinite(+inicio) || inicio.toISOString().slice(0, 10) !== fecha)
    throw new Error('Elige una fecha válida.');
  if (!Number.isInteger(veces) || veces < 1 || veces > 12) throw new Error('Elige entre 1 y 12 turnos.');
  titulo = titulo.trim();
  cadena(titulo);
  const rotar = asignacion === 'rotar';
  const fija = integrantes.find(p => p.id === asignacion);
  if ((rotar && !integrantes.length) || (!rotar && asignacion && !fija)) throw new Error('Elige un integrante disponible.');
  let cola = [...integrantes];
  const programa = [];
  for (let i = 0; i < veces; i++) {
    const dia = new Date(+inicio + i * 7 * 86400000).toISOString().slice(0, 10);
    const nombre = veces === 1 ? titulo : `${titulo} · ${dia}`;
    if (tareas.some(t => t.titulo === nombre)) throw new Error(`Ya existe «${nombre}». Elige otro título.`);
    programa.push(`CREAR TAREA ${cadena(nombre)} FECHA "${dia}"`);
    let persona = fija;
    if (rotar) {
      // Quien ya tiene turno ese día conserva su lugar para la próxima semana.
      const ocupados = new Set(tareas.filter(t => t.fecha === dia && t.estado !== 'CANCELADA').map(t => t.responsableId));
      persona = cola.find(p => !ocupados.has(p.id));
      if (!persona) throw new Error(`Todo el equipo tiene turno el ${dia}. Cambia la fecha o asigna manualmente.`);
      cola = [...cola.filter(p => p !== persona), persona];
    }
    if (persona) programa.push(`ASIGNAR TAREA ${cadena(nombre)} A ${cadena(persona.nombre)}`);
  }
  return programa.join('\n');
}
