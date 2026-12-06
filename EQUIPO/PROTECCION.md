# Protección del repositorio y del dominio

6-dic-2026 · Pablo: «Todo investigar y hacer». Comprobado en vivo ese día (cabeceras de ochocapitales.com y DNS público con DNSSEC).

## Cómo está hoy

| Qué | Estado |
|---|---|
| HTTPS, TLS 1.2+, DNSSEC | Bien (DS publicado y validado) |
| Cabeceras de la web | `nosniff`, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `Referrer-Policy`, `Permissions-Policy`, COOP y CSP en `<meta>` |
| HSTS | `max-age=31536000` solo en las respuestas de Pages. Sin subdominios ni zona: la redirección de `www` y `datos` no lo mandan |
| Correo | Recibe Cloudflare Email Routing. SPF: `include:_spf.mx.cloudflare.net include:_spf.google.com ~all`. DKIM de Cloudflare (`cf2024-1`) |
| DMARC | `p=none` con informes de Cloudflare desde el 5-nov: observa, no protege |
| Repositorio | Público. Sin protección de `main`. Escaneo de secretos y bloqueo al subir activos |
| Minutos de Actions | Unos 1.260 en los últimos 30 días (gratis e ilimitados mientras sea público) |

## Hecho desde el repositorio (PR)

- HSTS con `includeSubDomains` en `site/despliegue.mjs`. Sin `preload`.
- `publicar.yml` preparado para un repositorio privado sin tocar nada mientras sea público: la rama `datos` se lee con el token del checkout, la copia de GitHub Pages se salta sola si el repositorio es privado y las noticias de R2 ya no dependen de ella.
- `tools/traer-datos.mjs` acepta `GH_TOKEN` para leer la rama `datos` si el repositorio es privado.

## Lo que hace Pablo en los paneles

### 1. GitHub: proteger `main` (2 minutos)
Settings → Rules → Rulesets → New ruleset → New branch ruleset.
- Nombre: `Proteger main`. Enforcement: **Active**.
- Target branches: **Include default branch**.
- Marcar **Restrict deletions** y **Block force pushes**. Nada más.
- Create.

Así nadie (ni una sesión de Claude por error) puede borrar `main` ni reescribir su historial. Publicar sigue igual, porque es un avance rápido. La rama `datos` no se toca: el bot la reescribe cada hora.
Deshacer: borrar el ruleset.

### 2. Cloudflare: HSTS en toda la zona (2 minutos)
ochocapitales.com → SSL/TLS → Edge Certificates → HTTP Strict Transport Security (HSTS) → Enable.
- Max Age: **12 months**.
- Apply HSTS policy to subdomains: **On**.
- Preload: **Off** (casi no tiene vuelta atrás).
- No-Sniff header: **On**.

Cubre también la redirección de `www` y `datos.ochocapitales.com`.
Deshacer: poner Max Age a 0. Los navegadores que ya lo vieron lo recuerdan hasta que caduca, pero la web siempre va por HTTPS, así que no afecta.

### 3. Cloudflare: endurecer DMARC (primero mirar, luego cambiar)
1. ochocapitales.com → Email → **DMARC Management**. Mirar los últimos 30 días.
2. **Si solo aparece Cloudflare y todo pasa:** DNS → registro TXT `_dmarc` → cambiarlo a
   `v=DMARC1; p=quarantine; rua=mailto:<la misma dirección de dmarc-reports.cloudflare.net que ya tiene>;`
   Tras 2-4 semanas sin sorpresas, `p=reject`.
3. **Si aparece Google y falla:** es Gmail enviando como @ochocapitales.com. Gmail personal no firma con el dominio, así que con `quarantine` esos correos irían a spam. En ese caso, dejar `p=none` o dejar de enviar como @ochocapitales.com desde Gmail.

Deshacer: volver a `p=none`.

### 4. Hacer el repositorio privado: NO por ahora
**Pablo, 6-dic: «Dejarlo público».** El flujo ya está preparado por si cambia de idea; esto es lo que habría que tener en cuenta.
Settings → General → Danger Zone → Change visibility → Make private.

Qué cambia:
- **Copia en GitHub Pages:** desaparece (el plan gratuito no tiene Pages en privado). `ssanchezz-07.github.io/ocho-capitales/` deja de redirigir al dominio. La web real está en Cloudflare y no le afecta.
- **Minutos de Actions:** pasa a 2.000 al mes gratis. Hoy se gastan ~1.260. En Semana Santa, con más subidas, se puede pasar; si se agota, Actions se para y no se publica hasta el mes siguiente. Remedio rápido: volver a hacerlo público.
- **Escaneo de secretos y bloqueo al subir:** en privado son de pago, así que se pierden.
- **Copias locales y sesiones:** siguen funcionando con su usuario. `node tools/traer-datos.mjs` necesita `GH_TOKEN`.
- **Vigía, Cloudflare Pages, R2 y la app (`/app/v1/`):** no cambian (usan token o se sirven desde el dominio). La app del sobremesa, si lee algo de GitHub sin token, dejaría de poder hacerlo: comprobarlo allí.

Lo que gana: nadie puede descargar de golpe los datos verificados, los documentos internos ni el historial.
Deshacer: volver a hacerlo público. No hay estrellas ni forks que perder.
