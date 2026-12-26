# Altas de abonado/a · Cloudflare Worker

Recibe el formulario de `https://balonmanovetusta.com/abonate/alta.html`, valida
los datos, los guarda en una base de datos D1 y avisa por correo. Todo dentro de
la cuenta de Cloudflare del club: no interviene ningún tercero salvo, si se
activa, el proveedor de envío de correo.

## Qué hace

En `altas.balonmanovetusta.com`, abierto a cualquiera:

| Ruta | Método | Para qué |
|---|---|---|
| `/alta` | POST | Alta nueva. Devuelve `{ ok: true, numero, socios }` |
| `/torneo` | POST | Solicitud de inscripción al torneo. No guarda nada: la reenvía por correo al club. Devuelve `{ ok: true }` |
| `/` | GET | Comprobación de vida |

En `admin.balonmanovetusta.com`, **sólo tras Cloudflare Access**:

| Ruta | Método | Para qué |
|---|---|---|
| `/` | GET | **Panel de abonados**: listado, marcar pagos y descargas |
| `/admin/datos` | GET | Listado en JSON |
| `/admin/pagado` | POST | Marca un alta como pagada |
| `/export.csv` | GET | CSV completo |

Estas rutas no existen en `altas.`: allí devuelven 404, y `/admin`, la
dirección del panel antiguo, redirige a la zona privada.

## El panel de abonados

Está en **https://admin.balonmanovetusta.com**, detrás de Cloudflare Access:
se entra con el correo de cada persona autorizada, sin contraseña compartida.
El Worker vuelve a comprobar el testigo de Access en cada petición y exige que
el correo esté en `ACCESS_CORREOS`; si ese secreto falta o está vacío, no
entra nadie. En un teléfono la tabla se deshace en fichas, una por socio:
dieciséis columnas no caben por mucho que se encojan. La etiqueta de cada
línea sale del `data-k` de la celda, así que la cabecera de la tabla y las
fichas no pueden decir cosas distintas. Muestra el listado completo ordenado por número de abonado, un
buscador, un filtro de pendientes, un botón por fila para marcar el pago y la
descarga del CSV.

Arriba, cuatro árboles.

**Abonados** son personas y de esa tarjeta cuelga el reparto por **tipo**:
cuántas compraron su abono y cuántas van incluidas en el de otra. **Compras**
son abonos —un Familiar es una compra y cuatro abonados— y de ella cuelga el
reparto por **modalidad**, que por tanto cuenta ventas, no personas. Se
muestran las cuatro modalidades siempre, aunque alguna esté a cero.

**Ingresos** es el dinero de la campaña, y de ahí cuelgan sus dos mitades,
**Cobrado** y **Por cobrar**, que por tanto suman el total y no se solapan.

El último, **ARPU**, no lleva cifra en la raíz: a diferencia de los otros tres
no es un total que se reparte, sino dos maneras de dividir los ingresos. **Por
abonado** es `Ingresos / Abonados`, lo que aporta de media cada persona, y sale
por debajo del precio de cualquier modalidad porque los abonos compartidos
reparten una sola cuota entre varias. **Por compra** es `Ingresos / Compras`, el
importe medio de cada abono vendido. La distancia entre los dos mide cuánto
están repartiendo los abonos compartidos.

Para dar o quitar el acceso a alguien hay que tocar dos sitios: la política
de la aplicación en Cloudflare Access y el secreto `ACCESS_CORREOS` (correos
separados por comas):

```bash
wrangler secret put ACCESS_CORREOS
```

El **número de abonado/a** es el `id` autoincremental de la base de datos, así
que se asigna solo: es el campo que en la ficha de papel quedaba «a rellenar por
el club». La numeración arranca en el **101**.

## Un socio por persona

Un abono Matrimonio o Familiar da de alta a **varias personas y cada una es un
socio con su propio número**. En la base de datos eso son varias filas:

- La del **titular** lleva `titular_id` NULL, `parentesco` «Titular» y el
  **importe completo** del abono.
- Cada persona incluida lleva `titular_id` con el número del titular, su
  `parentesco` (Pareja, Hijo, Hija…) e **importe 0**, porque la cuota se paga
  una sola vez. Hereda localidad y consentimientos, pero **no teléfono ni
  correo**: el formulario pide un único contacto, el del titular.

Consecuencias prácticas:

- Un DNI repetido dentro del mismo abono se rechaza (`dni_repetido`), y los
  DNI se comprueban **todos antes de insertar nada**; si algo falla a mitad, se
  borra el grupo entero para no dejar un abono partido.
- Marcar el pago afecta a **todo el grupo**: el panel resuelve
  `COALESCE(titular_id, id)` y actualiza titular e incluidas de una vez.
- El panel ordena por abono y muestra las personas incluidas indentadas bajo su
  titular, con «—» en las columnas que sólo tiene el titular.
- La columna **Tutor/a legal** es la madre, el padre o el tutor/a legal, y sólo
  se rellena cuando quien titula el abono es menor de edad. Los euros se cuentan **sólo en los titulares**, así que «Cobrado» y
  «Comprometido» no se duplican.

## Despliegue

```bash
npm install -g wrangler
wrangler login

# 1. Base de datos
wrangler d1 create bmvetusta-abonados
#    → copia el database_id que imprime en wrangler.toml

wrangler d1 execute bmvetusta-abonados --remote --file=./schema.sql

# 2. Secretos (no van en wrangler.toml, se guardan cifrados)
wrangler secret put ADMIN_TOKEN      # cadena larga al azar: sal de los límites por IP (no abre nada)
wrangler secret put ACCESS_CORREOS   # correos que pueden entrar al panel, separados por comas
wrangler secret put IBAN             # IBAN del club, para el correo de confirmación
wrangler secret put RESEND_API_KEY   # opcional: sin él no se envían correos

# 3. Publicar
wrangler deploy
```

Después, en el panel de Cloudflare, añade una **ruta personalizada** para que el
Worker responda en `altas.balonmanovetusta.com`, que es la dirección a la que
apunta `abonate/alta.js`. Si prefieres otra, cámbiala en ese archivo.

## Correos

El envío es **opcional**. Sin `RESEND_API_KEY` el alta se guarda igual y no se
manda nada; conviene activarlo para no tener que vigilar el CSV.

Con la clave puesta se envía **un correo por alta**: va al abonado, con su
número o números y las instrucciones de pago, y el buzón del club (`AVISO_A`)
queda **en copia**. Así el club conserva un registro de cada alta gastando la
mitad del cupo del proveedor, y el detalle completo sigue estando donde se lee
mejor, en el panel y en el CSV.

El remitente es `AVISO_DE`, `socios@balonmanovetusta.com`. Su dominio tiene que
estar verificado en el proveedor, pero **no hace falta que el buzón exista**:
lo que autoriza el envío es ser dueño del dominio. Como el dominio no recibe
correo, todos los envíos llevan un `Reply-To` al buzón del club para que las
respuestas no reboten.

Si preferís otro proveedor, la única función que hay que cambiar es
`enviarCorreo`.

### Campañas a los candidatos a patrocinador

En **Nueva campaña** se puede elegir la lista **Candidatos a patrocinador**
(`src/campanas.js`). El club lo decidió el 21/12/2026 sabiendo que son
empresas que **no han pedido** recibir correos (la LSSI lo restringe y, si
muchas lo marcan como spam, se resiente el remitente de todas las campañas).
Por eso:

- Va **un correo por empresa**: el primero de su campo de correo.
- **Nunca** van las que tienen aviso (las que salen en rojo en Candidatos) ni
  las que se dieron de baja con cualquiera de sus correos.
- Llevan su propio pie («Os escribimos a esta dirección porque es la que
  vuestra empresa publica como contacto») con el enlace de baja, y `{nombre}`
  se cambia por el nombre de la empresa.
