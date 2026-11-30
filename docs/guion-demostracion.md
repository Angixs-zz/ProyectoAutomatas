# Guion de demostración y evidencias · AutoTask

**Duración objetivo:** 12–15 minutos  
**Verificación de requisitos:** [matriz-requisitos.md](matriz-requisitos.md)  
**Guía de instalación:** [guia-final.md](guia-final.md)

Este guion sirve para ensayar y ejecutar la demostración final. No inventa resultados: cada paso indica qué debe verse y qué evidencia debe capturarse.

---

## 1. Antes de la demo (checklist técnico)

Ejecutar al menos 30 minutos antes:

- [ ] Verificar que el checkout de demostración está en el código congelado `7cc6c4a` (no actualizar ni cambiar de rama en un checkout con trabajo ajeno).
- [ ] `cp .env.example .env` (si no existe `.env`)
- [ ] `docker compose up -d --build`
- [ ] Esperar a la app: `for i in $(seq 1 30); do curl -fsS http://localhost:8080/api/salud && break; sleep 1; done` → `{"ok":true,"almacenamiento":"postgres"}`. Si no responde, consultar `docker compose ps` y `docker compose logs app`; no iniciar la demo sin comprobar la salud.
- [ ] Abrir <http://localhost:8080> y confirmar que se ven consola, tablero y calendario.
- [ ] Abrir <http://localhost:8025> y confirmar que Mailpit responde.
- [ ] Elegir un título **nuevo** para la demo y confirmar que no existe en el tablero; no depender de datos demo preinstalados.
- [ ] Ejecutar `npm test` → **128/128** y `npm run test:responsive` → **1/1** (nueve tamaños) en la auditoría del 29/11.
- [ ] Ejecutar E2E **antes** de la interacción en vivo: `DATABASE_URL=postgresql://autotask:autotask_dev@localhost:5432/autotask npm run test:e2e` → **9/9** en la auditoría (adaptar `POSTGRES_PORT`, `DATABASE_URL`, `AUTOTASK_URL` y `MAILPIT_URL` si cambian los puertos).
- [ ] Tener una pestaña con el repositorio y otra con el tablero de GitHub Projects.
- [ ] Usar un destinatario único para la demo; no vaciar la bandeja existente.
- [ ] Tener preparadas las capturas de respaldo por si falla la red o Docker.

> Si usas puertos alternativos, ajusta `APP_PORT`, `POSTGRES_PORT`, `SMTP_PORT` y `MAILPIT_UI_PORT` en `.env`, y usa la URL correspondiente en la demo.

---

## 2. Secuencia de demostración (12–15 min)

### 2.1 Apertura y arquitectura (1.5 min)

**Responsable sugerido:** Miguel Ángel.

1. Presentar el problema: instrucciones escritas que se analizan y ejecutan.
2. Aclarar que se eligió la **opción 3 AutoTask**, no la aplicación de LEDs.
3. Mostrar el diagrama de arquitectura de [guia-final.md](guia-final.md) §3.
4. Mencionar el flujo: lexer → parser/AST → símbolos → semántica → IR → optimizador → ejecutor → PostgreSQL/SMTP.

**Evidencia:** captura del diagrama y de la pantalla inicial.

### 2.2 Lenguaje, lexer y parser (2.5 min)

**Responsable sugerido:** Yareli.

1. Abrir la consola y mostrar un programa válido. Reemplazar **todas** las apariciones de `Demo cierre 2911` por el mismo título único si ya existe; comprobar el tablero antes de validar:

```text
CREAR TAREA "Demo cierre 2911" FECHA "2026-11-30"
ASIGNAR TAREA "Demo cierre 2911" A "Yareli"
CAMBIAR ESTADO TAREA "Demo cierre 2911" A EN_PROGRESO
CONSULTAR TAREA "Demo cierre 2911"
LISTAR TAREAS
```

2. Presionar **Validar**. Debe verse “El programa es válido. Al validar no se guarda ningún cambio.”
3. Mostrar el tablero y confirmar que **no** aparece el título elegido (validar no escribe).
4. Presionar **Ejecutar** y mostrar los resultados por instrucción.
5. Ir al tablero y confirmar que ahora sí aparece el título elegido en `EN_PROGRESO`. En `CONSULTAR`, la consola puede decir `id user_1` en lugar de «Yareli»; el tablero sí presenta el nombre. No es pérdida de asignación.
6. Mostrar el error léxico:

