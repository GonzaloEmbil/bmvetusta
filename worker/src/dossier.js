/**
 * Dossier de patrocinio: el PDF que se envía a las empresas.
 *
 * Sólo existe tras Cloudflare Access, en la sección «Patrocinadores» del
 * panel. El PDF no está en el repositorio: scripts/dossier.mjs lo deja en
 * worker/privado/ (que git ignora) y sube con `wrangler deploy` como recurso
 * del Worker. Nunca se sirve solo: `run_worker_first` (wrangler.toml) hace
 * que toda petición pase antes por este código, y sólo estas dos rutas del
 * panel lo entregan.
 *
 * Va en trozos porque Cloudflare no admite recursos de más de 25 MiB; aquí
 * se sirven uno detrás de otro, sin cargar el PDF en memoria.
 */

const BASE = 'https://assets.local/';
const CAB = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
};
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CAB } });
const falta = () =>
  new Response('El dossier no está subido. Se prepara con worker/scripts/dossier.mjs y sube al desplegar.', {
    status: 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', ...CAB },
  });

/** El índice que escribe scripts/dossier.mjs, o null si no hay dossier. */
async function indice(env) {
  if (!env.ASSETS) return null;
  try {
    const r = await env.ASSETS.fetch(new Request(BASE + 'dossier.json'));
    if (r.status !== 200) return null;
    const i = await r.json();
    const partes = Array.isArray(i.partes) ? i.partes : [];
    if (!partes.length || !partes.every((p) => /^dossier\.pdf\.[a-z]{2}$/.test(p))) return null;
    if (!Number.isInteger(i.bytes) || i.bytes <= 0) return null;
    return {
      archivo: String(i.archivo || '').replace(/[^A-Za-z0-9._-]/g, '') || 'Dossier.pdf',
      bytes: i.bytes,
      partes,
      fecha: String(i.fecha || ''),
    };
  } catch {
    return null;
  }
}

export async function rutasDossier(request, env, ctx, url) {
  if (request.method !== 'GET') return null;

  // Lo que el panel necesita para pintar los botones: si hay dossier y de cuándo.
  if (url.pathname === '/admin/dossier/info') {
    const i = await indice(env);
    return json({ ok: true, dossier: i ? { archivo: i.archivo, bytes: i.bytes, fecha: i.fecha } : null });
  }

  if (url.pathname === '/admin/dossier') {
    const i = await indice(env);
    if (!i) return falta();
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

    const modo = url.searchParams.has('descargar') ? 'attachment' : 'inline';
    return new Response(readable, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${modo}; filename="${i.archivo}"`,
        ...CAB,
      },
    });
  }

  return null;
}
