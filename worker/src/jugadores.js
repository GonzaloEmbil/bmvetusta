/**
 * Jugadores y equipos del club, temporada a temporada: la plantilla de cada
 * equipo, la ficha de cada jugador y la de cada equipo (competición,
 * clasificación y partidos) en la API abierta de la RFEBM.
 *
 * Sólo existe tras Cloudflare Access, como el resto del panel. La mayoría son
 * menores: los datos se cargan con scripts/importar-jugadores.py y no están
 * en el repositorio. El panel sólo los lee.
 */

const CAB = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: CAB });

export async function rutasJugadores(request, env, url) {
  if (url.pathname === '/admin/jugadores' && request.method === 'GET') {
    const { results } = await env.DB.prepare(
      `SELECT id_jugador, temporada, orden, apellidos, nombre, fecha_nacimiento, equipos, categoria,
              otros_equipos, partidos, goles, minutos, amonestaciones, exclusiones, descalificaciones,
              competiciones, temporadas_federado, primera_temporada, foto
         FROM jugadores ORDER BY temporada DESC, orden`
    ).all();
    return json({ ok: true, jugadores: results || [] });
  }
  // Equipos: si la tabla aún no se ha cargado, el panel se arregla con los
  // jugadores (nombre, categoría y plantilla, sin partidos).
  if (url.pathname === '/admin/equipos' && request.method === 'GET') {
    try {
      const { results } = await env.DB.prepare(
        `SELECT id_equipo, temporada, orden, nombre, nombre_rfebm, categoria, competicion, estadio, posicion, puntos,
                jugados, ganados, empatados, perdidos, goles_favor, goles_contra, partidos
           FROM equipos ORDER BY temporada DESC, orden`
      ).all();
      return json({ ok: true, equipos: results || [] });
    } catch (err) {
      if (/no such table/i.test(String(err && err.message))) return json({ ok: true, equipos: [] });
      throw err;
    }
  }
  return null;
}
