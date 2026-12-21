/**
 * Clubes a los que invitar al Torneo: la lista que sale de la RFEBM, de las
 * webs de los clubes y de la base de datos antigua del club.
 *
 * Sólo existe tras Cloudflare Access, como el resto del panel. Los datos se
 * cargan con scripts/importar-clubes.py y no están en el repositorio: muchos
 * correos y teléfonos son de personas. Desde el panel sólo se cambian el
 * estado del contacto y las notas. Desde el 21/12/2026 también es una lista
 * de Campañas («Clubes candidatos al Torneo», ver campanas.js): el primer
 * correo de cada club, nunca los descartados, por segmentos de estado.
 */

const CAB = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: CAB });
const texto = (v, max) => String(v == null ? '' : v).trim().slice(0, max);

export const ESTADOS_CLUB = ['', 'contactado', 'interesado', 'inscrito', 'descartado'];

async function leer(request) {
  try { return await request.json(); } catch { return {}; }
}

export async function rutasClubes(request, env, url, correo) {
  const p = url.pathname;

  if (p === '/admin/clubes' && request.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM clubes_torneo ORDER BY club').all();
    return json({ ok: true, clubes: results || [] });
  }

  const m = /^\/admin\/clubes\/(\d+)$/.exec(p);
  if (m && request.method === 'POST') {
    const b = await leer(request);
    const estado = texto(b.estado, 20);
    if (!ESTADOS_CLUB.includes(estado)) return json({ ok: false, error: 'Estado desconocido.' }, 400);
    const notas = texto(b.notas, 4000);
    const ahora = new Date().toISOString();
    // Sólo se guarda si nadie lo ha cambiado desde que se abrió: si dos
    // personas lo editan a la vez, la segunda no pisa a la primera sin verlo.
    const r = await env.DB.prepare(
      `UPDATE clubes_torneo SET estado = ?, notas = ?, actualizado = ?, actualizado_por = ?
        WHERE id = ? AND actualizado = ?`
    ).bind(estado, notas, ahora, correo || '', +m[1], texto(b.actualizado, 40)).run();
    if (!r.meta.changes) {
      return json({ ok: false, error: 'Alguien lo ha cambiado mientras lo tenías abierto. Recarga y vuelve a intentarlo.' }, 409);
    }
    const { results } = await env.DB.prepare('SELECT * FROM clubes_torneo WHERE id = ?').bind(+m[1]).all();
    return json({ ok: true, club: results[0] });
  }

  return null;
}
