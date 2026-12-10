# Worker del formulario de contacto

Endpoint real del formulario del portfolio, separado del sitio estático.
El deploy de Pages no lo toca; se publica aparte.

## Publicar

```sh
# Una vez: crea el Worker y carga el secret (no va en git)
pnpm exec wrangler deploy --config workers/contact-form/wrangler.toml
pnpm exec wrangler secret put RESEND_API_KEY --config workers/contact-form/wrangler.toml
```

Vars en el dashboard (Workers → `webmaster-contact` → Settings → Variables):

| Nombre            | Valor de ejemplo                          |
| ----------------- | ----------------------------------------- |
| `CONTACT_FROM`    | `Contacto <hola@tudominio.com>` (verificado en Resend) |
| `CONTACT_TO`      | `ferenoch.dev@gmail.com`                  |
| `ALLOWED_ORIGINS` | `https://webmaster-studio.pages.dev`      |

## Conectar el portfolio

El formulario usa `PUBLIC_CONTACT_API_URL` (build-time, solo portfolio):

```sh
PUBLIC_CONTACT_API_URL="https://webmaster-contact.<tu-subdominio>.workers.dev/api/contacto" pnpm build
```

Sin esa variable, el formulario muestra el modo WhatsApp (canal real,
sin backend). Con la variable, envía por POST al Worker.

## Probar

```sh
node --test workers/contact-form/src/validate.test.mjs
curl https://webmaster-contact.<tu-subdominio>.workers.dev/api/salud
```