- La lista nunca viene marcada por defecto en una campaña nueva.

### Campañas a los clubes candidatos al Torneo

También se puede elegir **Clubes candidatos al Torneo** (la lista de la
sección Torneo, tabla `clubes_torneo`). El club lo decidió el 21/12/2026: como
los candidatos a patrocinador, son direcciones que no han pedido recibir
correos, y muchas son de personas (coordinadores con correo de Gmail o
Hotmail). Funciona igual que esa lista: **un correo por club** (el primero),
nunca los que se dieron de baja con cualquiera de sus correos, pie propio
(«…la que vuestro club publica como contacto») y `{nombre}` = nombre del club.
Se elige un segmento según el estado de contacto de la ficha del club:
todos menos los descartados, sin contactar, contactados o interesados, o
inscritos. Los descartados no van nunca. Enviar una campaña no cambia el
estado de los clubes.

### Adjuntos en las campañas

Cada campaña puede llevar **un archivo adjunto** (campo «Adjunto» del editor):

- **Los dossiers de la web** (`ADJUNTOS_WEB` en `src/campanas.js`, sacados de
  `DOSSIERS` en `src/dossier.js`): patrocinio, torneo, institucional y
  escuelas. Siempre disponibles.
- **Un archivo propio** (PDF, PNG, JPG, Word, Excel o PowerPoint, hasta
  10 MB) con «Subir archivo». Se guarda en el mismo almacén R2 que las
  imágenes (`IMAGENES`) y se sirve en `altas.balonmanovetusta.com/adjuntos/`.
  El almacén es el bucket R2 `bmvetusta-archivos` (creado el 21/12/2026),
  enlazado como `IMAGENES` en `wrangler.toml`. No es público: los archivos
  sólo salen por el Worker. Si faltase el enlace, los botones «Subir
  archivo» y «Subir imagen» salen desactivados.

El servidor sólo acepta esas direcciones. Resend descarga el archivo de su
dirección pública en cada envío, así que **no hay que borrarlo ni moverlo**
mientras la campaña esté saliendo.

La prueba («Enviarme una prueba») lleva el adjunto igual.

### Envío por tandas y cupo diario

**Todas las campañas, con o sin adjunto, van a una cola** (`src/campanas.js`):
salen de una en una, 20 al pulsar «Enviar» (o al llegar la hora programada)
y otras 20 cada vez que pasa el programador (cada 5 minutos), aunque se
cierre el panel. Mientras tanto la campaña está en «Enviando…» con la cuenta
de enviados.

El plan gratuito de Resend admite **100 correos al día**, que comparten las
campañas y las confirmaciones de alta. Para que una campaña grande no deje a
los nuevos abonados sin su confirmación, **las campañas gastan como mucho
`CAMPANAS_AL_DIA` correos (90) en cualquier periodo de 24 horas**, pruebas
incluidas; quedan 10 para las altas. Lo que no cabe espera y sale solo al día
siguiente: no se pierde nada. El editor dice cuántos días tardará. Lo enviado
se cuenta en la tabla `limites` (ruta `campanas`, una fila por correo, se
borra a las 24 horas). Si se cambia de plan en Resend, se sube
`CAMPANAS_AL_DIA` en `wrangler.toml`.

Las campañas salen en orden: una programada arranca cuando llega su hora, y
cada pasada del programador manda una tanda de la campaña en curso más
antigua. Cada destinatario tiene su fila en `campana_envios` (`pendiente`,
`en curso`, `enviado`, `fallido` u `omitido` si se dio de baja entretanto), y
cada correo lleva una clave de idempotencia, así que un corte o un reintento
no manda nada dos veces. Si Resend responde 429 (ritmo o cupo), lo pendiente
espera a la tanda siguiente.

## Inscripción al torneo

