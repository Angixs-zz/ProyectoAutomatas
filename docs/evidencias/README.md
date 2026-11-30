# Evidencias de entrega · AutoTask

Las evidencias 01–04 corresponden al commit `3b96a25` de `main`; 05 y 06 son verificaciones anteriores. No se reemplazan por la auditoría de `7cc6c4a`.

| Archivo | Contenido real capturado |
| --- | --- |
| [01-pruebas-unitarias.txt](01-pruebas-unitarias.txt) | Salida completa de `npm test` (**120/120** pruebas aprobadas). |
| [02-pruebas-e2e.txt](02-pruebas-e2e.txt) | Salida completa de `npm run test:e2e` (**5/5** pruebas E2E aprobadas contra Docker Compose). |
| [03-docker-estado.txt](03-docker-estado.txt) | Salida de `docker compose ps` y `GET /api/salud` (`almacenamiento: "postgres"`). |
| [04-pipeline-y-mailpit.json](04-pipeline-y-mailpit.json) | Respuestas reales de `/api/validar` (con optimización), errores `lexica`, `sintactica`, `semantica` y `ejecucion`, y resumen de mensajes recibidos en Mailpit. |
| [05-be-6-smtp.md](05-be-6-smtp.md) | Verificación de Mailpit local, significado de estados parciales y límites del escenario SMTP fallido (#42). |
| [06-integracion-2026-11-24.md](06-integracion-2026-11-24.md) | Comandos y resultados de integración en `9c683cf` tras #46–#52; límites explícitos. |
| [07-ex-56-arranque-optimizaciones-2026-11-29.md](07-ex-56-arranque-optimizaciones-2026-11-29.md) | Arranque limpio en stack aislado (`autotask_aislado_56`), `npm test` (**128/128**), `npm run test:e2e` (**9/9**), dos optimizaciones diferenciadas, rollback/`partial: true`, persistencia tras reinicio y 9 capturas reales sobre `7cc6c4a` (#56). |
| [08-be-57-postgres-api-mailpit-2026-11-29.md](08-be-57-postgres-api-mailpit-2026-11-29.md) | **Verificación realizada por Edwin** del módulo asignado a Diego: PostgreSQL real (`DATE` ISO `2026-11-30`), `/api/salud`, `/api/validar` sin escritura, correo recibido en Mailpit, esquema, `ROLLBACK`/`partial: true`, pruebas BE mixtas (**17/17**) y 7 capturas sobre `f754516` (#57). |
| [09-auditoria-2026-11-29.md](09-auditoria-2026-11-29.md) | Auditoría **independiente** de `7cc6c4a`: 128/128, responsive 1/1, E2E 9/9 en otro stack aislado, hallazgos y límites; no incluye las capturas de Edwin. |

## Capturas de interfaz existentes y pendientes

Edwin aportó **nueve capturas EX-56** y **siete BE-57**; las segundas son verificaciones suyas del módulo de Diego, **no evidencias ejecutadas por Diego**. La comparación EX-56 de ambas IR usa estado en memoria. La suite BE-57 de 17/17 mezcla unitarias/en memoria y E2E PostgreSQL; su captura de correo confirma recepción en Mailpit, no entrega a una cuenta externa. Melody adjuntó capturas **reales anteriores** en [#45, `76de0b3`](https://github.com/Angixs-zz/ProyectoAutomatas/issues/45#issuecomment-7091763705) y [reportó 15 capturas nuevas sobre `7cc6c4a`](https://github.com/Angixs-zz/ProyectoAutomatas/issues/45#issuecomment-7267752424) el 29/11. Ángel [reportó secciones 4–5, 128/128 y capturas 4.0–5.3 en #55](https://github.com/Angixs-zz/ProyectoAutomatas/issues/55); sus anexos no están enlazados en el texto del comentario consultado. El usuario confirmó que el Google Doc contiene sus secciones y 21 imágenes incorporadas; no se verificó directamente su contenido (exportación HTTP 401), ni se atribuyen esas imágenes a esta auditoría. Ver los pendientes en [el guion](../guion-demostracion.md) §3. No se verificó el Kanban ni se realizó la demo presencial.
