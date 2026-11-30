# Evidencia EX-56 · Arranque limpio aislado, pruebas, dos optimizaciones, ejecutor y persistencia

**Issue:** `#56` (`[Entrega · EX] Verificar arranque aislado y demostrar las dos optimizaciones`) · **Cierre general:** `#19` y `#20`  
**Responsable:** Edwin Noé Sánchez Chávez (`@noeEdwin`)  
**Fecha de ejecución:** 2026-11-29 (`2026-11-29T21:44:12-06:00`)  
**Commit base verificado de `main`:** `7cc6c4ad4b70c6b42f5a6e90e5194b135231f7b3` (`7cc6c4a`)

> Todas las salidas y capturas de este documento provienen de ejecuciones reales sobre `main` en `7cc6c4a` usando un stack de Docker Compose completamente aislado (`COMPOSE_PROJECT_NAME=autotask_aislado_56`) y un volumen PostgreSQL nuevo y vacío (`autotask_aislado_56_postgres_data`), sin modificar `proyectoautomatas_postgres_data` ni ningún contenedor o volumen de otros proyectos.

---

## 1. Arranque limpio en stack aislado de Docker Compose

En el host de verificación los puertos `5432` y `5433` estaban ocupados por instancias de PostgreSQL de otros proyectos, por lo que se utilizaron puertos libres y un nombre de proyecto Compose nuevo para aislar red, contenedores y volumen:

| Servicio / Recurso | Valor real utilizado | Detalle verificado |
| --- | --- | --- |
| `COMPOSE_PROJECT_NAME` | `autotask_aislado_56` | Proyecto aislado; red `autotask_aislado_56_default` |
| Volumen PostgreSQL | `autotask_aislado_56_postgres_data` | Creado vacío desde cero (sin alterar `proyectoautomatas_postgres_data`) |
| `APP_PORT` | `8090` (`0.0.0.0:8090->8080/tcp`) | `GET http://localhost:8090/api/salud` → `{"ok":true,"almacenamiento":"postgres"}` |
| `POSTGRES_PORT` | `55432` (`0.0.0.0:55432->5432/tcp`) | `autotask_aislado_56-postgres-1` → `Up (healthy)` |
| `SMTP_PORT` | `1125` (`0.0.0.0:1125->1025/tcp`) | Recepción SMTP de pruebas en Mailpit |
| `MAILPIT_UI_PORT` | `8026` (`0.0.0.0:8026->8025/tcp`) | `GET http://localhost:8026/api/v1/messages` → `{"total":0,...,"messages":[]}` |

### Comandos reproducibles

> **Nota técnica:** `DATABASE_URL` apuntando a `localhost:55432` **no** debe exportarse al invocar `docker compose up`, ya que `docker-compose.yml` interpola `${DATABASE_URL:-...}` dentro del contenedor `app` (donde el host interno de PostgreSQL es `postgres:5432`). Solo se pasa `DATABASE_URL` con `localhost:55432` a los comandos ejecutados desde el host, como `npm run test:e2e`.

```sh
unset DATABASE_URL
export COMPOSE_PROJECT_NAME=autotask_aislado_56
export APP_PORT=8090 POSTGRES_PORT=55432 SMTP_PORT=1125 MAILPIT_UI_PORT=8026

docker compose up -d --build
docker compose ps
docker volume ls | grep -E "autotask_aislado_56|proyectoautomatas"
curl -sS http://localhost:8090/api/salud
curl -sS http://localhost:8026/api/v1/messages
```

![Arranque limpio y construcción de imagen en stack aislado](ex-56/01-arranque-aislado-build.png)

![Estado de contenedores, volumen aislado, salud de API y Mailpit](ex-56/02-docker-estado-salud-mailpit.png)

---

## 2. Pruebas automatizadas (`npm test` y `npm run test:e2e`) en `7cc6c4a`

| Suite | Comando ejecutado | Resultado real | Duración |
| --- | --- | --- | --- |
| Unitarias e integración en memoria | `npm test` | **128/128 aprobadas**, 0 fallidas | `547.65 ms` |
| Funcionales E2E (Docker + PostgreSQL + Mailpit + reinicio + concurrencia) | `COMPOSE_PROJECT_NAME=autotask_aislado_56 AUTOTASK_URL=http://localhost:8090 MAILPIT_URL=http://localhost:8026 DATABASE_URL=postgresql://autotask:autotask_dev@localhost:55432/autotask npm run test:e2e` | **9/9 aprobadas**, 0 fallidas | `1689.66 ms` |