El formulario de `https://balonmanovetusta.com/torneo/` (`torneo/inscripcion.js`)
envía a `POST /torneo` el club, la localidad, la persona de contacto, su correo,
un teléfono opcional, las categorías y un mensaje. El Worker lo valida
(`src/torneo.js`) y lo **reenvía por correo** al buzón del club (`AVISO_A`):
no se guarda en la base de datos.

- El correo sale del remitente de siempre (`AVISO_DE`) y lleva en `Reply-To` la
  dirección de quien escribe, así que basta con **responder** al correo.
- **A quien escribe no se le manda copia.** Si se hiciera, cualquiera podría
  usar el formulario para enviar correos del club a la dirección que quisiera.
- Aquí el correo es el envío entero, así que **necesita `RESEND_API_KEY`**. Si
  falta o el proveedor falla, la ruta responde 502 y la página ofrece un enlace
  que abre el programa de correo con la solicitud ya escrita.
- Como cada envío es un correo, lleva dos topes: **5 por hora y dirección IP**
  y **30 al día entre todas**. Al pasarlos responde 429 y la página ofrece el
  mismo enlace. Protegen el buzón y el cupo del proveedor, que comparten las
  altas y las campañas.
- Los campos de una línea pierden saltos y caracteres de control antes de
  llegar al asunto o a las cabeceras, y todo se escapa en el HTML del correo.
- Lleva el mismo campo trampa `web` que el alta y sólo acepta los orígenes de
  `ORIGENES`.

### Clubes a los que invitar

El panel tiene la sección **Torneo** (`src/clubes.js` y
`src/clubes-panel.js`), con los clubes a los que invitar: su federación, su
provincia, su contacto, sus equipos y en qué punto está cada invitación.
Desde el panel sólo se cambian el **estado** (sin contactar, contactado,
interesado, inscrito, descartado) y las **notas**.

De momento la entrada **Torneo** está oculta en la barra lateral (el `hidden`
del grupo que envuelve `#tab-clubes` en `src/admin.js`); la página sigue
abriéndose con la dirección `#torneo-clubes`. Para que vuelva a salir basta
con quitar ese `hidden`.

Los datos viven sólo en D1 (tabla `clubes_torneo`), **nunca en el
repositorio**: muchos correos y teléfonos son de personas. Se cargan desde el
CSV que se prepara fuera del repositorio:

```bash
python3 -I worker/scripts/importar-clubes.py "Claude outputs/equipos-2026-27-por-club.csv" /tmp/clubes.sql
npx wrangler d1 execute bmvetusta-abonados --remote --file /tmp/clubes.sql --config worker/wrangler.toml
rm /tmp/clubes.sql
```

Se puede repetir: actualiza los datos de cada club sin tocar su estado ni sus
notas, y sólo borra los que ya no vienen en el CSV si nadie les ha puesto
estado o notas. El script se niega a escribir el SQL dentro del repositorio.

No es una lista para campañas: se escribe a cada club por separado, desde el
correo del club.

### Inicio

El panel se abre en **Inicio** (`src/inicio-panel.js`), al que también se
vuelve pulsando el escudo o «Área privada». Muestra la evolución por
temporada de jugadores, equipos, abonados e ingresos por abonados (el
importe de los titulares, cobrado y por cobrar), cada medida en su propio gráfico
de columnas, con la cifra de la última temporada, la diferencia con la
anterior; la cifra de cada columna sale al pasar el ratón. Usa lo que el panel ya carga: los
equipos se cuentan a partir de los jugadores (uno sin jugadores inscritos no
sale) y los abonados, de las dos temporadas que hay en D1. Los abonados de
2026/2027 tienen ahora la dirección `#abonados`.

### Jugadores

La sección **Jugadores** (`src/jugadores.js` y
`src/jugadores-panel.js`) muestra los jugadores de los equipos del club,
temporada a temporada o todas juntas (un jugador por fila, con los números
sumados). Al pulsar un jugador se abre su ficha: foto, nacimiento, equipos y
números de cada temporada y competiciones. El panel sólo los lee.

