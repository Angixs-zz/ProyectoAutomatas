# Matriz de requisitos y evidencias · AutoTask

**Entrega:** Proyecto integrador · Lenguajes y Autómatas II  
**Auditoría actual:** 2026-11-29 · código funcional congelado `7cc6c4ad4b70c6b42f5a6e90e5194b135231f7b3` (`revision/cierre-tecnico` = `origin/main` al comprobarlo antes de PR #58). [Auditoría independiente](evidencias/09-auditoria-2026-11-29.md); [EX-56 de Edwin](evidencias/07-ex-56-arranque-optimizaciones-2026-11-29.md) integrado por [PR #58](https://github.com/Angixs-zz/ProyectoAutomatas/pull/58) y [BE-57 verificado por Edwin](evidencias/08-be-57-postgres-api-mailpit-2026-11-29.md) integrado por [PR #60](https://github.com/Angixs-zz/ProyectoAutomatas/pull/60) sobre `f754516`; ambos sin cambiar código funcional. Verificación anterior de `9c683cf` (123/123, 8/8) conservada en [06](evidencias/06-integracion-2026-11-24.md).
**Alcance:** AutoTask, opción 3 del PDF: automatización de tareas y procesos mediante instrucciones escritas.

> Esta matriz contrasta el PDF del proyecto con el código y las pruebas del repositorio. Un requisito solo se marca **Cumplido** cuando existe código, prueba o documento verificable. Las adaptaciones propias de la opción 3 se marcan como **Cumplido (adaptado)** y se explican; no se presentan como cumplimiento literal de los ejemplos de dispositivos del PDF.

## 1. Resumen de verificación

| Comprobación | Resultado | Evidencia |
| --- | --- | --- |
| Pruebas unitarias y de integración en memoria | **128/128** | `npm test` en `7cc6c4a` |
| Prueba responsive | **1/1** | `npm run test:responsive`: nueve resoluciones |
| Pruebas E2E contra Docker Compose | **9/9** | Dos proyectos y volúmenes aislados: [auditoría](evidencias/09-auditoria-2026-11-29.md) y [EX-56 de Edwin](evidencias/07-ex-56-arranque-optimizaciones-2026-11-29.md). La comparación IR corre en memoria; las pruebas de persistencia y rollback usan PostgreSQL. |
| Arranque limpio con Docker Compose | **Verificado** | Volumen nuevo: 3 migraciones, 6 usuarios y 3 tareas demo. Primer `curl` prematuro recibió reset; salud respondió después de estar disponible. |
| Persistencia tras reinicio de contenedores | **Verificada** | E2E 6: tarea, fecha e historial conservados sin borrar el volumen. |
| Correo visible en Mailpit | **Verificado** | E2E 2 y consulta a `/api/v1/messages` del Mailpit aislado: 1 mensaje de prueba. |
| Documentación técnica | Completa para los módulos implementados | `docs/` y este índice |

## 2. Requisitos mínimos del PDF (§15)

| Requisito del PDF | Estado | Implementación / evidencia | Observación |
| --- | --- | --- | --- |
| Aplicación web | **Cumplido** | `index.html`, `consola.js`, `tablero.js`, `src/api/servidor.js`; E2E 1 | Interfaz servida por el mismo servicio `app`. |
| Consola de instrucciones | **Cumplido** | `index.html`, `consola.js`; `tests/consola-ejemplos.test.js` | Validar y ejecutar contra la API real. |
| Panel visual de dispositivos | **Cumplido (adaptado)** | Tablero de tareas por estado e historial: `tablero.js`; `tests/tablero-ejemplos.test.js`, E2E 2 | En la opción 3 el panel visual es el tablero de tareas, no LEDs físicos. |
| Mínimo 3 dispositivos simulados | **Adaptado; aceptación pendiente** | Datos demo con **3 tareas y 6 usuarios** (`db/init/002_datos_demo.sql`); tablero con 4 columnas | La opción 3 sustituye dispositivos por tareas y usuarios. No se alega cumplimiento literal de “3 LEDs”. |
| Comandos `ENCENDER` y `APAGAR` | **No aplica literalmente** | Equivalentes AutoTask: `CREAR TAREA`, `CAMBIAR ESTADO ... A EN_PROGRESO/COMPLETADA` | El PDF permite elegir la opción 3; su catálogo propio usa tareas. Ver §4. |
| Comandos `ACTIVAR` y `DESACTIVAR` | **No aplica literalmente** | Equivalentes: transiciones de estado mediante `CAMBIAR ESTADO ... A EN_PROGRESO/CANCELADA` | No existen alarmas ni un comando literal `CANCELAR` en AutoTask. |
| Comando `CONSULTAR` | **Cumplido (adaptado)** | `CONSULTAR TAREA "t"`; `tests/parser.test.js`, `tests/ejecutor.test.js` | Devuelve estado e ID de responsable; la consola muestra `id user_1` en vez del nombre (límite conocido). |
| Comando `LISTAR` | **Cumplido (adaptado)** | `LISTAR TAREAS`; `tests/generador-ir.test.js`, E2E 2 | Lista tareas, no dispositivos. |
| Comando `NOTIFICAR` | **Cumplido** | `NOTIFICAR A "usuario" MENSAJE "texto"`; `tests/ejecutor.test.js`, E2E 2 | Notificación interna persistida. |
| Análisis léxico | **Cumplido** | `src/lenguaje.js`; `tests/lexer.test.js` | Errores con línea/columna y recuperación por línea. |
| Análisis sintáctico | **Cumplido** | `src/lenguaje/parser.js`; `tests/parser.test.js` | Gramática EBNF en `docs/gram_tica_formal_autotask.md`. |
| AST | **Cumplido** | `src/lenguaje/parser.js`; `docs/ast-y-parser.md` | Nodos con ubicación y contrato documentado. |
| Tabla de símbolos | **Cumplido** | `src/semantica/tabla-simbolos.js`; `tests/tabla-simbolos.test.js` | Resuelve tareas/usuarios y detecta ambigüedad. |
| Validación semántica | **Cumplido** | `src/semantica/validador.js`; `tests/validador.test.js` | Referencias, fechas, estados y transiciones. |
| Generación de IR | **Cumplido** | `src/ir/generador-ir.js`; `tests/generador-ir.test.js`; `docs/contrato-ir.md` | IR de solo datos, serializable. |
| Dos optimizaciones | **Cumplido con alcance limitado** | `src/ir/optimizador.js`; `tests/optimizador.test.js`; E2E 4; [capturas de ambas en EX-56](evidencias/07-ex-56-arranque-optimizaciones-2026-11-29.md) | (1) simplificación de `SI` conocido verdadero; (2) eliminación de la acción de un `SI` conocido falso. Equivalencia de resultados y estado/historial **en memoria**; no se elimina una transición de estado observable. |
| Motor de ejecución | **Cumplido** | `src/ejecutor/ejecutor.js`; `tests/ejecutor.test.js` | Transacción, revalidación y despachos posteriores al `COMMIT`. |
| Persistencia | **Cumplido** | `db/init/001_esquema.sql`, `src/persistencia/repositorio-postgres.js`; `tests/repositorio-postgres.test.js`; `docs/persistencia.md` | PostgreSQL 16; respaldo en memoria solo para pruebas. |
| Pruebas automatizadas | **Cumplido** | `npm test` (128), responsive (1, nueve tamaños), E2E (9) | Ver §1; la equivalencia IR de E2E 4 corre en memoria. |
| Git y Kanban | **Parcial** | Ramas, PR #21–#38, issues #1–#20 y tablero de GitHub Projects | El tablero existe, pero el token disponible no permite leerlo/actualizarlo; falta evidencia visual del estado final. Ver §7. |
| Docker Compose | **Cumplido** | `Dockerfile`, `docker-compose.yml`, `.env.example`; E2E 1–5 | `docker compose up --build`. |
| Envío de correo por SMTP de pruebas | **Cumplido** | `src/ejecutor/correo-smtp.js`; Mailpit; `tests/correo-smtp.test.js`, E2E 2 | Sin cuentas reales. |
| Condicional `SI … ENTONCES` | **Cumplido** | Parser, validador, IR y ejecutor; `tests/ejecutor.test.js`, E2E 2 | Sin anidamiento, documentado como límite. |
| Repetición `REPETIR` | **No aplica** | PDF §15 la marca como **No** obligatoria | No implementada; se declara como limitación, no como pendiente obligatorio. |

## 3. Aplicación de Lenguajes y Autómatas I y II (§8–§9)

| Tema del PDF | Estado | Evidencia |
| --- | --- | --- |
| Léxico: comandos, cadenas, fechas, estados, ubicaciones | **Cumplido** | `src/lenguaje.js`; `tests/lexer.test.js`; `docs/gram_tica_formal_autotask.md` §1–§3 |
| Error léxico `@` no reconocido | **Cumplido (adaptado)** | `LISTAR TAREAS @` → `CARACTER_INVALIDO`; `tests/lexer.test.js`, `tests/servidor.test.js` |
| Sintaxis: producciones y errores de orden/argumento | **Cumplido** | `src/lenguaje/parser.js`; `tests/parser.test.js`; `docs/ast-y-parser.md` §3 |
| AST de condicional y comandos | **Cumplido** | `tests/parser.test.js`; `docs/ast-y-parser.md` §2 |
| Tabla de símbolos con tipo, estado y operaciones | **Cumplido (adaptado)** | Tareas/usuarios en lugar de LEDs/alarmas; `src/semantica/tabla-simbolos.js`; `docs/tabla-simbolos.md` |
| Acciones semánticas y construcción de la instrucción | **Cumplido** | AST con referencias resueltas en `src/semantica/validador.js`; `docs/validacion-semantica.md` |
| IR mínima (`GET_STATE`, `SET_STATE`, `COMPARE`, `JUMP_IF_FALSE`, `NOTIFY`, `SEND_EMAIL`, `HALT`) | **Cumplido (adaptado)** | Catálogo equivalente: `CREAR_TAREA`, `ASIGNAR_TAREA`, `CAMBIAR_ESTADO`, `CONSULTAR_TAREA`, `LISTAR_TAREAS`, `NOTIFICAR`, `ENVIAR_CORREO`, `EVALUAR_ESTADO`, `SALTAR_SI_FALSO`, `ETIQUETA`; `docs/contrato-ir.md` §2.2 |
| Optimización 1: instrucciones redundantes | **Adaptado** | Simplificación del control de un `SI` conocido verdadero; no borra efectos observables. |
| Optimización 2: asignaciones sobrescritas / condiciones constantes | **Adaptado** | Elimina la acción inalcanzable bajo un `SI` conocido falso; conserva la traza del condicional. El ejemplo literal de «dead stores» **no** se aplica: las transiciones generan historial y resultados observables. |
| Justificación de conservación de comportamiento | **Cumplido en los casos probados** | `src/ir/optimizador.js` preserva resultados del `SI` falso y transiciones de estado; prueba de equivalencia de resultados/estado y E2E 4. |
| No eliminar/reordenar efectos externos | **Cumplido en casos probados** | Optimizaciones limitadas a `SI`; pruebas con notificación/correo intermedios y E2E 4. |
| Máquina virtual / ejecutor | **Cumplido (adaptado)** | `src/ejecutor/ejecutor.js` interpreta IR; no hay procesador físico. |
| Actualizar estado y notificar a la interfaz | **Cumplido** | Repositorio + evento `autotask:programa-ejecutado` + recarga del tablero |

## 4. Catálogo de la opción 3 (AutoTask)

| Instrucción del PDF (opción 3) | Estado | Implementación |
| --- | --- | --- |
| `CREAR TAREA "..."` | **Cumplido** | Crear tarea con fecha opcional. |
| `ASIGNAR TAREA "..." A usuario` | **Cumplido** | Asignación por título exacto y nombre de usuario. |
| `CAMBIAR ESTADO TAREA "..." A ...` | **Cumplido** | `PENDIENTE`, `EN_PROGRESO`, `COMPLETADA`, `CANCELADA` con transiciones validadas. |
| `NOTIFICAR usuario MENSAJE "..."` | **Cumplido** | Notificación interna persistida; sintaxis final `NOTIFICAR A "usuario" MENSAJE "..."`. |
| `SI TAREA "..." ESTA ... ENTONCES ...` | **Cumplido** | Condicional simple; sin anidamiento. |
| `CONSULTAR TAREA` / `LISTAR TAREAS` | **Cumplido** | Consulta individual y listado. |
| `ENVIAR CORREO A "..." MENSAJE "..."` | **Cumplido** | SMTP de pruebas (Mailpit). |

### Adaptaciones que no deben presentarse como cumplimiento literal

1. **Dispositivos, LEDs y alarmas:** AutoTask es la opción 3. El panel visual es un tablero de tareas y los comandos son operaciones sobre tareas/usuarios. No existen `ENCENDER led1`, `APAGAR led2`, `ACTIVAR alarma1` ni `DESACTIVAR alarma1`.
2. **Tres dispositivos simulados:** se sustituyen por seis usuarios y tres tareas demo. Esto **no cumple literalmente** el mínimo de tres dispositivos; la aceptación de la adaptación de la opción 3 por la profesora sigue sin demostrarse.
3. **`REPETIR`:** el PDF la marca como no obligatoria; no se implementó.
4. **Frontend/backend separados:** el PDF recomienda servicios separados; la entrega usa un solo servicio `app` que sirve frontend y API, más PostgreSQL y Mailpit. Es una decisión justificada, no una omisión.

## 5. Pruebas funcionales obligatorias (§16)

Las entradas del PDF usan LEDs y alarmas. Se muestran sus equivalentes AutoTask y la evidencia real.

| Caso del PDF | Equivalente AutoTask | Resultado esperado | Evidencia | Estado |
| --- | --- | --- | --- | --- |
| `ENCENDER led1` | `CREAR TAREA "..."` + `CAMBIAR ESTADO ... A EN_PROGRESO` | Tarea creada/actualizada | `tests/ejecutor.test.js`, E2E 2 | **Cumplido (adaptado)** |
| `APAGAR led1` | `CAMBIAR ESTADO ... A COMPLETADA` | Estado final | `tests/ejecutor.test.js`, `tests/validador.test.js` | **Cumplido (adaptado)** |
| `ACTIVAR alarma1` | `CAMBIAR ESTADO ... A EN_PROGRESO` | Transición válida | `tests/validador.test.js` | **Cumplido (adaptado)** |
| `DESACTIVAR alarma1` | `CAMBIAR ESTADO ... A CANCELADA` | Transición válida | `tests/validador.test.js` | **Cumplido (adaptado)** |
| `CONSULTAR led1` | `CONSULTAR TAREA "..."` | Estado actual | `tests/ejecutor.test.js`, E2E 2 | **Cumplido (adaptado)** |
| `LISTAR DISPOSITIVOS` | `LISTAR TAREAS` | Lista de tareas | `tests/generador-ir.test.js`, E2E 2 | **Cumplido (adaptado)** |
| `ENCENDER dispositivo99` | `CONSULTAR TAREA "No existe"` | Error semántico | `tests/validador.test.js`, `tests/servidor.test.js` | **Cumplido (adaptado)** |
| `ENCENDER alarma1` | `ASIGNAR TAREA` a una tarea `COMPLETADA` o transición inválida | Error de operación incompatible | `tests/validador.test.js`, `tests/ejecutor.test.js` | **Cumplido (adaptado)** |
| `ENCENDER` | `CREAR TAREA` | Error sintáctico `ARGUMENTO_FALTANTE` | `tests/parser.test.js`, `tests/servidor.test.js` | **Cumplido (adaptado)** |
| `ENCENDER led1@` | `LISTAR TAREAS @` | Error léxico `CARACTER_INVALIDO` | `tests/lexer.test.js`, `tests/servidor.test.js` | **Cumplido (adaptado)** |
| `NOTIFICAR "Prueba"` | `NOTIFICAR A "Angel" MENSAJE "Prueba"` | Notificación registrada | `tests/ejecutor.test.js`, E2E 2 | **Cumplido (adaptado)** |
| `ENVIAR CORREO A ...` | `ENVIAR CORREO A "..." MENSAJE "..."` | Correo visible en Mailpit | `tests/correo-smtp.test.js`, E2E 2, `docs/contrato-api.md` §9.10 | **Cumplido** |
| `SI led1 == ENCENDIDO ENTONCES APAGAR led1` | `SI TAREA "..." ESTA COMPLETADA ENTONCES NOTIFICAR ...` | Ejecución condicional | `tests/ejecutor.test.js`, E2E 2 | **Cumplido (adaptado)** |
| Optimizaciones conservan resultados | IR sin optimizar vs. optimizada | Mismos efectos | `tests/optimizador.test.js`, E2E 4 | **Cumplido** |

## 6. Entregables finales (§17)

| Entregable | Estado | Ubicación |
| --- | --- | --- |
| Aplicación funcional | **Cumplido** | `index.html`, `consola.js`, `tablero.js`, API y Docker |
| Repositorio Git e historial de contribuciones | **Cumplido** | PR #21–#38; ramas y commits de los seis integrantes |
| Descripción del sistema y arquitectura | **Cumplido** | `arquitectura-semana-1.md`, `docs/guia-final.md` |
| Gramática formal y tokens | **Cumplido** | `docs/gram_tica_formal_autotask.md` |
| Diseño del AST | **Cumplido** | `docs/ast-y-parser.md` |
| Tabla de símbolos | **Cumplido** | `docs/tabla-simbolos.md` |
| Validaciones semánticas | **Cumplido** | `docs/validacion-semantica.md` |
| Representación intermedia | **Cumplido** | `docs/representacion-intermedia.md`, `docs/contrato-ir.md` |
| Optimizaciones | **Cumplido** | `src/ir/optimizador.js`, `tests/optimizador.test.js`, `docs/contrato-ir.md` §3 |
| Funcionamiento del ejecutor | **Cumplido** | `docs/contrato-ir.md` §4, `docs/contrato-api.md` §7 |
| Modelo de base de datos | **Cumplido** | `docs/persistencia.md`, `db/init/001_esquema.sql` |
| Instrucciones de instalación | **Cumplido** | `README.md`, `docs/guia-final.md` |
| Tablero Kanban | **Parcial** | GitHub Projects; falta evidencia visual final y el token no permite leerlo. Ver §7. |
| Configuración Docker | **Cumplido** | `Dockerfile`, `docker-compose.yml`, `.env.example` |
| Evidencia de pruebas | **Cumplido** | [EX-56 de Edwin](evidencias/07-ex-56-arranque-optimizaciones-2026-11-29.md), [BE-57 verificado por Edwin](evidencias/08-be-57-postgres-api-mailpit-2026-11-29.md) y [auditoría independiente](evidencias/09-auditoria-2026-11-29.md); verificaciones históricas en 01–06 |
| Demostración final | **Parcial** | Guion en `docs/guion-demostracion.md`; falta ejecutarla y capturar evidencias. |

## 7. Pendientes reales y evidencias manuales

Estos puntos no se marcan como cumplidos porque requieren una acción humana o un permiso que el repositorio no puede demostrar por sí solo:

1. **Tablero Kanban (#19):** el token de `gh` disponible tiene alcances `gist`, `read:org`, `repo` y `workflow`; no incluye `read:project`/`project`. Por eso no se pudo leer ni actualizar `https://github.com/users/Angixs-zz/projects/4/views/1`. Se necesita autorizar un token con alcance de Projects y mover las tarjetas a “Hecho”, o adjuntar capturas del tablero.
2. **Revisiones de código:** `gh pr review --approve` devolvió HTTP 401 (`Requires authentication`); mediante la API REST sí se registraron revisiones auténticas tipo **COMMENTED** para [#46](https://github.com/Angixs-zz/ProyectoAutomatas/pull/46#pullrequestreview-6050684552), [#47](https://github.com/Angixs-zz/ProyectoAutomatas/pull/47#pullrequestreview-6050686803), [#48](https://github.com/Angixs-zz/ProyectoAutomatas/pull/48#pullrequestreview-6050687082), [#49](https://github.com/Angixs-zz/ProyectoAutomatas/pull/49#pullrequestreview-6050687324) y [#50](https://github.com/Angixs-zz/ProyectoAutomatas/pull/50#pullrequestreview-6050687559). **No son aprobaciones**; #51 y el PR propio de cierre no pueden revisarse como autor. Para aprobaciones formales se necesita revisión de otra cuenta.
3. **Demostración final (#20):** el guion actualizado no presupone tareas demo, pero falta ejecutarlo ante la profesora y documentar el resultado. Ver [guion-demostracion.md](guion-demostracion.md) §3.
4. **Evidencias del equipo:** Edwin [entregó EX-56 con nueve capturas en PR #58](evidencias/07-ex-56-arranque-optimizaciones-2026-11-29.md) y [verificó BE-57 con siete capturas en PR #60](evidencias/08-be-57-postgres-api-mailpit-2026-11-29.md); #56 y #57 están cerrados. La verificación BE-57 corresponde al módulo asignado a Diego, **no demuestra que Diego la ejecutó**; faltan confirmación de su sección y contribución final propia. [Melody reportó 15 capturas en #45 sobre `7cc6c4a`](https://github.com/Angixs-zz/ProyectoAutomatas/issues/45#issuecomment-7267752424); las [capturas anteriores](https://github.com/Angixs-zz/ProyectoAutomatas/issues/45#issuecomment-7091763705) son de `76de0b3`. [Ángel reportó secciones 4–5, 128/128 y capturas en #55](https://github.com/Angixs-zz/ProyectoAutomatas/issues/55); localizar sus anexos para el expediente. Según confirmación del usuario, el Google Doc contiene esas secciones y 21 imágenes; esta auditoría no pudo abrirlo (HTTP 401), por lo que no certifica su contenido. Falta entrega verificable de Yareli (#54).
5. **Tres límites aceptados para el código congelado:** `CONSULTAR` presenta `id user_1` aunque el tablero conoce el nombre; el historial PostgreSQL de crear/asignar/cambiar estado conserva detalle y valores pero no siempre la instrucción fuente ni el nombre de asignado; un error de red muestra `Failed to fetch` dentro de un mensaje en español. Ver [auditoría independiente](evidencias/09-auditoria-2026-11-29.md). No se modificará el código funcional.
6. **Asignaciones del tablero:** no se modificaron responsables ni se cerraron #19/#20 porque sus criterios dependen de los puntos anteriores.

## 8. Conclusión

El producto implementa el lenguaje formal, el pipeline completo, dos técnicas seguras sobre condicionales en los casos probados, ejecución transaccional, persistencia PostgreSQL, SMTP de pruebas, Docker Compose y pruebas automatizadas actuales (128/128, 1/1 y 9/9). **Cumplidos:** componentes y pruebas enumerados en §2–§6; EX-56 y BE-57 verificados por Edwin, #56 y #57 cerrados. **Adaptados:** dispositivos y comandos de LEDs/alarmas sustituidos por tareas y usuarios, IR y panel de la opción 3; frontend y API comparten `app`. **Pendientes de aceptación docente:** sustitución de los tres dispositivos y de sus comandos literales por los equivalentes AutoTask. El PDF no exige alojamiento público; sí ejecución con Compose y demostración. `REPETIR` no es obligatorio. Siguen pendientes la evidencia final de Kanban, entrega de Yareli (#54), confirmación de la sección y aporte propio de Diego, revisiones formales si se requieren y la demostración presencial; los tres límites de §7 son conocidos y no bloqueantes para la demo.
