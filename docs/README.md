# Documentación de AutoTask

Índice de la documentación técnica y de entrega. Si es tu primera vez en el proyecto, empieza por la guía final y después consulta el módulo que necesites.

## Entrega y evaluación

| Documento | Para qué sirve |
| --- | --- |
| [Guía final](guia-final.md) | Descripción, instalación, arquitectura, base de datos, pruebas, límites y solución de problemas. |
| [Matriz de requisitos](matriz-requisitos.md) | Contraste del PDF con el código: cumplido, adaptado, parcial o no aplica, con evidencias. |
| [Guion de demostración](guion-demostracion.md) | Secuencia de demo, capturas necesarias, presentadores y plan de contingencia. |
| [Evidencia EX-56 de Edwin](evidencias/07-ex-56-arranque-optimizaciones-2026-11-29.md) | Nueve capturas, arranque aislado, pruebas y ejecutor sobre `7cc6c4a` (PR #58). |
| [Evidencia BE-57 verificada por Edwin](evidencias/08-be-57-postgres-api-mailpit-2026-11-29.md) | Siete capturas, PostgreSQL/API/Mailpit y pruebas mixtas del módulo de Diego sobre `f754516` (PR #60); no es evidencia ejecutada por Diego. |
| [Auditoría independiente del 29/11/2026](evidencias/09-auditoria-2026-11-29.md) | Pruebas actuales en otro stack aislado, resultados y límites sobre `7cc6c4a`. |
| [Manual de usuario](manual-usuario/index.html) · [PDF](manual-usuario/AutoTask-manual.pdf) | Uso ilustrado de consola, calendario, tablero y Mailpit; ambos usan los puertos estándar. |
| [Contrato de API](contrato-api.md) | Endpoints, códigos HTTP, diagnósticos, `partial: true` y ejemplos `curl`. |

## Lenguaje y compilador

| Documento | Contenido |
| --- | --- |
| [Gramática formal](gram_tica_formal_autotask.md) | Reglas léxicas, EBNF, catálogo de tokens y errores. |
| [AST y parser](ast-y-parser.md) | Contrato del parser, nodos del AST y diagnósticos sintácticos. |
| [Tabla de símbolos](tabla-simbolos.md) | Resolución de tareas/usuarios, ambigüedad y contrato del repositorio. |
| [Validación semántica](validacion-semantica.md) | Referencias, estados, transiciones y códigos de error. |
| [Representación intermedia](representacion-intermedia.md) | Traducción por comando y ejemplos de IR. |
| [Contrato de IR y ejecución](contrato-ir.md) | Catálogo IR, optimizaciones, ejecutor y `partial`. |

## Infraestructura y datos

| Documento | Contenido |
| --- | --- |
| [Persistencia](persistencia.md) | Modelo PostgreSQL, historial, notificaciones y contratos del repositorio. |
| [Arquitectura inicial y contraste final](../arquitectura-semana-1.md) | Decisiones de la Semana 1 y sección 8 con la implementación verificada. |
| [README raíz](../README.md) | Arranque rápido con Docker y pruebas. |

## Orden sugerido de lectura

1. [Guía final](guia-final.md) §1–§3 para entender el producto y levantarlo.
2. [Gramática formal](gram_tica_formal_autotask.md) y [AST y parser](ast-y-parser.md) para el lenguaje.
3. [Tabla de símbolos](tabla-simbolos.md) y [Validación semántica](validacion-semantica.md) para el análisis.
4. [Representación intermedia](representacion-intermedia.md) y [Contrato de IR](contrato-ir.md) para la ejecución.
5. [Persistencia](persistencia.md) y [Contrato de API](contrato-api.md) para la integración.
6. [Matriz de requisitos](matriz-requisitos.md) y [Guion de demostración](guion-demostracion.md) para la entrega.

## Convenciones

- Los documentos conservan el texto original de cada responsable cuando existe; las correcciones y contrastes finales se agregan en secciones separadas.
- Los estados de requisitos usan: **Cumplido**, **Cumplido (adaptado)**, **Parcial**, **Pendiente** y **No aplica**.
- Las evidencias 01–04 son históricas (120/120 y 5/5); la verificación de `9c683cf` (123/123 y 8/8) está en 06. Edwin verificó `7cc6c4a` con 128/128 y E2E 9/9 en [07](evidencias/07-ex-56-arranque-optimizaciones-2026-11-29.md) y el módulo BE sobre `f754516` con 17/17 pruebas mixtas en [08](evidencias/08-be-57-postgres-api-mailpit-2026-11-29.md); una auditoría **independiente** de `7cc6c4a` (128/128, responsive 1/1 y E2E 9/9) está en [09](evidencias/09-auditoria-2026-11-29.md). No intercambiar resultados ni atribuciones.
- No se documentan como terminados los puntos que dependen de capturas, permisos de GitHub Projects o revisión humana.