Salen de la API abierta de la RFEBM (la plantilla de cada equipo en
`/ws/equipo` y la ficha de cada jugador en `/ws/jugador`). La mayoría son
**menores**: los datos viven sólo en D1 (tabla `jugadores`), **nunca en el
repositorio**. Se cargan desde los CSV por temporada que se preparan fuera
del repositorio (`jugadores-vetusta-AAAA-AA.csv`):

```bash
python3 -I worker/scripts/importar-jugadores.py "Claude outputs" /tmp/jugadores.sql
npx wrangler d1 execute bmvetusta-abonados --remote --file /tmp/jugadores.sql --config worker/wrangler.toml
rm /tmp/jugadores.sql
```

Cada carga sustituye la tabla entera. El script se niega a escribir el SQL
dentro del repositorio.

### Equipos

La sección **Equipos** (`src/equipos-panel.js`, con la ruta en
`src/jugadores.js`) muestra los equipos del club temporada a temporada o
todos juntos (un equipo por fila, el mismo id de la federación aunque cambie
de nombre), con un filtro por categoría. Al pulsar un equipo se abre su
ficha: competición, clasificación, pabellón, las otras temporadas del mismo
equipo, la plantilla (cada jugador abre su ficha) y todos sus partidos,
agrupados por competición.

La plantilla sale de la tabla `jugadores` (unida por temporada y nombre del
equipo). Competición, clasificación y partidos salen de la tabla `equipos`,
que se carga desde las fichas de equipo que guarda la extracción de
jugadores (`jugadores-vetusta-AAAA-AA/equipos/<id>.json`):

```bash
python3 -I worker/scripts/importar-equipos.py "Claude outputs" /tmp/equipos.sql
npx wrangler d1 execute bmvetusta-abonados --remote --file /tmp/equipos.sql --config worker/wrangler.toml
rm /tmp/equipos.sql
```

Sólo lleva datos del equipo, no la plantilla. Cada carga sustituye la tabla
entera; un equipo inscrito sin jugadores ni partidos no se carga (tampoco
cuenta en Inicio). Si la tabla no existe todavía, la sección sale igual con
los equipos y sus plantillas, sin competición ni partidos. La primera vez
hay que crear la tabla con su `CREATE TABLE` de `schema.sql`.

### Dossiers

Los cuatro dossiers del club están en la web pública, cada uno con una
dirección fija para compartirla:

| Dossier | Clave | Dirección |
|---|---|---|
| Dossier Patrocinadores | `patrocinio` | `balonmanovetusta.com/dossier/Dossier-BM-Vetusta.pdf` |
| Dossier IV Torneo | `torneo` | `balonmanovetusta.com/dossier/Dossier-IV-Torneo-BM-Vetusta-2027.pdf` |
| Dossier Institucional | `institucional` | `balonmanovetusta.com/dossier/Dossier-Institucional-BM-Vetusta.pdf` |
| Dossier Escuelas | `escuelas` | `balonmanovetusta.com/dossier/Dossier-Escuelas-BM-Vetusta.pdf` |

En el **Inicio** del panel sale cada uno en una tarjeta con su portada como
vista previa y su nombre corto (Patrocinadores, Torneo 2027, Institucional,
Escuelas). Toda la tarjeta abre la dirección pública en otra pestaña, y el
botón de la derecha lo **descarga** (pasa por el panel,
`/admin/dossier/<clave>?descargar=1`, porque un enlace a otro dominio no puede
forzar la descarga). El de patrocinio sale también en **Patrocinadores**. En
**Campañas** los cuatro se pueden adjuntar, y el correo se lleva el PDF desde
su dirección pública. La lista, los títulos, los nombres cortos y los nombres
de archivo están en `DOSSIERS` (`src/dossier.js`).

