-- Base de datos de altas de abonado/a (Cloudflare D1)
-- El id autoincremental hace de N.º DE ABONADO/A, el campo que en la ficha
-- de papel quedaba "a rellenar por el club".

CREATE TABLE IF NOT EXISTS abonados (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  temporada     TEXT    NOT NULL DEFAULT '2026/2027',
  creado        TEXT    NOT NULL,              -- ISO 8601 UTC
  modalidad     TEXT    NOT NULL,
  pago          TEXT    NOT NULL DEFAULT '',   -- Transferencia | Presencial
  importe       INTEGER NOT NULL,              -- en euros
  nombre        TEXT    NOT NULL,
  apellidos     TEXT    NOT NULL,
  dni           TEXT    NOT NULL,
  nacimiento    TEXT    NOT NULL,
  telefono      TEXT    NOT NULL,
  email         TEXT    NOT NULL,
  localidad     TEXT    NOT NULL,
  provincia     TEXT    NOT NULL DEFAULT '',
  imagen        TEXT    NOT NULL,              -- consentimiento: Sí / No
  comunicaciones TEXT   NOT NULL,              -- consentimiento: Sí / No
  incluidas     TEXT    NOT NULL DEFAULT '[]', -- JSON
  tutor         TEXT,                          -- JSON o NULL
  pagado        INTEGER NOT NULL DEFAULT 0,    -- lo marca el club al ver la transferencia
  ip_pais       TEXT,
  -- Cada persona de un abono Matrimonio o Familiar es un socio con su propio
  -- número. La fila del titular lleva titular_id NULL y parentesco 'Titular';
  -- las personas incluidas apuntan al número del titular y no llevan importe.
  titular_id    INTEGER,
  parentesco    TEXT    NOT NULL DEFAULT ''
);

-- Un DNI no puede darse de alta dos veces en la misma temporada. Sólo cuenta
-- cuando hay DNI: el formulario lo exige siempre, pero las altas que el club
-- registra a mano (pagos en el pabellón) a veces llegan sin él, y el DNI
-- vacío no puede contar como un DNI repetido.
CREATE UNIQUE INDEX IF NOT EXISTS abonados_dni_temporada
  ON abonados (dni, temporada) WHERE dni <> '';

-- Para agrupar en el panel cada abono con las personas que incluye.
CREATE INDEX IF NOT EXISTS abonados_titular ON abonados (titular_id);

-- La numeración de socios arranca en el 101: el primer alta será el 101.
INSERT OR IGNORE INTO sqlite_sequence (name, seq) VALUES ('abonados', 100);

-- Socios de temporadas anteriores, importados de Cluber, el sistema que se
-- usaba antes del formulario propio. Es un histórico de sólo lectura: el panel
-- lo muestra en su propia pestaña y lo cruza con las altas de la temporada en
-- curso para ver quién ha renovado. Se carga con scripts/importar-cluber.py,
-- que lee la exportación de Cluber; los datos nunca pasan por el repositorio.
CREATE TABLE IF NOT EXISTS socios_anteriores (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  temporada      TEXT    NOT NULL,             -- '2025/2026'
  numero         INTEGER,                      -- nº de socio en Cluber (a veces falta)
  nombre         TEXT    NOT NULL,             -- nombre y apellidos
  dni            TEXT    NOT NULL DEFAULT '',  -- Cluber no lo pedía a los familiares
  telefono       TEXT    NOT NULL DEFAULT '',
  email          TEXT    NOT NULL DEFAULT '',
  titular        TEXT    NOT NULL DEFAULT '',  -- si iba en el abono de otra persona, su nombre
  cuota          TEXT    NOT NULL DEFAULT '',
  alta           TEXT    NOT NULL DEFAULT '',  -- fecha de alta o renovación, AAAA-MM-DD
  pago           TEXT    NOT NULL DEFAULT '',
  localidad      TEXT    NOT NULL DEFAULT '',
  imagen         TEXT    NOT NULL DEFAULT '',
  comunicaciones TEXT    NOT NULL DEFAULT '',
  -- Del informe de cargos de Cluber: qué cuota pagó, cuánto y cuándo.
  modalidad      TEXT    NOT NULL DEFAULT '',  -- Adulto | Matrimonio | Familiar | Sub 18
  importe        INTEGER NOT NULL DEFAULT 0,   -- en euros, sólo en el titular
  pagado         INTEGER NOT NULL DEFAULT 0,
  fecha_pago     TEXT    NOT NULL DEFAULT ''   -- AAAA-MM-DD
);
-- En una base ya creada, esas cuatro columnas se añadieron con
--   ALTER TABLE socios_anteriores ADD COLUMN modalidad TEXT NOT NULL DEFAULT '';
--   (y lo mismo con importe, pagado y fecha_pago)

