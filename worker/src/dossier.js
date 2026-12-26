/**
 * Dossiers del club: los PDF que se envían a empresas, clubes, instituciones y
 * colegios. Están en la web pública (carpeta dossier/ del repositorio), cada
 * uno con una dirección fija para compartirla, y salen en el Inicio del panel
 * con su portada como vista previa (dossier/portadas/<id>.jpg).
 *
 * Hay una sola copia de cada uno, la de la web: se cambia con
 * scripts/dossier.mjs y un push, sin desplegar el Worker. Campañas los ofrece
 * como adjuntos (src/campanas.js) y los adjunta desde esa misma dirección.
 *
 * El panel abre el PDF en su dirección pública. Para descargarlo y para la
 * portada pasa por aquí: un enlace a otro dominio no puede forzar la
 * descarga, y así la portada sale siempre recién leída de la web, no de la
 * caché del navegador.
 */

export const WEB_DOSSIERS = 'https://balonmanovetusta.com/dossier/';

/**
 * Los dossiers que hay, en el orden en que salen en el panel. «titulo» es el
 * nombre completo (Campañas, avisos); «nombre», el corto de la tarjeta del
 * Inicio, que ya va bajo el encabezado «Dossiers».
 */
export const DOSSIERS = [
  { id: 'patrocinio', titulo: 'Dossier Patrocinadores', nombre: 'Patrocinadores', archivo: 'Dossier-BM-Vetusta.pdf' },
  { id: 'torneo', titulo: 'Dossier IV Torneo', nombre: 'Torneo 2027', archivo: 'Dossier-IV-Torneo-BM-Vetusta-2027.pdf' },
  { id: 'institucional', titulo: 'Dossier Institucional', nombre: 'Institucional', archivo: 'Dossier-Institucional-BM-Vetusta.pdf' },
  { id: 'escuelas', titulo: 'Dossier Escuelas', nombre: 'Escuelas', archivo: 'Dossier-Escuelas-BM-Vetusta.pdf' },
];

export const urlDossier = (d) => WEB_DOSSIERS + d.archivo;
const urlPortada = (d) => WEB_DOSSIERS + 'portadas/' + d.id + '.jpg';

/**
 * Direcciones públicas de antes → dossier. Quien tenga el enlace viejo llega
 * al de ahora. Cada una necesita su ruta en wrangler.toml: el resto de
 * balonmanovetusta.com no pasa por el Worker.
 */
const ANTIGUOS = {
  '/dossier/Dossier-BM-Vetusta-2026-2027.pdf': 'patrocinio',
};

export function redireccionDossier(url) {
  const d = DOSSIERS.find((x) => x.id === ANTIGUOS[url.pathname]);
  return d ? Response.redirect(urlDossier(d), 301) : null;
}

const CAB = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
};
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CAB } });
const falta = (que) =>
  new Response(que + ' no está en la web (balonmanovetusta.com/dossier/). Se pone con worker/scripts/dossier.mjs.', {
    status: 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', ...CAB },
  });

export async function rutasDossier(request, url) {
  if (request.method !== 'GET') return null;

  // Lo que el panel necesita para pintar las tarjetas.
  if (url.pathname === '/admin/dossiers') {
    return json({ ok: true, dossiers: DOSSIERS.map((d) => ({ id: d.id, titulo: d.titulo, nombre: d.nombre, url: urlDossier(d) })) });
  }

  // /admin/dossier/<id> (ver), ?descargar=1 (descargar) y /portada (la imagen).
  // /admin/dossier a secas es el de patrocinio: era la dirección de antes.
  const m = /^\/admin\/dossier(?:\/([a-z]+))?(\/portada)?$/.exec(url.pathname);
  if (!m) return null;
  const d = DOSSIERS.find((x) => x.id === (m[1] || 'patrocinio'));
  if (!d) return null;
  const portada = Boolean(m[2]);
  const descargar = !portada && url.searchParams.has('descargar');
  if (!portada && !descargar) return Response.redirect(urlDossier(d), 302);

  const r = await fetch(portada ? urlPortada(d) : urlDossier(d));
  if (r.status !== 200 || !r.body) {
    if (r.body) await r.body.cancel();
    return falta(portada ? 'La portada del ' + d.titulo : 'El ' + d.titulo);
  }
  return new Response(r.body, {
    headers: portada
      ? { 'Content-Type': 'image/jpeg', ...CAB }
      : { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${d.archivo}"`, ...CAB },
  });
}