Detalle de las **9 pruebas E2E** aprobadas en el stack aislado:
1. `E2E Docker: web disponible y /api/salud conectado a PostgreSQL` (`35.27 ms`)
2. `E2E Docker: flujo completo de comandos, condicionales, tablero, historial y Mailpit` (`52.00 ms`)
3. `E2E Docker: rechaza errores por etapa y hace rollback real en PostgreSQL` (`22.57 ms`)
4. `E2E: compara ejecución de IR sin optimizar y optimizada preservando efectos` (`3.52 ms`)
5. `E2E PostgreSQL: manejo seguro de error parcial post-commit sin reintentos` (`20.84 ms`)
6. `E2E Docker: el estado de tareas e historial persisten tras reiniciar app y postgres sin -v` (`1332.38 ms`)
7. `una transición concurrente no puede reabrir una tarea finalizada` (`67.83 ms`)
8. `E2E PostgreSQL: POST /api/validar no persiste tarea, historial, notificación ni correo` (`17.52 ms`)
9. `E2E PostgreSQL: referencia de usuario inválida no modifica tarea y conserva el diagnóstico` (`12.63 ms`)

![Resumen de npm test 128/128 en commit 7cc6c4a](ex-56/03-npm-test-resumen.png)

![Suite E2E 9/9 aprobada sobre el stack aislado](ex-56/04-e2e-suite-aislada.png)

---

## 3. Evidencia diferenciada de las dos optimizaciones de IR y criterio de seguridad

En `src/ir/optimizador.js` (contrato documentado en `docs/contrato-ir.md` §3), `optimizarIR(programaIR)` produce un nuevo `ProgramaIR` sin mutar el original y aplica **dos optimizaciones locales seguras** sobre condicionales cuyo estado es conocido con certeza en tiempo de compilación:

> **Nota de autoría:** el contrato de IR, el ejecutor y la ampliación de pruebas de seguridad del optimizador corresponden a Edwin (`#12`/`#28`, `#43`/`#46`); la integración inicial del optimizador en `main` quedó en PR `#34` (`6b2fb3b`) de Miguel y la retirada de la eliminación insegura de transiciones en PR `#52` (`51c2922`).

### 3.1 Optimización 1 · `simplificacion_condiciones_constantes`

- **Programa de prueba:**
  ```text
  CREAR TAREA "Opt 1 Constante"
  SI TAREA "Opt 1 Constante" ESTA PENDIENTE ENTONCES CAMBIAR ESTADO TAREA "Opt 1 Constante" A EN_PROGRESO
  ```
- **IR original (5 instrucciones):** `CREAR_TAREA` → `EVALUAR_ESTADO` → `SALTAR_SI_FALSO` → `CAMBIAR_ESTADO` → `ETIQUETA`.
- **IR optimizada (2 instrucciones):** `CREAR_TAREA` → `CAMBIAR_ESTADO (cond=true)`.
- **Equivalencia verificada:** `assert.deepEqual(resultados)` y `assert.deepEqual(estado + historial)` **idénticos**. El ejecutor sigue reportando `{ linea: 2, operacion: "condicional", condicion: true, accion: { ... } }` gracias al metadato `condicional.valor = true`.

![Comparación IR original vs optimizada para simplificacion_condiciones_constantes](ex-56/05-optimizacion-1-constante.png)

### 3.2 Optimización 2 · `eliminacion_codigo_inalcanzable`

- **Programa de prueba:**
  ```text
  CREAR TAREA "Opt 2 Inalcanzable"
  SI TAREA "Opt 2 Inalcanzable" ESTA COMPLETADA ENTONCES NOTIFICAR A "Yareli" MENSAJE "No enviar"
  ```
- **IR original (5 instrucciones):** `CREAR_TAREA` → `EVALUAR_ESTADO` → `SALTAR_SI_FALSO` → `NOTIFICAR` → `ETIQUETA`.
- **IR optimizada (4 instrucciones):** `CREAR_TAREA` → `EVALUAR_ESTADO` → `SALTAR_SI_FALSO` → `ETIQUETA` (se elimina únicamente `NOTIFICAR`, que es inalcanzable).
- **Por qué se conservan evaluación, salto y etiqueta:** en AutoTask una condición falsa sigue generando un resultado observable (`{ linea: 2, operacion: "condicional", condicion: false, accion: null }`). Conservar el esqueleto del salto garantiza que el arreglo `resultados` y los efectos (`0` notificaciones) sean exactamente idénticos a la IR sin optimizar.

![Comparación IR original vs optimizada para eliminacion_codigo_inalcanzable](ex-56/06a-optimizacion-2-inalcanzable.png)

