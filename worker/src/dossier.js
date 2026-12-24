/**
 * Dossiers del club: los PDF que se envían a empresas, instituciones y
 * colegios. Salen en el Inicio del panel, con su portada como vista previa.
 *
 * Sólo existen tras Cloudflare Access. Los PDF no están en el repositorio:
 * scripts/dossier.mjs los deja en worker/privado/ (que git ignora) y suben con
 * `wrangler deploy` como recursos del Worker. Nunca se sirven solos:
 * `run_worker_first` (wrangler.toml) hace que toda petición pase antes por
 * este código, y sólo estas rutas del panel los entregan.
 *
 * Cada dossier tiene un índice (dossier-<id>.json), el PDF en trozos
 * (dossier-<id>.pdf.aa, .ab…) y, si se pudo sacar, la portada
 * (dossier-<id>.jpg). Van en trozos porque Cloudflare no admite recursos de
 * más de 25 MiB; aquí se sirven uno detrás de otro, sin cargar el PDF en
 * memoria.
 */

/** Los dossiers que hay, en el orden en que salen en el panel. */
export const DOSSIERS = [
  { id: 'patrocinio', titulo: 'Dossier Patrocinadores' },
  { id: 'institucional', titulo: 'Dossier Institucional' },
  { id: 'escuelas', titulo: 'Dossier Escuelas' },
];

const BASE = 'https://assets.local/';
const CAB = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
};
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CAB } });
const falta = (que = 'El dossier') =>
  new Response(que + ' no está subido. Se prepara con worker/scripts/dossier.mjs y sube al desplegar.', {
    status: 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', ...CAB },
  });

/** El índice que escribe scripts/dossier.mjs para un dossier, o null si no está. */
async function indice(env, id) {
  if (!env.ASSETS) return null;
  try {
    const r = await env.ASSETS.fetch(new Request(BASE + 'dossier-' + id + '.json'));
    if (r.status !== 200) return null;
    const i = await r.json();
    const trozo = new RegExp('^dossier-' + id + '\\.pdf\\.[a-z]{2}$');
    const partes = Array.isArray(i.partes) ? i.partes : [];
    if (!partes.length || !partes.every((p) => trozo.test(p))) return null;
    if (!Number.isInteger(i.bytes) || i.bytes <= 0) return null;
    return {
      archivo: String(i.archivo || '').replace(/[^A-Za-z0-9._-]/g, '') || 'Dossier.pdf',
      bytes: i.bytes,
      partes,
      fecha: String(i.fecha || ''),
      portada: i.portada === 'dossier-' + id + '.jpg',
    };
  } catch {
    return null;
  }
}

/** El PDF entero, trozo a trozo. */
async function servirPdf(env, ctx, i, descargar) {
  // El primer trozo se pide antes de responder: si falta, que sea un 404 y
  // no un PDF a medias.
  const primero = await env.ASSETS.fetch(new Request(BASE + i.partes[0]));
  if (primero.status !== 200 || !primero.body) return falta();

  const { readable, writable } = new FixedLengthStream(i.bytes);
  const envio = (async () => {
    await primero.body.pipeTo(writable, { preventClose: true });
    for (const parte of i.partes.slice(1)) {
      const r = await env.ASSETS.fetch(new Request(BASE + parte));
      if (r.status !== 200 || !r.body) throw new Error('falta ' + parte);
      await r.body.pipeTo(writable, { preventClose: true });
    }
    await writable.close();
  })().catch((e) => writable.abort(e).catch(() => {}));
  ctx.waitUntil(envio);

  return new Response(readable, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${descargar ? 'attachment' : 'inline'}; filename="${i.archivo}"`,
      ...CAB,
    },
  });
}

export async function rutasDossier(request, env, ctx, url) {
  if (request.method !== 'GET') return null;

  // Lo que el panel necesita para pintar las tarjetas: qué dossiers hay subidos,
  // de cuándo, cuánto pesan y si tienen portada.
  if (url.pathname === '/admin/dossiers') {
    const lista = await Promise.all(DOSSIERS.map(async (d) => {
      const i = await indice(env, d.id);
      return i
        ? { id: d.id, titulo: d.titulo, archivo: i.archivo, bytes: i.bytes, fecha: i.fecha, portada: i.portada }
        : { id: d.id, titulo: d.titulo, archivo: null };
    }));
    return json({ ok: true, dossiers: lista });
  }

  // /admin/dossier/<id> (el PDF) y /admin/dossier/<id>/portada (la imagen).
  // /admin/dossier a secas es el de patrocinio: era la dirección de antes.
  const m = /^\/admin\/dossier(?:\/([a-z]+))?(\/portada)?$/.exec(url.pathname);
  if (!m) return null;
  const d = DOSSIERS.find((x) => x.id === (m[1] || 'patrocinio'));
  if (!d) return null;
  const i = await indice(env, d.id);
  if (!i) return falta();

  if (m[2]) {
    if (!i.portada) return falta('La portada');
    const r = await env.ASSETS.fetch(new Request(BASE + 'dossier-' + d.id + '.jpg'));
    if (r.status !== 200 || !r.body) return falta('La portada');
    return new Response(r.body, { headers: { 'Content-Type': 'image/jpeg', ...CAB } });
  }
  return servirPdf(env, ctx, i, url.searchParams.has('descargar'));
}