CREATE INDEX IF NOT EXISTS socios_anteriores_temporada ON socios_anteriores (temporada);

-- Patrocinadores e instituciones de cada temporada, para el área privada.
-- La 2025/2026 se cargó con los de la página pública de patrocinadores (sin
-- las instituciones) y los contactos públicos de cada empresa.
-- La 2026/2027 se cargó el 21/12/2026 copiando esas filas con los enlaces de
-- la página pública de entonces y añadiendo el colaborador nuevo.
CREATE TABLE IF NOT EXISTS patrocinadores (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  temporada  TEXT    NOT NULL,                 -- '2025/2026'
  nombre     TEXT    NOT NULL,
  categoria  TEXT    NOT NULL DEFAULT '',      -- Principal | Colaborador
  email      TEXT    NOT NULL DEFAULT '',      -- contacto público de la empresa
  telefono   TEXT    NOT NULL DEFAULT '',      -- texto libre: puede llevar varios
  web        TEXT    NOT NULL DEFAULT '',
  logo       TEXT    NOT NULL DEFAULT '',      -- ruta en la web: src/assets/…
  orden      INTEGER NOT NULL DEFAULT 0        -- el de la página pública
);

CREATE INDEX IF NOT EXISTS patrocinadores_temporada ON patrocinadores (temporada, orden);

-- Candidatos a patrocinador (pestaña «Candidatos»). Sólo datos
-- de empresa publicados por ella misma y de dónde salió cada una. En Campañas
-- son la lista «Candidatos a patrocinador»: el primer correo de cada empresa,
-- sin las que tienen aviso (en rojo) ni las dadas de baja.
CREATE TABLE IF NOT EXISTS prospectos (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  lote            TEXT NOT NULL DEFAULT '',    -- de qué búsqueda sale: Otros clubes, Negocios afines…
  empresa         TEXT NOT NULL,
  sector          TEXT NOT NULL DEFAULT '',
  zona            TEXT NOT NULL DEFAULT '',
  web             TEXT NOT NULL DEFAULT '',
  telefono        TEXT NOT NULL DEFAULT '',
  email           TEXT NOT NULL DEFAULT '',    -- correos genéricos que publica la empresa; varios, unidos con «; »
  contacto        TEXT NOT NULL DEFAULT '',    -- departamento al que dirigirse
  fuente          TEXT NOT NULL DEFAULT '',    -- dónde se encontró
  fuente_url      TEXT NOT NULL DEFAULT '',
  motivo          TEXT NOT NULL DEFAULT '',    -- por qué encaja con el club
  notas           TEXT NOT NULL DEFAULT '',
  aviso           TEXT NOT NULL DEFAULT '',    -- si no está vacío, la fila sale en rojo con este texto («No contactar…»)
  creado          TEXT NOT NULL,               -- ISO UTC
  actualizado     TEXT NOT NULL DEFAULT '',    -- ISO UTC; sirve para no pisar ediciones simultáneas
  actualizado_por TEXT NOT NULL DEFAULT ''
);
-- En una base ya creada, la columna «aviso» se añade con:
--   ALTER TABLE prospectos ADD COLUMN aviso TEXT NOT NULL DEFAULT '';

-- Clubes a los que invitar al Torneo (sección «Torneo»). Salen de la
-- API abierta de la RFEBM (equipos, provincia, teléfono), de las webs de los
-- clubes y de la base de datos antigua del club. Muchos correos y teléfonos
-- son de personas: nunca se usan en Campañas y el contacto es uno a uno.
-- Se carga con scripts/importar-clubes.py, que respeta estado y notas.
CREATE TABLE IF NOT EXISTS clubes_torneo (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  clave           TEXT NOT NULL UNIQUE,        -- 'rfebm:<id_club>' o, sin id, 'bd:<primer correo>'
  id_club         TEXT NOT NULL DEFAULT '',    -- id de club en la RFEBM; vacío si no se identificó
  club            TEXT NOT NULL,               -- nombre aproximado, no oficial
  equipos         TEXT NOT NULL DEFAULT '',    -- equipos sénior con liga y grupo
  cantera         TEXT NOT NULL DEFAULT '',    -- equipos cadetes e infantiles
  federacion      TEXT NOT NULL DEFAULT '',
  provincia       TEXT NOT NULL DEFAULT '',
  telefono        TEXT NOT NULL DEFAULT '',
  email           TEXT NOT NULL DEFAULT '',    -- varios, separados por «; »
  estado          TEXT NOT NULL DEFAULT '',    -- '' (sin contactar), contactado, interesado, inscrito, descartado
  notas           TEXT NOT NULL DEFAULT '',
  importado       TEXT NOT NULL DEFAULT '',    -- ISO UTC de la última carga
  actualizado     TEXT NOT NULL DEFAULT '',    -- ISO UTC; sirve para no pisar ediciones simultáneas
  actualizado_por TEXT NOT NULL DEFAULT ''
);

