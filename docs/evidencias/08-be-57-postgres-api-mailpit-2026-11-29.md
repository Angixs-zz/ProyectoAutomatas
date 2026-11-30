# Evidencia BE-57 · PostgreSQL real, API, correo en Mailpit, esquema y manejo de errores parciales

**Issue:** `#57` (`[Entrega · BE] Evidencias finales de PostgreSQL, API y correo Mailpit`) · **Cierre general:** `#20`  
**Responsable del módulo:** Diego Alonso Sánchez Hernández (`@diegooash`)  
**Fecha de ejecución:** 2026-11-29 (`2026-11-29T22:17:42-06:00`)  
**Commit base verificado de `main`:** `f75451615a5245261da3a8929616633f136d1967` (`f754516`)

> Todas las comprobaciones se ejecutaron contra un stack Docker Compose aislado (`COMPOSE_PROJECT_NAME=autotask_be57`, volumen vacío `autotask_be57_postgres_data`, puertos `APP_PORT=8091`, `POSTGRES_PORT=55433`, `SMTP_PORT=1126`, `MAILPIT_UI_PORT=8027`), con PostgreSQL 16 real y Mailpit real, sin alterar `proyectoautomatas_postgres_data` ni usar direcciones de correo reales.

---

## 1. `/api/salud` en PostgreSQL y `/api/validar` sin persistencia

- **`GET http://localhost:8091/api/salud`:** devolvió HTTP `200` con `{"ok":true,"almacenamiento":"postgres"}`.
- **`POST http://localhost:8091/api/validar`:** se validó un programa con `CREAR TAREA "Validar BE57" FECHA "2026-11-30"`, `ASIGNAR`, `NOTIFICAR` y `ENVIAR CORREO A "validar-be57@ejemplo.com"`.
  - Respuesta de la API: HTTP `200`, `ok: true`, `modo: "validacion"`, `resultados: []`, `diagnosticos: []`.
  - Verificación directa en PostgreSQL y Mailpit tras validar: `tareasInsertadas: 0`, `notificacionesInsertadas: 0`, `entradasHistorial: 0`, `correosEnMailpit: 0`.

![Verificación de /api/salud en postgres y /api/validar sin escritura](be-57/01-salud-y-validar-sin-escritura.png)

---

## 2. Conservación de fecha ISO (`2026-11-30`), responsable y estado en PostgreSQL y `/api/tablero`

Se ejecutó mediante `POST /api/ejecutar`:
```text
CREAR TAREA "Entrega BE57" FECHA "2026-11-30"
ASIGNAR TAREA "Entrega BE57" A "Diego"
CAMBIAR ESTADO TAREA "Entrega BE57" A EN_PROGRESO
```

- **`GET /api/tablero`:** devolvió `{"id":"task_4","titulo":"Entrega BE57","estado":"EN_PROGRESO","responsableId":"user_2","fecha":"2026-11-30","responsable":"Diego"}`, conservando la fecha ISO completa `2026-11-30` (sin desfase de zona horaria), el responsable y el estado actual.
- **Consulta SQL directa en PostgreSQL (`tabla tareas`):** confirmó `fecha_iso: '2026-11-30'` almacenado con tipo real `tipo_sql: 'date'`, `responsable_id: 'user_2'`, `estado: 'EN_PROGRESO'`.

![Verificación de fecha ISO 2026-11-30 en /api/tablero y tabla tareas de PostgreSQL](be-57/02-postgres-fecha-iso-y-tablero.png)

---

## 3. Envío de correo de prueba a Mailpit (`en_cola` vs. entrega observada)

Se ejecutó `ENVIAR CORREO A "diego-be57@ejemplo.com" MENSAJE "Correo de prueba BE-57 verificado en Mailpit (dominio de prueba)"` (dominio ficticio de prueba, **sin usar correo real**):

1. **Respuesta de la API (`POST /api/ejecutar`):** devolvió `estado: "en_cola"`, lo cual indica únicamente que el cliente SMTP entregó la solicitud al servidor configurado, **no** que el destinatario final la haya recibido.
2. **Entrega observada en Mailpit (`GET http://localhost:8027/api/v1/messages` e interfaz web `http://localhost:8027`):** se confirmó la recepción real del mensaje `ID: 7T99SuuQJmNv9PUXY6IA0A`, `From: autotask@localhost`, `To: diego-be57@ejemplo.com`, `Subject: Notificación de prueba · AutoTask` y cuerpo íntegro.