Hay **una sola copia** de cada uno, la de la carpeta `dossier/` del
repositorio, con su portada en `dossier/portadas/<clave>.jpg`. Para cambiar
uno por una versión nueva (mismo nombre, así que la dirección no cambia):

```bash
node worker/scripts/dossier.mjs institucional ~/Downloads/Dossier_Institucional.pdf
git add dossier/Dossier-Institucional-BM-Vetusta.pdf dossier/portadas/institucional.jpg
git commit -m "content: new institutional dossier" && git push
```

No hace falta desplegar el Worker. Conviene saber:

- **Pesa lo que pese el PDF que se le pasa.** Los que salen de Canva o de
  imprimir desde el navegador traen las fotos a tamaño completo (20–25 MB),
  demasiado para la web y para el correo. Los que hay ahora llevan las fotos
  reducidas a 1600 px en JPEG (calidad 80), con el texto y los dibujos
  intactos: entre 2,0 y 5,6 MB. El script avisa si pasa de 10 MB.
- **La portada** (la primera página, en JPEG) la saca `sips`, que viene con
  macOS.
- **Direcciones viejas.** El de patrocinio se llamaba
  `Dossier-BM-Vetusta-2026-2027.pdf`; esa dirección redirige a la de ahora
  (una ruta propia en `wrangler.toml` y `ANTIGUOS` en `src/dossier.js`). Si
  algún otro cambia de nombre, se añade igual para no romper los enlaces ya
  enviados.

## Consultar las altas

Todas, en CSV: con la sesión del panel abierta, se descargan desde el
navegador en `https://admin.balonmanovetusta.com/export.csv`, o con los
botones de descarga del propio panel. No hay token que lo abra desde fuera.

```bash
# Marcar una transferencia como recibida
wrangler d1 execute bmvetusta-abonados --remote \
  --command "UPDATE abonados SET pagado = 1 WHERE id = 12"

# Cuántas altas y cuánto dinero, por modalidad
wrangler d1 execute bmvetusta-abonados --remote \
  --command "SELECT modalidad, COUNT(*) n, SUM(importe) euros FROM abonados GROUP BY modalidad"
```

## Decisiones que conviene conocer

- **La validación está repetida** en el navegador y en el Worker. El navegador
  se puede saltar, así que el Worker no da nada por bueno: comprueba la letra
  del DNI, que la modalidad cuadre con la edad, que un menor traiga tutor y que
  Matrimonio y Familiar traigan a la segunda persona adulta.
- **El precio lo pone el servidor**, nunca el formulario, para que no se pueda
  manipular.
- **Un DNI no puede repetirse** en la misma temporada: hay un índice único y la
  ruta devuelve 409, que el formulario traduce a un mensaje claro.
- **Los correos no pueden tumbar un alta**: se envían después de guardar y sus
  errores se ignoran.
- **Sólo se aceptan envíos** desde los orígenes de `ORIGENES`.
- **Campo trampa**: el formulario lleva un campo oculto `web`; si llega
  rellenado, el Worker responde 200 y descarta el envío sin guardar nada.
- **CORS no autentica.** Cualquiera puede enviar la cabecera `Origin` que
  quiera desde fuera de un navegador, así que lo que de verdad contiene el
  abuso es el **límite por IP**: 15 altas por hora. Se cuentan también los
  aciertos, porque es un endpoint de escritura abierto; el tope es holgado
  para que una cola de gente apuntándose desde la wifi del pabellón no se
  bloquee. Se cuenta sobre un **hash** de la IP, no sobre la IP, y las filas
  se borran a las 24 horas.

  Si alguna vez hay que desbloquear a alguien:
  `wrangler d1 execute bmvetusta-abonados --remote --command "DELETE FROM limites"`
- **No hay contraseña de administración.** El panel y los datos de socios
  sólo responden en el dominio privado, tras Cloudflare Access; el Worker
  comprueba de nuevo el testigo y la lista `ACCESS_CORREOS`, y sólo acepta
  escrituras cuyo `Origin` sea el del panel.
