# OHANA cooperativo · estado de implementación

La versión cooperativa vive en este repositorio y parte del commit estable `3dc726b6d03c682cfd1d782537a80dbf49c9c4cf`. World 1 y el elenco de diez personajes siguen reutilizando el motor y el arte existentes.

## Bloque actual

- Entrada independiente en `multiplayer.html` desde el menú de OHANA.
- Sala de dos jugadores, código de seis caracteres y selección del elenco existente.
- Estado compartido de presencia y posición; el cliente envía dirección, secuencia e identificador de acción. El servidor limita y calcula el desplazamiento.
- Sesión temporal para reconectar y deduplicación de acciones.
- Endpoint directo `/.netlify/functions/game`; el Service Worker lo excluye y las respuestas usan `Cache-Control: no-store`.
- Escrituras con ETag condicional y hasta cuatro reintentos de conflicto.

## Límites actuales

La sala y el movimiento están probados en dos contextos Playwright con un almacén de prueba en memoria. Aún no se han validado contra un sitio Netlify desplegado ni medido entre dispositivos reales. La Reina, enemigos, combate, habilidades y resultados compartidos pertenecen al siguiente bloque; esta entrega no es todavía la misión final del concurso.

Netlify Blobs tiene consistencia fuerte disponible para lecturas y escrituras condicionales, pero su documentación lo orienta a lecturas frecuentes y escrituras poco frecuentes. Antes de fijarlo como almacén definitivo, hay que medir latencia y conflictos con tráfico real de movimiento. El almacenamiento puede cambiarse detrás del servicio de salas sin cambiar el contrato HTTP.

## Validación

- `npm test`
- `npm run test:browser:multiplayer`
- `npm run test:browser`
- `npm run release:check`

La prueba Playwright de dos contextos valida el flujo de sala y movimiento a través del endpoint simulado; no equivale a dos dispositivos físicos ni a una URL pública.

## Nota de divergencia (31 dic 2026)

Auditoría de limpieza: este repo (caché `ohana-223`, 213 tests) comparte 222 rutas con `project-ohana` (caché ohana-824 en esa fecha): 113 idénticas y 109 divergentes; 11 rutas solo existen aquí (incl. `MULTIPLAYER.md`, arte heredado `characters/art/lilo.js`/`stitch.js`/`pikachu.js` y sprites propios) y el principal tiene 1.352 rutas que aquí no están. La sincronización con el principal (o archivar) es decisión pendiente de Gracián; no se copia el principal encima sin esa decisión, porque la capa de salas/red (`netlify/lib/room-service.mjs`, `multiplayer.js`) es única de este repo.

## Capa 1 de sincronización (ohana-224)
Portado del principal sin tocar la capa de salas propia: rate-limit por IP de salas (`netlify/lib/room-rate-limit.mjs`, create 20/min y join 60/min, IP nunca almacenada —solo hash truncado en la clave—, 429 con `retry-after: 60`) e identidad de arte canónica kilo/stitcho/chispin, con `lilo.js`/`stitch.js`/`pikachu.js` como alias de lectura para clientes y partidas antiguos. Guardas en `tests/room-rate-limit.test.js` e `tests/identity-art.test.js`. Pendiente en capas siguientes: guardián de sintaxis y motor (109 rutas divergentes, revisión una a una).

## Capa 2 de sincronización (ohana-225)

Guardián de sintaxis de módulos portado del principal (`tests/runtime-syntax.test.js`,
parsea los 88 módulos runtime sin ejecutarlos) y cabeceras de seguridad Netlify
idénticas a las del principal (Referrer-Policy, X-Content-Type-Options,
Permissions-Policy; sin CSP por los scripts inline, como allí). Inventario
innerHTML revisado: 10 usos en runtime, todos con datos internos constantes;
los datos de sala/jugador se pintan con textContent. Guardián en
`tests/security-headers.test.js` fija cabeceras e inventario.
