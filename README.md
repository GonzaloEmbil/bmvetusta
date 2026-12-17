# bmvetusta

https://gonzaloembil.github.io/bmvetusta/

## Cabeceras de seguridad

GitHub Pages no deja fijar cabeceras, así que las de la web pública las añade
Cloudflare con una regla *Modify Response Header* (Rules → Transform Rules)
que se aplica a `balonmanovetusta.com` y `www.balonmanovetusta.com`. No debe
aplicarse a `admin.` ni a `altas.`: ahí las pone el worker (`worker/src`), y
la regla pisaría la política del panel.

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-OUg4D9Q2FOfYZclH0htBWiTQgSFCINp8Q9RF5xpzWkA=' 'sha256-CaKRfClfoWY1tQefZ3Lr0zORa4XaHa1L/Kg0D19px0w=' https://www.googletagmanager.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://altas.balonmanovetusta.com https://sheets.googleapis.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://cloudflareinsights.com; frame-src https://www.youtube-nocookie.com https://www.youtube.com https://www.google.com https://maps.google.com https://www.googletagmanager.com; media-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; upgrade-insecure-requests
X-Frame-Options: SAMEORIGIN
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), serial=(), hid=(), midi=(), display-capture=()
```

Lo que implica al tocar la web:

- **Sin scripts en línea.** La política no lleva `'unsafe-inline'` para
  scripts: no se ejecuta ningún `<script>` con código dentro ni ningún
  atributo `onclick=`, `onload=`, `onerror=`… (tampoco en el HTML que se
  genera desde JS). El código va en archivos `.js` y los eventos, con
  `addEventListener`.
- **Dos excepciones, autorizadas por su huella** (los dos `sha256-…`): el
  fragmento de Google Tag Manager del `<head>`, idéntico en todas las páginas,
  y el script de `torneo/2026.html`. Si se cambia un solo carácter de
  cualquiera de los dos, deja de ejecutarse hasta poner en la regla la huella
  nueva (Chrome la escribe en la consola al bloquearlo).
- **Los dominios externos van por lista.** Scripts: sólo los propios, Tag
  Manager y la analítica de Cloudflare. Iframes: YouTube y Google Maps.
  Peticiones (`fetch`): el propio sitio, `altas.`, Google Analytics y Google
  Sheets. Las imágenes sí admiten cualquier origen `https`. Si una página
  nueva incrusta algo de otro proveedor (Instagram, X, Vimeo…), hay que
  añadir su dominio a la regla o no se verá.
- **Nadie puede incrustar la web en un iframe** salvo ella misma
  (`frame-ancestors 'self'` y `X-Frame-Options`).

Para comprobar lo que se está sirviendo:
`curl -sI https://balonmanovetusta.com/ | grep -i -E "content-security|x-frame|referrer|permissions"`.