-- Jugadores de los equipos del club, una fila por jugador y temporada
-- (sección «Jugadores»). Salen de la API abierta de la RFEBM
-- (plantilla de cada equipo y ficha de cada jugador). La mayoría son menores:
-- los datos no están en el repositorio y sólo se ven tras Access. Se carga con
-- scripts/importar-jugadores.py, que sustituye la tabla entera (el panel no
-- edita nada).
CREATE TABLE IF NOT EXISTS jugadores (
  id_jugador        TEXT    NOT NULL,          -- id de persona en la RFEBM
  temporada         TEXT    NOT NULL,          -- '2026/27'
  orden             INTEGER NOT NULL DEFAULT 0,-- puesto en la temporada: por equipo (de mayor a menor) y apellidos
  apellidos         TEXT    NOT NULL DEFAULT '',
  nombre            TEXT    NOT NULL DEFAULT '',
  fecha_nacimiento  TEXT    NOT NULL DEFAULT '',-- AAAA-MM-DD
  equipos           TEXT    NOT NULL DEFAULT '',-- equipos del club, separados por «; » (con «(invitado)»)
  categoria         TEXT    NOT NULL DEFAULT '',
  otros_equipos     TEXT    NOT NULL DEFAULT '',-- equipos de fuera del club (selecciones…)
  partidos          INTEGER NOT NULL DEFAULT 0,
  goles             INTEGER NOT NULL DEFAULT 0,
  minutos           INTEGER NOT NULL DEFAULT 0,
  amonestaciones    INTEGER NOT NULL DEFAULT 0,
  exclusiones       INTEGER NOT NULL DEFAULT 0,
  descalificaciones INTEGER NOT NULL DEFAULT 0,
  competiciones     TEXT    NOT NULL DEFAULT '',-- «Competición (N p, M g)», separadas por «; »
  temporadas_federado INTEGER NOT NULL DEFAULT 0,
  primera_temporada TEXT    NOT NULL DEFAULT '',-- primera temporada federado, en cualquier club
  foto              TEXT    NOT NULL DEFAULT '',-- URL de la foto en balonmano.isquad.es
  importado         TEXT    NOT NULL DEFAULT '',-- ISO UTC de la carga
  PRIMARY KEY (id_jugador, temporada)
);

-- Equipos del club, temporada a temporada (sección «Equipos»): la ficha de
-- cada equipo en la API abierta de la RFEBM. Sólo datos del equipo
-- (competición, clasificación y partidos); la plantilla sale de la tabla
-- jugadores, unida por temporada y nombre. Se carga con
-- scripts/importar-equipos.py y el panel sólo la lee.
CREATE TABLE IF NOT EXISTS equipos (
  id_equipo     TEXT    NOT NULL,               -- id del equipo en la RFEBM
  temporada     TEXT    NOT NULL,               -- '2026/27'
  orden         INTEGER NOT NULL DEFAULT 0,     -- de mayor a menor categoría
  nombre        TEXT    NOT NULL,               -- el mismo que en jugadores.equipos
  nombre_rfebm  TEXT    NOT NULL DEFAULT '',    -- el de la federación (con el patrocinador)
  categoria     TEXT    NOT NULL DEFAULT '',
  competicion   TEXT    NOT NULL DEFAULT '',    -- la de la clasificación: «Competición - Fase - Grupo»
  estadio       TEXT    NOT NULL DEFAULT '',
  posicion      INTEGER NOT NULL DEFAULT 0,     -- clasificación en esa competición
  puntos        INTEGER NOT NULL DEFAULT 0,
  jugados       INTEGER NOT NULL DEFAULT 0,
  ganados       INTEGER NOT NULL DEFAULT 0,
  empatados     INTEGER NOT NULL DEFAULT 0,
  perdidos      INTEGER NOT NULL DEFAULT 0,
  goles_favor   INTEGER NOT NULL DEFAULT 0,
  goles_contra  INTEGER NOT NULL DEFAULT 0,
  partidos      TEXT    NOT NULL DEFAULT '[]',  -- JSON: todos sus partidos (fecha, rival, resultado…)
  importado     TEXT    NOT NULL DEFAULT '',
  PRIMARY KEY (id_equipo, temporada)
);

