# Retiro Seguro — Web

Frontend del sistema de **retiro seguro de estudiantes de preescolar** de la
I.E. Esteban Ochoa (Equipo 1.1). Consume la API de [`back_ins`](https://github.com/sebassg/back_ins).

**Stack**: React 19 · Vite · TypeScript · React Router · TanStack Query ·
react-hook-form + zod · Vitest + Testing Library.

**Diseño**: [Figma — Sistema de Salida Escolar](https://www.figma.com/design/q0iuLqhrBRGPQgTf9Yz7CL/IE-Esteban-Ochoa-%E2%80%94-Sistema-de-Salida-Escolar),
página ② Flujos (flujo F1) y página ③ Plantillas (HU01). Los tokens de `src/index.css` llevan los nombres
de las variables del archivo.

## Estado

| Entrega | Historias | Pantallas |
|---|---|---|
| v1 | HU12 (inicio de sesión del acudiente) · HU27 (inicio de sesión del personal por rol) · HU33 (activación de la cuenta y sesión) | Login, recuperar y restablecer contraseña, activar cuenta, inicio con perfil y rol |
| v2 | EP01: HU01 (registrar estudiante) · HU02 (consultar estudiantes) · HU03 (actualizar ficha), personal administrativo | Listado y búsqueda, registro, ficha, edición con historial |
| v3 | HU28 (crear la cuenta de un docente o administrativo) · HU29 (listado con búsqueda, filtros y último ingreso, y ficha), flujo F8 de Figma | Cuentas, nueva cuenta, ficha con reenvío del enlace de activación |
| v4 | HU36 a HU38, HU32 y HU23 (grupos, titular y hora de salida), flujos F6 y F7 | Grupos, horario semanal, titular, cambio de hora |
| v5 | HU04 (pase QR), HU05 (autorizar a un tercero) y HU06 (entrega en portería), flujos F2, F3 y F4 | Mi pase, autorizaciones, escáner, veredicto y avance del grupo |

## Puesta en marcha

Con el backend corriendo en `http://localhost:3000` (ver su README):

```bash
npm install
cp .env.example .env.local   # opcional: por defecto la API es /api/v1
npm run dev                  # http://localhost:5173
```

En desarrollo, Vite reenvía `/api` al backend (`vite.config.ts`), así que la
API no necesita CORS. Para apuntar a otro backend: `API_URL=http://host:3000 npm run dev`.

## Rutas

| Ruta | Endpoint | Historia |
|---|---|---|
| `/iniciar-sesion` | `POST auth/iniciar-sesion` | HU12-E1, HU27-E1 |
| `/recuperar-contrasena` | `POST auth/recuperar-contrasena` | HU12-E6 |
| `/restablecer-contrasena?token=` | `POST auth/restablecer-contrasena` | HU12-E7 · HU12-E8 si venció (enlace del correo) |
| `/reenviar-activacion` | `POST auth/reenviar-activacion` | HU33-E2 |
| `/activar-cuenta?token=` | `POST auth/activar` | HU33-E1 · HU33-E3 si venció (enlace del correo) |
| `/` | — *(la sesión ya trae el perfil)* | HU12-E1 · HU27-E1 (protegida; ADMINISTRATIVO va a `/estudiantes`) |
| `/mas` | `GET usuarios/yo` | HU27-E6 · HU33-E6 (protegida) |
| `/estudiantes` | `GET estudiantes?buscar&pagina&porPagina` | HU02-E1 (solo ADMINISTRATIVO; otro rol, HU02-E4) |
| `/estudiantes/nuevo` | `GET grupos` · `POST estudiantes` | HU01-E1 a HU01-E7 |
| `/estudiantes/:uuid` | `GET estudiantes/:uuid` | HU02-E2 · HU02-E3 si no existe |
| `/estudiantes/:uuid/editar` | `PATCH estudiantes/:uuid` · `PATCH estudiantes/:uuid/acudientes/:uuidAcudiente` | HU03-E1 a HU03-E5 |
| `/cuentas` | `GET usuarios?rol&estado&buscar&pagina&porPagina` | HU29-E1 (solo ADMINISTRATIVO; otro rol, HU29-E3) |
| `/cuentas/nueva` | `POST usuarios` | HU28-E1 a HU28-E3 |
| `/cuentas/:uuid` | `GET usuarios/:uuid` · `POST auth/reenviar-activacion` | HU29-E2 · HU33-E2 si no la ha activado |
| `/` (docente) | `POST entregas/validar` · `POST entregas` | HU06-E2 a HU06-E6 · HU06-E8 (escáner de la portería) |
| `/grupo` | `GET grupos` · `GET entregas/grupo/:id` | HU37-E3 · HU06-E1 |
| `/pase` | `GET pases/mios` | HU04-E1 a HU04-E6 (solo ACUDIENTE) |
| `/autorizar` | `GET autorizaciones/mias` · `DELETE autorizaciones/:uuid` | HU05-E7 |
| `/autorizar/nueva` | `GET autorizaciones/ventana` · `POST autorizaciones` | HU05-E1, HU05-E2, HU05-E5 |
| `/autorizar/:uuid` | `GET autorizaciones/:uuid/pase` | HU05-E4 |
| `/:seccion` | — | Sección pendiente del menú del rol; fuera del menú, HU27-E2 (protegida) |
| `*` | — | Redirige a `/` |

`/restablecer-contrasena` y `/activar-cuenta` son las URLs que el backend pone
en los correos (`URL_RESTABLECER_CONTRASENA` y `URL_APP` en su `.env`).

## Diferencias con el diseño

- **Intentos restantes, cuenta bloqueada y cuenta desactivada** (frames
  35:678, 35:707, 35:724): el backend responde siempre el mismo 401 genérico
  (HU12-E2), así que el front no puede saber cuántos intentos quedan ni si la
  cuenta está bloqueada (HU12-E3) o desactivada (HU12-E5). La alerta recuerda la
  regla del bloqueo, y las pantallas de cuenta bloqueada y desactivada no se implementan hasta que la API exponga
  ese estado.
- **Pase y portería** (F2, F3, F4): «Derivar a coordinación» y «Solicitar
  excepción» dicen a dónde ir en vez de abrir una pantalla, porque EP03 no tiene
  sprint definido (D-34); por lo mismo no aparece la excusa médica (EP04). El
  documento del tercero se contrasta con las restricciones al enviar, no mientras
  se escribe (HU05-E3, fuera del PB). El pase dice la hora de salida y hasta
  cuándo sirve, que no son la misma: hay un margen para la fila.
- **Cámara**: `jsqr` lee el código en el propio teléfono; el video no sale de él.
  El navegador solo abre la cámara en `https` o en `localhost`.
- **Menú del rol ADMINISTRATIVO**: sigue la tabla de HU27-E1 (*Estudiantes · Cuentas ·
  Incidentes · Excepciones · Restricciones · Bitácora · Más*, con Estudiantes como
  entrada), que es la fuente de verdad. El diseño todavía no lo refleja completo.
- **Registrar estudiante** (49:83): el backend exige más de lo que muestra la
  plantilla. «Nombre completo» se divide en Nombres y Apellidos, y se agregan
  Fecha de nacimiento, Tipo de documento, Correo, Teléfono y Parentesco del
  acudiente, todos con el componente Campo. La autorización de tratamiento de
  datos es una casilla dentro de la alerta informativa: el backend exige
  registrarla explícitamente.
- **Validación y duplicidad** (49:127): la alerta cuenta los datos que faltan;
  si el backend rechaza por duplicidad (409), el mensaje va junto al campo que
  indica (`campo`) y la alerta dice «Hay N datos por corregir».
- **Listado** (49:21): la plantilla no trae cómo llegar al registro; se usa el
  bloque «Acción» de la lista del grupo (20:702) con «Registrar estudiante».
  Los retirados llevan el badge Usado («⊘ Retirada»).
- **Cuentas del personal** (flujo F8, solo en Figma): «Asignarle un grupo» no
  aparece en la confirmación ni en la ficha hasta que exista HU32. «Cuenta
  creada» no es una pantalla aparte: es la ficha de la cuenta con la alerta de
  éxito, como en el registro de estudiantes. Los filtros por rol y
  por estado son `<select>` nativos con forma de chip y van en la URL. El
  detalle de cada fila dice el rol y el documento, no el grupo: `GET usuarios`
  no lo trae.
- **Ficha** (49:155): no lleva la tarjeta «Terceros autorizados»: esas
  autorizaciones las ve el acudiente (HU05). Sí lleva «Registro», que el
  diseño no trae, con la autorización de datos y el último cambio (HU02-E2).
- **Estudiantes** (49:21): filtro por grupo y total de resultados (HU02-E1),
  con los mismos chips de «Cuentas».
- **Barra superior**: en las pantallas principales muestra, bajo el título, el
  nombre de quien inició sesión (HU27-E1).
- **Ficha de una cuenta**: «Desactivar cuenta» con confirmación en la misma
  pantalla (HU27-E3). La reactivación (HU31-E2) no está construida.
- **Editar ficha** (49:225): no hay frame para editar los datos del
  estudiante; siguen la misma plantilla en una sola pantalla con los del
  acudiente. El tipo y número de documento no se pueden cambiar (el backend no
  lo permite) y se muestran deshabilitados.
- **Historial de auditoría** (49:245): el backend no expone la auditoría. El
  historial se arma con la ficha (`actualizadoPor`, `actualizadoEn`,
  `creadoEn`, autorización de datos); el detalle «antes → después» solo se
  conoce para los cambios guardados en la sesión.
- Recuperar, restablecer y activar no tienen frame: siguen «Acceso único».

## Sesión

- El **access token** (15 min) vive solo en memoria. El **refresh token** y el
  usuario se guardan en `localStorage` para sobrevivir a una recarga: el
  backend los entrega en el cuerpo, no en una cookie httpOnly.
- Ante un 401, `src/api/client.ts` rota el refresh token **una sola vez**
  aunque varias peticiones fallen a la vez: el backend trata una segunda
  rotación del mismo token como reuso y cierra la sesión entera.
- Si el servidor rechaza el refresh token, la sesión se cierra localmente.
- El login muestra el mensaje genérico del backend tal cual (HU12-E2) y nunca
  se registran contraseñas ni tokens en la consola (RNF-03).

## Estructura

```
src/
├── api/          cliente HTTP, endpoints y tipos (espejo de back_ins)
├── auth/         AuthProvider, guards de ruta y esquemas zod
├── estudiantes/  esquemas y formatos de EP01 (HU01 a HU03)
├── cuentas/      esquema y etiquetas de las cuentas del personal (HU28, HU29)
├── formularios/  errores del backend llevados a sus campos (compartido)
├── components/   piezas de UI compartidas
├── pages/        una pantalla por ruta
└── test/         setup de Vitest y fetch simulado
```

## Comandos

| Comando | Para qué |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Typecheck y build de producción a `dist/` |
| `npm test` | Pruebas (Vitest) |
| `npm run lint` | oxlint |
