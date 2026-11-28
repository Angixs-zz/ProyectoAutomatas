// Paginación accesible para listas. Corta en páginas de tamaño fijo y conserva
// la página actual cuando la lista no cambia, reiniciándola si cambia el total.
export function paginar(elementos, pagina, tamano) {
  const total = elementos.length;
  const paginas = Math.max(1, Math.ceil(total / tamano));
  const actual = Math.min(Math.max(1, Math.trunc(pagina) || 1), paginas);
  return { pagina: actual, paginas, elementos: elementos.slice((actual - 1) * tamano, actual * tamano) };
}

// Los controles se ocultan cuando solo hay una página; los botones usan
// aria-disabled en lugar de disabled para conservar el foco.
export function crearPaginacion({ etiqueta, pagina, paginas, onCambio, id }) {
  const nav = document.createElement('nav');
  nav.className = 'paginacion';
  nav.setAttribute('aria-label', `Páginas de ${etiqueta}`);
  if (id) nav.id = id;
  nav.hidden = paginas <= 1;
  if (nav.hidden) return nav;

  const anterior = document.createElement('button');
  anterior.type = 'button';
  anterior.textContent = '‹ Anterior';
  anterior.setAttribute('aria-disabled', String(pagina <= 1));

  const indicador = document.createElement('span');
  indicador.textContent = `Página ${pagina} de ${paginas}`;
  indicador.setAttribute('aria-live', 'polite');
  if (id) {
    nav.id = id;
    indicador.id = `${id}-estado`;
  }

  const siguiente = document.createElement('button');
  siguiente.type = 'button';
  siguiente.textContent = 'Siguiente ›';
  siguiente.setAttribute('aria-disabled', String(pagina >= paginas));

  anterior.addEventListener('click', () => { if (pagina > 1) onCambio(pagina - 1); });
  siguiente.addEventListener('click', () => { if (pagina < paginas) onCambio(pagina + 1); });
  nav.append(anterior, indicador, siguiente);
  return nav;
}