```text
LISTAR TAREAS @
```

Resultado esperado: `CARACTER_INVALIDO`, etapa `lexica`, línea y columna.

7. Mostrar el error sintáctico:

```text
CREAR TAREA
```

Resultado esperado: `ARGUMENTO_FALTANTE`, etapa `sintactica`.

**Evidencia:** captura de validar sin cambios, ejecución correcta, error léxico y error sintáctico.

### 2.3 Semántica, condicional e IR (2.5 min)

**Responsable sugerido:** Ángel.

1. Mostrar el error semántico:

```text
CONSULTAR TAREA "No existe"
```

Resultado esperado: `TAREA_INEXISTENTE`, etapa `semantica`.

2. Mostrar una operación incompatible con la tarea de la demo ya en `EN_PROGRESO` (si se cambió el título, reemplazarlo aquí y en los siguientes ejemplos):

```text
CAMBIAR ESTADO TAREA "Demo cierre 2911" A EN_PROGRESO
```

Resultado esperado: diagnóstico semántico por intentar pasar de `EN_PROGRESO` al mismo estado; no se ejecuta.

3. Mostrar el condicional:

```text
SI TAREA "Demo cierre 2911" ESTA EN_PROGRESO ENTONCES NOTIFICAR A "Edwin" MENSAJE "Demo en curso"
```

Resultado esperado: condición verdadera y acción ejecutada; la notificación aparece en el historial.

4. Mostrar un condicional falso:

```text
SI TAREA "Demo cierre 2911" ESTA COMPLETADA ENTONCES NOTIFICAR A "Angel" MENSAJE "No debe enviarse"
```

Resultado esperado: `condicion: false`, `accion: null`, sin efectos.

5. Explicar la tabla de símbolos: tareas/usuarios por nombre exacto, ambigüedad y tareas creadas en el programa.
6. Explicar la IR: `EVALUAR_ESTADO`, `SALTAR_SI_FALSO`, acción, `ETIQUETA`; referencias temporales para tareas creadas en el mismo programa.

**Evidencia:** capturas de error semántico, condicional verdadero/falso e historial.

### 2.4 Optimizaciones y ejecutor (2 min)

**Responsable sugerido:** Edwin, con apoyo de Miguel en la integración del optimizador.

1. Explicar las dos optimizaciones:
   - Simplificación del control de una condición conocida verdadera.
   - Eliminación de una acción inalcanzable cuando la condición se conoce falsa, conservando su resultado.
2. Mostrar la prueba que compara IR sin optimizar y optimizada:

```sh
DATABASE_URL=postgresql://autotask:autotask_dev@localhost:5432/autotask npm run test:e2e
```

