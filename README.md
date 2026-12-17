# bmvetusta

https://gonzaloembil.github.io/bmvetusta/

## Cabeceras de seguridad

GitHub Pages no deja fijar cabeceras, así que las de la web pública las añade
Cloudflare con una regla *Modify Response Header* (Rules → Transform Rules)
que se aplica a `balonmanovetusta.com` y `www.balonmanovetusta.com`. No debe
aplicarse a `admin.` ni a `altas.`: ahí las pone el worker (`worker/src`), y
la regla pisaría la política del panel.

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-CaKRfClfoWY1tQefZ3Lr0zORa4XaHa1L/Kg0D19px0w=' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://altas.balonmanovetusta.com https://sheets.googleapis.com https://cloudflareinsights.com; frame-src https://www.youtube-nocookie.com https://www.google.com https://maps.google.com; media-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; upgrade-insecure-requests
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
- **Una excepción, autorizada por su huella** (el `sha256-…`): el script de
  `torneo/2026.html`. Si se le cambia un solo carácter, deja de ejecutarse
  hasta poner en la regla la huella nueva (Chrome la escribe en la consola al
  bloquearlo).
- **Los dominios externos van por lista.** Scripts: sólo los propios y la
  analítica de Cloudflare. Iframes: YouTube (sólo desde
  `www.youtube-nocookie.com`, que no deja cookies; el `youtube.com` normal sí
  las deja y no se admite) y Google Maps. Peticiones
  (`fetch`): el propio sitio, `altas.` y Google Sheets. Las imágenes sí
  admiten cualquier origen `https`. Si una página nueva incrusta algo de otro
  proveedor (Instagram, X, Vimeo…), hay que añadir su dominio a la regla o no
  se verá.
- **Nadie puede incrustar la web en un iframe** salvo ella misma
  (`frame-ancestors 'self'` y `X-Frame-Options`).

Para comprobar lo que se está sirviendo:
`curl -sI https://balonmanovetusta.com/ | grep -i -E "content-security|x-frame|referrer|permissions"`.

## Estadísticas

Las visitas y el rendimiento los mide Cloudflare Web Analytics, que no usa
cookies. No hay nada que poner en las páginas: Cloudflare añade su script al
servir cada HTML (configuración automática de la zona) y los datos se ven en
su panel. Google Tag Manager y Google Analytics se retiraron en diciembre de
2026; la política de arriba ya no los admite.