![Respuesta API con estado en_cola y consulta al API de Mailpit](be-57/03-correo-smtp-y-api-mailpit.png)

![Captura real de la interfaz web de Mailpit mostrando el mensaje recibido](be-57/04-mailpit-ui-correo-recibido.png)

---

## 4. Esquema de PostgreSQL, transacciones y `partial: true`

### 4.1 Esquema real (`db/init/001_esquema.sql` + `003_alinear_historial_notificaciones.sql`)

Verificado con `psql` dentro del contenedor PostgreSQL (`autotask_be57-postgres-1`):
- **`usuarios` (4 columnas):** `id` (`user_N`), `nombre`, `correo` (único), `creado_en`. Contiene los 6 integrantes demo.
- **`tareas` (7 columnas):** `id` (`task_N`), `titulo`, `estado` (`PENDIENTE`, `EN_PROGRESO`, `COMPLETADA`, `CANCELADA`), `responsable_id` (FK a `usuarios`), `fecha` (`DATE`), `creada_en`, `actualizada_en`.
- **`historial_tareas` (12 columnas):** bitácora unificada de eventos (`CREADA`, `ASIGNADA`, `ESTADO_CAMBIADO`, `CONSULTADA`, `LISTADA`, `NOTIFICACION`, `CORREO`, `CONDICIONAL`, `ERROR`) con `categoria` (`operacion`/`notificacion`/`correo`), `operacion`, `instruccion`, `resultado`, `detalle`, `valor_anterior` y `valor_nuevo` en `JSONB`.
- **`notificaciones` (5 columnas):** `id`, `usuario_id` (FK a `usuarios`), `mensaje`, `estado` (`en_cola`, `enviado`, `error`, `fallido`, `incierto`, `no_procesado`), `creado_en`.
- **`esquema_migraciones` (2 columnas):** control idempotente de migraciones aplicadas.

![Inspección real del esquema y conteo de tablas en PostgreSQL](be-57/05-esquema-postgres-tablas.png)

### 4.2 Transacción atómica (`ROLLBACK`) y error parcial post-commit (`partial: true`)

Comprobado directamente contra el PostgreSQL real del stack (`localhost:55433`):
1. **Fallo antes del `COMMIT` (`ROLLBACK`):** al ejecutar un programa que crea `"Rollback BE57-2"` y falla en la línea 3 con `TRANSICION_INVALIDA`, la transacción se revierte por completo (`ok: false`, `partial: false`, `resultados: 0`, `filasEnPostgres: 0`).
2. **Fallo SMTP después del `COMMIT` (`partial: true`):** simulando puerto SMTP cerrado (`127.0.0.1:19999`), las escrituras de tareas ya fueron confirmadas en PostgreSQL (`task_9`, `"Parcial BE57-2"`, `fecha: "2026-11-30"`). El motor responde `ok: false, partial: true` y diferencia los estados de despacho: notificación previa `en_cola`, correo que lanzó error `incierto`, y correo posterior `no_procesado`, advirtiendo no reintentar el programa completo para evitar duplicados.

![Verificación de ROLLBACK pre-commit y partial: true post-commit en PostgreSQL real](be-57/06-transaccion-rollback-y-partial-postgres.png)

---

## 5. Pruebas automatizadas del módulo BE sobre `f754516`

Se ejecutaron `tests/repositorio-postgres.test.js`, `tests/servidor.test.js`, `tests/correo-smtp.test.js` y `e2e/persistencia-api.e2e.mjs` contra el stack aislado (`http://localhost:8091`, PostgreSQL `55433`, Mailpit `8027`): **17/17 aprobadas**, `0` fallidas (`164.89 ms`).

![Pruebas de repositorio PostgreSQL, API, SMTP y E2E de persistencia 17/17 aprobadas](be-57/07-pruebas-be-postgres-smtp.png)

---

## 6. Diferencias o defectos encontrados

Ningún defecto funcional encontrado en el alcance de `#57`. Al finalizar las pruebas se desmontó únicamente el stack aislado (`COMPOSE_PROJECT_NAME=autotask_be57 docker compose down -v`), dejando intacto `proyectoautomatas_postgres_data`.