Señalar el caso **“compara ejecución de IR sin optimizar y optimizada preservando efectos”** (E2E 4); compara ambas técnicas **en memoria**. Mostrar también las [capturas de ambas IR y de la conservación de transiciones de Edwin](evidencias/07-ex-56-arranque-optimizaciones-2026-11-29.md) (PR #58). Los demás casos pertinentes usan PostgreSQL y Mailpit reales.

3. Explicar por qué es seguro: las operaciones observables son barreras; no se eliminan correos ni notificaciones.
4. Explicar la transacción: si falla una operación antes del `COMMIT`, se revierte todo y no se envían correos.
5. Explicar `partial: true`: si falla un despacho después del `COMMIT`, las tareas quedan y el correo puede quedar `incierto` o `no_procesado`; no se debe reintentar el programa completo.

**Evidencia:** captura de la salida E2E 9/9 y del caso 4; explicar por qué no se borran transiciones intermedias observables.

### 2.5 Interfaz: consola, tablero e historial (1.5 min)

**Responsable sugerido:** Melody.

1. Mostrar la consola: ejemplos, atajos, estados de carga/error.
2. Mostrar el tablero con las cuatro columnas: `PENDIENTE`, `EN_PROGRESO`, `COMPLETADA`, `CANCELADA`.
3. Refrescar después de ejecutar y mostrar la nueva tarea y el historial.
4. Filtrar el historial por operación/notificación/correo. La instrucción fuente de algunas operaciones PostgreSQL puede aparecer vacía; el evento y sus valores sí persisten.
5. Mostrar los estados vacío y error si el tiempo lo permite (casillas de simulación de la interfaz).

**Evidencia:** captura del tablero con la tarea nueva y el historial filtrado.

### 2.6 Persistencia, API y correo (1.5 min)

**Responsable sugerido:** Diego.

1. Mostrar `GET /api/salud` con `almacenamiento: "postgres"`.
2. Mostrar `GET /api/tablero` con tareas, responsables e historial.
3. Explicar el modelo: `usuarios`, `tareas`, `historial_tareas`, `notificaciones`.
   Como respaldo técnico, mostrar las [siete capturas BE-57](evidencias/08-be-57-postgres-api-mailpit-2026-11-29.md), **verificadas por Edwin** sobre el módulo asignado a Diego: fecha `DATE`/ISO, validación sin escritura, rollback, `partial:true`, esquema, Mailpit y suite mixta 17/17 (no toda en PostgreSQL).
4. Mostrar que los datos sobreviven a un reinicio **sin borrar el volumen**:

```sh
docker compose stop
docker compose start
for i in $(seq 1 30); do curl -fsS http://localhost:8080/api/salud && break; sleep 1; done
curl http://localhost:8080/api/tablero
```

5. Enviar un correo:

```text
ENVIAR CORREO A "demo-2911@ejemplo.com" MENSAJE "Correo de la demo final"
```

6. Abrir Mailpit y mostrar el mensaje. Sustituir `demo-2911@ejemplo.com` por un destinatario único si ya se usó; aclarar que `en_cola` no confirma entrega y Mailpit muestra el correo recibido.

**Evidencia:** captura de `/api/salud`, `/api/tablero`, Mailpit con el correo y, si se hace, la tarea conservada tras el reinicio.

### 2.7 Cierre y límites (1 min)

**Responsable sugerido:** Miguel Ángel.

1. Resumir lo verificado: lenguaje, lexer, parser/AST, símbolos, semántica, IR, dos técnicas de optimización de condiciones, ejecutor, PostgreSQL, SMTP, Docker; **128/128**, responsive **1/1** y E2E **9/9** en `7cc6c4a`.
2. Declarar límites con honestidad:
   - No hay LEDs/alarmas: es la opción 3 AutoTask.
   - No hay `REPETIR` (opcional en el PDF).
   - No hay condicionales anidados.
    - Un solo servicio `app` sirve frontend y API.
    - Tres observaciones conocidas de Melody: `CONSULTAR` muestra el ID, algunas instrucciones del historial PostgreSQL están vacías y un fallo de red puede mostrar «Failed to fetch». Revisar efectos antes de repetir una ejecución con error de red.
3. Mencionar pendientes de evidencia: tablero Kanban, entregas aún no verificadas, aceptación docente de las adaptaciones y revisiones formales si se exigen. No se requiere alojamiento público según el PDF.
4. Cerrar con el repositorio y la matriz de requisitos.

**Evidencia:** captura de la matriz y del repositorio.

---

## 3. Evidencias que deben capturarse

Guardar las imágenes con nombres claros, por ejemplo en `docs/evidencias/` o en el issue #20. No se incluyen capturas inventadas.

| # | Evidencia | Qué debe verse | Dónde |
| --- | --- | --- | --- |
| 1 | Arranque y salud | `docker compose ps` sano + `/api/salud` con `postgres` | Terminal |
| 2 | Pantalla inicial | Consola, tablero y calendario | Navegador |
| 3 | Validar sin efectos | Mensaje “El programa es válido…” y tarea ausente del tablero | Consola + tablero |
| 4 | Ejecución correcta | Resultados por instrucción y tarea nueva en el tablero | Consola + tablero |
| 5 | Error léxico | `CARACTER_INVALIDO` con línea/columna | Consola |
| 6 | Error sintáctico | `ARGUMENTO_FALTANTE` con línea/columna | Consola |
| 7 | Error semántico | `TAREA_INEXISTENTE` o transición inválida | Consola |
| 8 | Condicional verdadero | Acción ejecutada y notificación en historial | Consola + tablero |
| 9 | Condicional falso | `condicion: false`, `accion: null` | Consola |
| 10 | Optimizaciones | E2E 9/9, caso IR en memoria; [capturas EX-56 de Edwin](evidencias/07-ex-56-arranque-optimizaciones-2026-11-29.md) | Terminal |
| 11 | Historial | Operaciones, notificaciones y correos con filtros | Tablero |
| 12 | Correo | Mensaje visible en Mailpit | Mailpit |
| 13 | Persistencia | Tarea conservada tras `stop`/`start` | Terminal + tablero |
| 14 | Pruebas | `npm test` 128/128, responsive 1/1 y E2E 9/9 | Terminal |
| 15 | Git/Kanban | PRs fusionados, issues y tablero | GitHub |

### Evidencia ya disponible frente a evidencia que aún falta

[Edwin entregó nueve capturas de terminal y su verificación EX-56](evidencias/07-ex-56-arranque-optimizaciones-2026-11-29.md) ([PR #58](https://github.com/Angixs-zz/ProyectoAutomatas/pull/58), #56 cerrado): arranque limpio, 128/128, 9/9, IR original/optimizada en memoria, rollback, `partial` y reinicio PostgreSQL. [También verificó el módulo BE-57 asignado a Diego con siete capturas](evidencias/08-be-57-postgres-api-mailpit-2026-11-29.md) ([PR #60](https://github.com/Angixs-zz/ProyectoAutomatas/pull/60), #57 cerrado): PostgreSQL real, fecha ISO, Mailpit, transacciones y suite mixta 17/17; **no atribuir a Diego esas ejecuciones**. Son distintas de la [auditoría independiente](evidencias/09-auditoria-2026-11-29.md), que además ejecutó responsive 1/1. [Capturas anteriores de Melody en #45](https://github.com/Angixs-zz/ProyectoAutomatas/issues/45#issuecomment-7091763705) (`76de0b3`) se conservan como antecedente. Melody [reportó 15 capturas nuevas de `7cc6c4a` en #45](https://github.com/Angixs-zz/ProyectoAutomatas/issues/45#issuecomment-7267752424) y tres observaciones no bloqueantes. [Ángel reportó secciones 4–5, pruebas y capturas en #55](https://github.com/Angixs-zz/ProyectoAutomatas/issues/55), pero falta localizar los anexos desde el expediente. El usuario confirmó 21 imágenes y las secciones de ambos en Google Docs; no se pudo abrir aquí (HTTP 401), por lo que no se adjudican a esta auditoría. Enlazar evidencias existentes antes de pedir capturas nuevas.

**Falta verificar/documentar:** (1) localización exacta de los anexos de Ángel y acceso al Google Doc; (2) evidencia propia de Yareli (#54) y confirmación de la sección/aporte propio de Diego (el issue #57 ya está cerrado con evidencias **de Edwin**); (3) estado final del Kanban y responsables con acceso a Projects; (4) aprobación formal de PR si se exige y es posible; (5) la demostración **real** y sus capturas/fecha/commit. La auditoría independiente 128/128 + 1/1 + 9/9 es [evidencia técnica](evidencias/09-auditoria-2026-11-29.md), no evidencia de presentación ni trabajo atribuible a Edwin u otros. No pedir una captura de `CONSULTAR` «con nombre corregido»: en el código congelado muestra el ID.

### Comandos listos para ensayo (puertos estándar; adaptar si ocupados)

```sh
docker compose up -d --build
docker compose ps
for i in $(seq 1 30); do curl -fsS http://localhost:8080/api/salud && break; sleep 1; done
npm test
npm run test:responsive
DATABASE_URL=postgresql://autotask:autotask_dev@localhost:5432/autotask npm run test:e2e
curl -fsS http://localhost:8025/api/v1/messages
```

La E2E reinicia servicios y crea tareas; no correrla durante una interacción de la demo. Para el flujo interactivo abrir `http://localhost:8080`, sustituir **en todas las líneas y condicionales** `Demo cierre 2911` por un título único y seguir §2.2–2.6. No borrar el volumen ni la bandeja de Mailpit. Si `5432` está ocupado, definir `POSTGRES_PORT=55432` también al ejecutar E2E y usar esa dirección en `DATABASE_URL`; si cambian las URLs de app/Mailpit, exportar `AUTOTASK_URL` y `MAILPIT_URL`.

---

## 4. Distribución de presentadores

Distribución basada en las contribuciones verificables del repositorio (commits y PR). No se atribuye trabajo que no esté en el historial.

| Integrante | Contribuciones principales | Parte de la demo | Tiempo |
| --- | --- | --- | --- |
| **Miguel Ángel** (`Angixs-zz`) | Arquitectura y contratos (#1/#21), integración del pipeline y API (#34), PostgreSQL (#35), corrección de `partial` (#30), E2E (#36), contrato API (#37), cierre de arquitectura (#38) | Apertura, arquitectura, cierre, coordinación | 2.5 min |
| **Yareli** (`yareliyazmin16`) | Gramática (#2/#22), lexer (#3/#23), parser/AST (#4/#33) | Lenguaje, lexer, parser y errores | 2.5 min |
| **Melody** (`Melody-Mendoza`) | Consola (#7/#25), tablero e historial (#8/#31), integración frontend (#16), correcciones UI (#50) y capturas #45 | Interfaz, tablero e historial | 1.5 min |
| **Diego** (`diegooash`) | Esquema y repositorio PostgreSQL (#5/#32), API (#6), notificaciones/SMTP (#14), integración API-motor (#15), pruebas API (#48) y evidencia SMTP (#49). Las capturas BE-57 (#60) son verificaciones de **Edwin** sobre su módulo, no de Diego. | Persistencia, API y correo; confirmar su sección propia | 1.5 min |
| **Ángel** (`Angel-2329`) | Tabla de símbolos (#9/#26), validación semántica (#10/#27), IR (#11/#29) | Semántica, condicional e IR | 2.5 min |
| **Edwin** (`noeEdwin`) | Ejecutor (#12/#28), Docker (#17/#24), E2E (#18/#36), contrato IR (#13), pruebas de optimizador/reinicio (#46/#47), nueve capturas EX-56 ([PR #58](https://github.com/Angixs-zz/ProyectoAutomatas/pull/58); #56 cerrado) y siete capturas BE-57 verificadas por él ([PR #60](https://github.com/Angixs-zz/ProyectoAutomatas/pull/60); #57 cerrado). La integración inicial del optimizador quedó en el PR #34 de Miguel. | Ejecutor, pruebas de optimización, Docker y `partial` | 2 min |

> **Nota de honestidad:** el issue #13 (optimizaciones) estaba asignado a Edwin, pero el commit de integración del optimizador en `main` es de Miguel (`6b2fb3b`, PR #34). En la demo, Edwin presenta el contrato y la justificación; Miguel explica la integración. No se debe afirmar que una sola persona escribió todo el optimizador.

---

## 5. Preguntas probables y respuestas

| Pregunta | Respuesta breve |
| --- | --- |
| ¿Por qué no hay LEDs? | Se eligió la opción 3 AutoTask del PDF; el panel es un tablero de tareas. |
| ¿Dónde está `REPETIR`? | El PDF la marca como no obligatoria; no se implementó y se declara como límite. |
| ¿Validar modifica la base? | No. Validar ejecuta hasta el optimizador y no llama al ejecutor; hay prueba y ejemplo `curl`. |
| ¿Qué pasa si falla el correo? | Las tareas ya confirmadas se conservan; la respuesta trae `partial: true` y estados `incierto`/`no_procesado`. |
| ¿Cómo evitan correos fantasma? | Los correos se despachan después del `COMMIT`; si falla la transacción, no se envían. |
| ¿Las optimizaciones cambian el resultado? | No; respetan barreras observables y hay una prueba que compara IR sin optimizar vs. optimizada. |
| ¿Por qué un solo servicio `app`? | Sirve frontend y API; PostgreSQL y Mailpit siguen separados. Es una decisión de despliegue documentada. |
| ¿Dónde está el Kanban? | En GitHub Projects; falta la captura/actualización final por permisos del token. |

---

## 6. Plan de contingencia

1. **Docker no arranca:** usar `npm start` con memoria para mostrar la interfaz y los errores; aclarar que persistencia y Mailpit no se están demostrando en vivo. Mostrar las capturas de respaldo.
2. **Mailpit no recibe:** revisar `SMTP_HOST`, `docker compose logs mailpit` y usar la captura previa. No afirmar que el correo se envió si no se ve.
3. **Puertos ocupados:** cambiar `.env` a `8090/55432/1125/8026`, usar esas URLs y ajustar `POSTGRES_PORT`/`DATABASE_URL` de E2E.
4. **Falla la red:** tener el repositorio clonado y las capturas en local.
5. **Poco tiempo:** priorizar flujo válido, tres errores, condicional, tablero, Mailpit y cierre con límites.

---

## 7. Cierre de la demo

Al terminar:

- [ ] Confirmar que las 15 evidencias están capturadas o marcadas como no disponibles.
- [ ] Adjuntar las capturas al issue #20 o a la entrega.
- [ ] Actualizar el tablero Kanban si se cuenta con permisos.
- [ ] No cerrar #19/#20 hasta que las evidencias y el tablero estén completos.
- [ ] Registrar la fecha y el commit exacto de la demo.
