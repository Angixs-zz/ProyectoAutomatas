# AutoTask · ProyectoAutomatas

Aplicación integrada del proyecto de Lenguajes y Autómatas II. AutoTask corresponde a la opción 3 de la consigna, enfocada en la automatización de tareas y procesos mediante instrucciones escritas.

El punto de partida es [TareasHogar en el commit `dfbc59b`](https://github.com/Angixs-zz/TareasHogar/commit/dfbc59bc014048cb72dc76ad32f896cdd86feabe), una aplicación web hecha con HTML, CSS y JavaScript.

## Calendario, consola y tablero del equipo

Abre `/#calendario`. **Organiza los turnos** prepara instrucciones con la fecha y el integrante elegidos; **Validar** las revisa y **Ejecutar** guarda las tareas. También puedes escribirlas directamente:

```text
CREAR TAREA "Lavar el baño" FECHA "2026-11-28"
ASIGNAR TAREA "Lavar el baño" A "Yareli"
```

El calendario y el tablero usan la misma respuesta de `/api/tablero`, incluidos los integrantes sin tareas. El calendario permite elegir mes y responsable; las tareas sin fecha se muestran aparte. Un cambio de responsable o estado se refleja en ambas vistas al ejecutar o pulsar **Actualizar**. Una serie semanal genera tareas individuales fechadas; no es una regla que siga creando tareas en segundo plano.

La interfaz se adapta a teléfono, tablet y escritorio: paneles y columnas se apilan en pantallas pequeñas, los controles táctiles tienen al menos 44 px de alto y los campos usan texto de 16 px para evitar el zoom automático al enfocarlos en móviles.

Para comprobarlo con Chrome/Chromium instalado, ejecuta `npm run test:responsive` (opcional: `CHROME_BIN=/ruta/al/navegador`). La prueba usa una API en memoria con tareas e historial de ejemplo; revisa nueve tamaños, ambos temas, paginación, consola y agenda, sin modificar PostgreSQL.

Los marcadores de `/calendario-local.html` ahora abren `/#calendario`. La agenda muestra los turnos del equipo; no importa ni borra la configuración local de la versión anterior.

## Ejecutar localmente

Con Node.js 22 o superior, clona el repositorio, instala la dependencia de PostgreSQL y levanta la API con el frontend.

```sh
git clone https://github.com/Angixs-zz/ProyectoAutomatas.git
cd ProyectoAutomatas
npm install
npm start
```

Abre [http://localhost:8080](http://localhost:8080). Sin `DATABASE_URL` ni `SMTP_HOST`, la API usa almacenamiento y correo en memoria, suficiente para probar la interfaz. Para persistencia real y correo de prueba, usa Docker Compose o define `DATABASE_URL` y `SMTP_HOST`. Las pruebas se ejecutan con `npm test`.

## Estado de integración

El flujo completo de AutoTask descrito en [arquitectura-semana-1.md](arquitectura-semana-1.md) está integrado en `main`:

- **Lenguaje y compilador:** lexer (`src/lenguaje.js`), parser/AST (`src/lenguaje/parser.js`), tabla de símbolos (`src/semantica/tabla-simbolos.js`), validación semántica (`src/semantica/validador.js`), generador de IR (`src/ir/generador-ir.js`), optimizador de IR (`src/ir/optimizador.js`) y ejecutor transaccional (`src/ejecutor/ejecutor.js`).
- **API y servicios:** servidor Node.js (`src/api/servidor.js`, iniciado con `npm start`) con `/api/validar`, `/api/ejecutar`, `/api/tablero` y `/api/salud`, repositorio PostgreSQL (`src/persistencia/repositorio-postgres.js`, `src/persistencia/migraciones.js`, `db/init/`) con respaldo en memoria para pruebas locales, y cliente SMTP para Mailpit (`src/ejecutor/correo-smtp.js`).
- **Contrato HTTP:** solicitudes, respuestas, códigos de error, diagnósticos por etapa y comportamiento de `partial: true` en [docs/contrato-api.md](docs/contrato-api.md).
- **Interfaz:** consola de instrucciones (`consola.js`), tablero e historial (`tablero.js`) y agenda del equipo (`agenda.js`, `agenda-modelo.js`).

### Documentación de entrega

- [Guía final](docs/guia-final.md): instalación, arquitectura, base de datos, pruebas y límites.
- [Matriz de requisitos](docs/matriz-requisitos.md): contraste del PDF con el código y evidencias.
- [Guion de demostración](docs/guion-demostracion.md): secuencia, capturas y presentadores.
- [Índice de documentación](docs/README.md): gramática, AST, semántica, IR, API y persistencia.

## Ejecutar con Docker Compose

1. Copia el archivo de variables de ejemplo (puedes dejar los valores estándar o ajustarlos si algún puerto está ocupado en tu máquina):

```sh
cp .env.example .env
```

2. Levanta los servicios (aplicación, PostgreSQL y Mailpit):

```sh
docker compose up --build
```

### Puertos y servicios

| Servicio | Puerto estándar | Descripción |
| --- | --- | --- |
| `app` | `8080` (`APP_PORT`) | Aplicación web en `http://localhost:8080` |
| `postgres` | `5432` (`POSTGRES_PORT`) | Base de datos PostgreSQL con volumen persistente `postgres_data` |
| `mailpit` | `1025` (`SMTP_PORT`) / `8025` (`MAILPIT_UI_PORT`) | Servidor SMTP de pruebas e interfaz web en `http://localhost:8025` |

### Variables de entorno y datos de ejemplo

Las variables disponibles se encuentran en `.env.example` (`APP_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `DATABASE_URL`, `SMTP_HOST`, `SMTP_PORT`, `MAILPIT_UI_PORT`, `SMTP_FROM`).

Los scripts `.sql` colocados en `db/init/` (`001_esquema.sql`, `002_datos_demo.sql`, `003_alinear_historial_notificaciones.sql`) se ejecutan al inicializar PostgreSQL y mediante `aplicarMigraciones` al arrancar la aplicación. Para detener y volver a iniciar conservando datos: `docker compose stop` y `docker compose start`. **No borres volúmenes existentes.**

### Pruebas automatizadas y verificación en Mailpit

1. **Pruebas unitarias y de integración en memoria (no requieren Docker):**

```sh
npm test
```

2. **Suite E2E opcional contra Docker Compose (PostgreSQL + Mailpit):**

Con los contenedores levantados (`docker compose up -d --build`, o definiendo `POSTGRES_PORT=55432` si el puerto `5432` del host está ocupado):

```sh
DATABASE_URL=postgresql://autotask:autotask_dev@localhost:5432/autotask npm run test:e2e
```

(Si usaste `POSTGRES_PORT=55432`, ajusta `DATABASE_URL` y exporta también `POSTGRES_PORT=55432`: E2E reinicia `app` y `postgres` sin borrar el volumen.)

3. **Verificar el envío de correos en Mailpit:**

- Abre [http://localhost:8025](http://localhost:8025) en el navegador después de ejecutar un comando `ENVIAR CORREO A "..." MENSAJE "..."` desde la consola web ([http://localhost:8080](http://localhost:8080)) o tras correr `npm run test:e2e`.
- También puedes consultar la bandeja vía API: `curl http://localhost:8025/api/v1/messages`.

Verificación actual del código congelado `7cc6c4a` (29/11/2026): `npm test` **128/128**, `npm run test:responsive` **1/1** (nueve tamaños) y `npm run test:e2e` **9/9** con PostgreSQL y Mailpit en un stack aislado y volumen nuevo; [comandos, puertos y límites de la auditoría independiente](docs/evidencias/09-auditoria-2026-11-29.md). Edwin aportó [otra verificación aislada y nueve capturas en EX-56](docs/evidencias/07-ex-56-arranque-optimizaciones-2026-11-29.md) ([PR #58](https://github.com/Angixs-zz/ProyectoAutomatas/pull/58)) y [siete capturas BE-57](docs/evidencias/08-be-57-postgres-api-mailpit-2026-11-29.md) ([PR #60](https://github.com/Angixs-zz/ProyectoAutomatas/pull/60)) del módulo de Diego; **Edwin ejecutó estas verificaciones**, no se atribuyen a Diego. La verificación anterior de `9c683cf` (**123/123**, **8/8**) permanece [archivada](docs/evidencias/06-integracion-2026-11-24.md). Se conocen [tres límites de presentación](docs/guia-final.md#limitaciones-declaradas) que no impiden demostrar el motor: `CONSULTAR` muestra el ID, el historial PostgreSQL no siempre incluye la instrucción y los errores de red pueden contener «Failed to fetch». Los ejemplos `ENCENDER`/`APAGAR`/`ACTIVAR`/`DESACTIVAR` del PDF **no son comandos literales** de AutoTask. `REPETIR` no es obligatorio; la aceptación docente de las adaptaciones a tareas sigue pendiente.