-- Contactos sueltos para campañas que no son abonados de ninguna temporada
-- (lista «Otros»): por ejemplo, quien empezó el alta en Cluber sin llegar a
-- pagar. Siguen la misma regla que los abonados: sólo reciben campañas si
-- aceptaron comunicaciones, y una baja les llega igual.
CREATE TABLE IF NOT EXISTS contactos (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  lista          TEXT    NOT NULL DEFAULT 'otros',
  nombre         TEXT    NOT NULL DEFAULT '',
  email          TEXT    NOT NULL,             -- en minúsculas
  comunicaciones TEXT    NOT NULL DEFAULT 'No',-- Sí / No
  origen         TEXT    NOT NULL DEFAULT '',  -- de dónde salió el contacto
  creado         TEXT    NOT NULL              -- ISO UTC
);

CREATE UNIQUE INDEX IF NOT EXISTS contactos_lista_email ON contactos (lista, email);

-- Campañas de correo del área privada. Un borrador se puede editar; al
-- programarla o enviarla queda fijada. Los contadores se guardan al terminar
-- el envío para que el historial no tenga que recalcularlos.
CREATE TABLE IF NOT EXISTS campanas (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  creada         TEXT    NOT NULL,             -- ISO 8601 UTC
  autor          TEXT    NOT NULL DEFAULT '',  -- correo de quien la creó (Access)
  asunto         TEXT    NOT NULL DEFAULT '',
  texto          TEXT    NOT NULL DEFAULT '',  -- con **negrita** y [enlaces](https://…)
  imagen         TEXT    NOT NULL DEFAULT '',  -- clave de la imagen en R2
  boton_texto    TEXT    NOT NULL DEFAULT '',
  boton_url      TEXT    NOT NULL DEFAULT '',
  listas         TEXT    NOT NULL DEFAULT '[]',-- JSON: ["actuales","anteriores"]
  estado         TEXT    NOT NULL DEFAULT 'borrador', -- borrador | programada | enviando | enviada | error
  programada     TEXT,                         -- ISO UTC, si está programada
  enviada        TEXT,                         -- ISO UTC, al terminar el envío
  destinatarios  INTEGER NOT NULL DEFAULT 0,
  enviados       INTEGER NOT NULL DEFAULT 0,
  fallidos       INTEGER NOT NULL DEFAULT 0,
  error          TEXT,
  adjunto_url    TEXT    NOT NULL DEFAULT '',  -- dirección pública del adjunto (web del club o /adjuntos/ de R2)
  adjunto_nombre TEXT    NOT NULL DEFAULT '',  -- nombre con el que llega el archivo
  actualizada    TEXT                          -- ISO UTC: última tanda de una campaña con adjunto
);
-- Si la tabla ya existía (21/12/2026):
--   ALTER TABLE campanas ADD COLUMN adjunto_url TEXT NOT NULL DEFAULT '';
--   ALTER TABLE campanas ADD COLUMN adjunto_nombre TEXT NOT NULL DEFAULT '';
--   ALTER TABLE campanas ADD COLUMN actualizada TEXT;

-- Un registro por persona y campaña: a quién salió y si Resend lo aceptó.
CREATE TABLE IF NOT EXISTS campana_envios (
  campana_id  INTEGER NOT NULL,
  email       TEXT    NOT NULL,
  estado      TEXT    NOT NULL,                -- enviado | fallido; con adjunto, antes: pendiente | en curso; omitido si se dio de baja entretanto
  resend_id   TEXT,
  PRIMARY KEY (campana_id, email)
);

-- Bajas pedidas desde el enlace de los correos. Además de apagar la casilla
-- de comunicaciones, se guardan aquí: así una reimportación de Cluber con
-- datos viejos no puede volver a dar de alta a quien pidió la baja.
CREATE TABLE IF NOT EXISTS bajas (
  email       TEXT    NOT NULL,                -- en minúsculas
  fecha       TEXT    NOT NULL,                -- ISO UTC
  campana_id  INTEGER
);

CREATE INDEX IF NOT EXISTS bajas_email ON bajas (email);

-- Control de abuso. Se guarda un HASH de la IP, no la IP: sirve para contar
-- intentos sin conservar un dato personal identificable, y las filas se
-- borran solas al cabo de una hora.
CREATE TABLE IF NOT EXISTS limites (
  ip_hash TEXT NOT NULL,
  ruta    TEXT NOT NULL,
  ts      INTEGER NOT NULL          -- epoch en segundos
);

CREATE INDEX IF NOT EXISTS limites_busqueda ON limites (ruta, ip_hash, ts);

-- Datos de la liga para la web pública (balonmanovetusta.com/api). Una fila
-- por temporada con los JSON calculados, las actas ya leídas y los
-- pabellones, para no volver a pedirlos a la federación. Ver api.js.
CREATE TABLE IF NOT EXISTS liga_cache (
  clave       TEXT PRIMARY KEY,              -- «liga:2627»
  json        TEXT NOT NULL,
  actualizado TEXT NOT NULL                  -- ISO UTC del último intento
);