### 3.3 Seguridad · Por qué NO se eliminan transiciones consecutivas de estado

- **Programa de prueba:**
  ```text
  CREAR TAREA "Preservar Historial"
  CAMBIAR ESTADO TAREA "Preservar Historial" A EN_PROGRESO
  CAMBIAR ESTADO TAREA "Preservar Historial" A COMPLETADA
  ```
- **IR original (3 instrucciones) vs. IR optimizada (3 instrucciones):** `optimizacionesAplicadas: []`; la transición intermedia `EN_PROGRESO` **no se elimina**.
- **Justificación:** aunque el estado final de la tarea sea `COMPLETADA`, cada `CAMBIAR_ESTADO` produce dos efectos observables: (1) una entrada propia en el arreglo `resultados` devuelto al usuario y (2) un registro en la tabla `historial_tareas` en PostgreSQL. Eliminar la transición intermedia rompería la equivalencia de resultados y mutilaría la trazabilidad del historial; por eso la regla antigua de *dead store* se descartó del optimizador (`#52`). Asimismo, si una condición depende de un estado no conocido en tiempo de compilación, el optimizador invalida los estados modificados dentro del bloque y no reordena ni suprime notificaciones o correos.

![Verificación de seguridad: transiciones observables conservadas](ex-56/06b-seguridad-no-eliminar-transiciones.png)

---

## 4. Ejecutor, rollback, error parcial (`partial: true`) y persistencia tras reinicio

### 4.1 Transacción atómica, rollback pre-commit y `partial: true` post-commit

El ejecutor (`src/ejecutor/ejecutor.js`) ejecuta todas las operaciones sobre tareas dentro de una única transacción (`ejecutarEnTransaccion`) y encola en memoria las notificaciones y correos hasta confirmar el `COMMIT`:

1. **Error previo al `COMMIT` (rollback total):** cuando una instrucción falla en tiempo de ejecución (por ejemplo, `TRANSICION_INVALIDA` en línea 4 al intentar pasar una tarea `COMPLETADA` a `EN_PROGRESO`), se ejecuta `ROLLBACK` completo y se descarta la cola de despachos. Resultado observado: `ok: false`, sin `partial`, `resultados: []`, `tareasAntes: 3`, `tareasDespues: 3`, `notificacionesEnviadas: 0` (cero cambios parciales y cero correos fantasma).
2. **Error posterior al `COMMIT` (`partial: true`):** una vez confirmada la transacción en PostgreSQL, si falla el despacho SMTP (puerto cerrado en prueba controlada), la tarea ya persistida y las notificaciones previas no pueden revertirse. El ejecutor responde `ok: false`, `partial: true`, `tareaPersistida: true`, con estados de despacho diferenciados: la notificación previa queda `en_cola`, el correo que lanzó error queda `incierto` y el correo siguiente queda `no_procesado`, advirtiendo no reintentar el programa completo para evitar duplicados.

![Demostración de rollback pre-commit y error parcial post-commit](ex-56/07-ejecutor-rollback-y-parcial.png)

### 4.2 Persistencia tras reinicio de contenedores sin eliminar volúmenes

Sobre el stack aislado (`http://localhost:8090`), además de la prueba automatizada E2E #6, se comprobó manualmente el ciclo completo:
1. Se ejecutó `POST /api/ejecutar` creando `"Reinicio EX56"` con `FECHA "2026-11-30"`, asignándola a `"Edwin"`, cambiándola a `EN_PROGRESO` y enviando una notificación (`ok: true`, `resultados: 4`).
2. Se reiniciaron los contenedores con `docker compose restart app postgres` (**sin `-v`**) y se confirmó `GET /api/salud` → `{"ok":true,"almacenamiento":"postgres"}`.
3. `GET /api/tablero` devolvió intacta la tarea `{"id":"task_10","titulo":"Reinicio EX56","estado":"EN_PROGRESO","responsableId":"user_4","fecha":"2026-11-30","responsable":"Edwin"}` junto con sus **4 entradas de historial** (`crear`, `asignar`, `cambiar_estado`, `notificar`).

![Verificación de persistencia de tarea, fecha e historial tras docker compose restart sin -v](ex-56/08-persistencia-reinicio-aislado.png)

---

## 5. Limpieza posterior

Al finalizar la captura de evidencias se desmontó únicamente el stack temporal aislado (`COMPOSE_PROJECT_NAME=autotask_aislado_56 docker compose down -v`), confirmando que el volumen preexistente `proyectoautomatas_postgres_data` y los demás servicios del equipo permanecieron sin cambios.
