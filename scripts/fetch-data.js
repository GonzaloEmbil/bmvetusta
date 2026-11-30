#!/usr/bin/env node

/**
 * fetch-data.js — Fetches league data from the RFEBM API and generates
 * static JSON files consumed by the BM Vetusta website.
 *
 * Usage:  node scripts/fetch-data.js
 * Requires: Node 18+ (uses native fetch)
 *
 * The processing (standings with tiebreakers, scorers, results, next match)
 * lives in worker/src/liga.js, shared with the Cloudflare Worker that serves
 * the same JSON live at balonmanovetusta.com/api. The files written here are
 * the static fallback the website uses when the Worker can't be reached, so
 * both must produce identical output — hence one implementation.
 */

const fs = require('fs');
const path = require('path');

// ── Constants ────────────────────────────────────────────────────────────────

const BASE_URL = 'https://balonmano.isquad.es';

// Administrative corrections that the raw match data doesn't reflect
// (e.g. federative point deductions). Keyed by season code; merged onto
// the computed historia row. 2024/25: −4 pts sanction left Vetusta 6th/34
// despite an 18-2-8 record (which arithmetically is 38).
const HISTORIA_OVERRIDES = {
  '2425': { pos: 6, puntos: 34 },
};

const HEADERS = {
  'Content-Type': 'application/x-www-form-urlencoded; charset=utf-8',
  'Connection': 'keep-alive',
  'Accept': 'application/json',
  'User-Agent': '6&"7*/5*&,?"->(1483>%1*!("%* 0\'\'>8.38-"?",("2#,!$(1>:64?"?,#?*=\'")*2" =.70IOS',
  'Accept-Language': 'es-ES;q=1.0, en-ES;q=0.9',
};

const DATA_DIR = path.join(__dirname, '..', 'data');

// Shared processing module (ESM); loaded in main() since this file is CJS.
let liga;

// ── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiPost(endpoint, body) {
  const url = `${BASE_URL}${endpoint}`;
  const params = new URLSearchParams(body);

  const res = await fetch(url, {
    method: 'POST',
    headers: HEADERS,
    body: params.toString(),
  });

  if (!res.ok) {
    throw new Error(`API ${endpoint} returned ${res.status}: ${res.statusText}`);
  }

  return res.json();
}

// ── Data fetching ────────────────────────────────────────────────────────────

async function fetchCalendar(grupo) {
  console.log(`📅 Fetching calendar (grupo ${grupo}) …`);
  const data = await apiPost('/ws/calendario', { id_grupo: grupo });
  // Response: { status: "OK", calendarios: [...] }
  const matches = data.calendarios || [];
  console.log(`   → ${matches.length} matches received`);
  return matches;
}

async function fetchActa(grupo, matchId) {
  const data = await apiPost('/ws/acta', {
    id_grupo: grupo,
    id_partido: String(matchId),
  });
  // Response: { status: "OK", acta: { goles: [...], jugadores: [...], ... } }
  return data.acta || null;
}

async function fetchTrajectory(teamId, temporada = liga.TEMPORADA_ACTUAL) {
  const data = await apiPost('/ws/equipo', { id_equipo: String(teamId), id_temporada: temporada });
  // Response: { status: "OK", equipo: { nombre, trayectoria: [...] } }
  return (data.equipo && data.equipo.trayectoria) || [];
}

// Venues one after another with a short pause, like the match reports.
const stadiumCache = {};
async function fetchStadiumSuave(stadiumId) {
  if (!stadiumCache[stadiumId]) {
    await sleep(500);
    stadiumCache[stadiumId] = await fetchStadium(stadiumId);
  }
  return stadiumCache[stadiumId];
}

async function fetchStadium(stadiumId) {
  console.log(`   🏟️  Fetching stadium ${stadiumId} …`);
  const data = await apiPost('/ws/estadio', {
    id_estadio: String(stadiumId),
  });
  // Response: { status: "OK", estadio: { nombre_estadio, direccion, ... } }
  return data.estadio || null;
}

/**
 * Build data/historia.json — season-by-season stats for Vetusta.
 *
 * The 2ª Nacional era (2012/13–2020/21) predates the data we can fetch,
 * so those rows stay hardcoded. The Primera Nacional era (2021/22 →
 * current) is derived from each season's already-generated
 * data/<code>/clasificacion.json (so the History table and the season
 * selector always agree and the Art. 152 tiebreakers are applied once),
 * with HISTORIA_OVERRIDES layered on top for administrative corrections.
 */
function buildHistoria(currentMatches) {
  // 2ª Nacional era — not available through our group IDs, kept static.
  const olderSeasons = [
    { temporada: '2012/2013', division: '2ª Nacional', fase: 'Liga Regular', pos: 6, equipos: 10, PJ: 10, PG: 1, PE: 0, PP: 9, puntos: 2, GF: 225, GC: 278, DIF: -53, en_curso: false },
    { temporada: '2013/2014', division: '2ª Nacional', fase: 'Liga Regular', pos: 8, equipos: 10, PJ: 18, PG: 6, PE: 0, PP: 12, puntos: 12, GF: 444, GC: 494, DIF: -50, en_curso: false },
    { temporada: '2014/2015', division: '2ª Nacional', fase: 'Liga Regular', pos: 5, equipos: 8, PJ: 14, PG: 6, PE: 1, PP: 7, puntos: 13, GF: 314, GC: 331, DIF: -17, en_curso: false },
    { temporada: '2015/2016', division: '2ª Nacional', fase: 'Liga Regular', pos: 3, equipos: 8, PJ: 18, PG: 11, PE: 2, PP: 5, puntos: 24, GF: 398, GC: 376, DIF: 22, en_curso: false },
    { temporada: '2016/2017', division: '2ª Nacional', fase: 'Liga Regular', pos: 3, equipos: 8, PJ: 21, PG: 15, PE: 1, PP: 5, puntos: 31, GF: 543, GC: 457, DIF: 86, en_curso: false },
    { temporada: '2017/2018', division: '2ª Nacional', fase: 'Liga Regular', pos: 2, equipos: 9, PJ: 16, PG: 12, PE: 2, PP: 2, puntos: 26, GF: 460, GC: 332, DIF: 128, en_curso: false, sub: true },
    { temporada: '2017/2018', division: '2ª Nacional', fase: 'Fase Final Asturias', pos: 2, equipos: 4, PJ: 3, PG: 1, PE: 1, PP: 1, puntos: 3, GF: 65, GC: 67, DIF: -2, en_curso: false, sub: true },
    { temporada: '2018/2019', division: '2ª Nacional', fase: 'Liga Regular', pos: 7, equipos: 8, PJ: 14, PG: 3, PE: 2, PP: 9, puntos: 8, GF: 284, GC: 334, DIF: -50, en_curso: false },
    { temporada: '2019/2020', division: '2ª Nacional', fase: 'Liga Regular', pos: 2, equipos: 8, PJ: 11, PG: 9, PE: 0, PP: 2, puntos: 18, GF: 289, GC: 231, DIF: 58, en_curso: false },
    { temporada: '2020/2021', division: '2ª Nacional', fase: 'Liga Regular', pos: 1, equipos: 4, PJ: 10, PG: 8, PE: 0, PP: 2, puntos: 16, GF: 293, GC: 219, DIF: 74, en_curso: false, sub: true },
    { temporada: '2020/2021', division: '2ª Nacional', fase: 'Fase de Ascenso', pos: 1, equipos: 4, PJ: 3, PG: 2, PE: 0, PP: 1, puntos: 4, GF: 63, GC: 61, DIF: 2, en_curso: false, sub: true, ascenso: true },
  ];

  // Whether the current season still has pending Vetusta matches.
  const currentHasPending = (currentMatches || []).some(
    (m) => (m.estado_partido || '').toLowerCase() !== 'finalizado' && liga.matchHasVetusta(m)
  );

  // Primera Nacional era — derived from each season's clasificacion.json.
  const primeraSeasons = [];
  for (const s of liga.TEMPORADAS) {
    const file = path.join(DATA_DIR, s.code, 'clasificacion.json');
    let clasif;
    try {
      clasif = JSON.parse(fs.readFileSync(file, 'utf-8'));
    } catch (err) {
      console.warn(`   ⚠ historia: falta ${s.code}/clasificacion.json — se omite`);
      continue;
    }
    const v = clasif.find((t) => t.es_vetusta);
    if (!v) continue;
    // Skip seasons that haven't started yet (no matches played) so an
    // all-zeros row doesn't appear in the history table.
    if (!v.PJ) continue;

    const row = {
      temporada: s.label,
      division: '1ª Nacional',
      fase: 'Liga Regular',
      pos: v.posicion,
      equipos: clasif.length,
      PJ: v.PJ, PG: v.PG, PE: v.PE, PP: v.PP,
      puntos: v.puntos,
      GF: v.GF, GC: v.GC, DIF: v.DIF,
      en_curso: s.code === liga.TEMPORADA_ACTUAL ? currentHasPending : false,
    };
    if (HISTORIA_OVERRIDES[s.code]) Object.assign(row, HISTORIA_OVERRIDES[s.code]);
    primeraSeasons.push(row);
  }

  return [...olderSeasons, ...primeraSeasons];
}

// ── Main ─────────────────────────────────────────────────────────────────────

function writeJson(dir, name, data) {
  fs.writeFileSync(path.join(dir, name), JSON.stringify(data, null, 2), 'utf-8');
}

/**
 * Fetch the match reports (actas) of every finished Vetusta match of a
 * group whose acta has been uploaded. Used to build the scorers list.
 */
async function fetchVetustaActas(matches, grupo, teamId) {
  const finishedWithActa = liga.matchesWithActa(matches, teamId);
  console.log(`   📝 ${finishedWithActa.length} actas de partidos del Vetusta …`);

  const actas = [];
  for (let i = 0; i < finishedWithActa.length; i++) {
    const m = finishedWithActa[i];
    try {
      const acta = await fetchActa(grupo, m.id);
      actas.push({ matchId: m.id, acta });
    } catch (err) {
      console.warn(`   ⚠ acta ${m.id}: ${err.message}`);
    }
    if (i < finishedWithActa.length - 1) await sleep(1000);
  }
  return actas;
}

/**
 * Generate the per-season data files under data/<code>/. The current
 * season additionally writes calendario.json and drives the global
 * historia.json + proximo-partido.json (banner shared across pages).
 */
async function buildSeason(season, isCurrent) {
  console.log(`\n=== Temporada ${season.label} (grupo ${season.grupo})${isCurrent ? ' · ACTUAL' : ''} ===`);

  const matches = await fetchCalendar(season.grupo);
  if (!matches || matches.length === 0) {
    throw new Error(`Sin partidos para ${season.label} (grupo ${season.grupo})`);
  }
  const actas = await fetchVetustaActas(matches, season.grupo);

  const clasificacion = liga.buildClasificacion(matches);
  const resultados = liga.buildResultados(matches);
  const goleadores = liga.buildGoleadores(actas);

  const dir = path.join(DATA_DIR, season.code);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  writeJson(dir, 'clasificacion.json', clasificacion);
  writeJson(dir, 'resultados.json', resultados);
  writeJson(dir, 'goleadores.json', goleadores);

  if (isCurrent) {
    const calendario = await liga.conSedes(liga.buildCalendario(matches), fetchStadiumSuave);
    writeJson(dir, 'calendario.json', calendario);

    const historia = buildHistoria(matches);
    const proximoPartido = await liga.buildProximoPartido(matches, fetchStadium);
    writeJson(DATA_DIR, 'historia.json', historia);
    writeJson(DATA_DIR, 'proximo-partido.json', proximoPartido);

    console.log(`   → ${clasificacion.length} equipos · ${resultados.length} resultados · ${goleadores.length} goleadores · ${calendario.length} próximos · próximo-partido: ${proximoPartido ? 'sí' : 'no'}`);
    const grupo = liga.TEMPORADAS.find((t) => t.code === season.code).grupo;
    return {
      grupos: [liga.grupoPrimera(grupo)],
      grupo,
      clasificacion, resultados, calendario, goleadores,
      'proximo-partido': proximoPartido,
    };
  } else {
    console.log(`   → ${clasificacion.length} equipos · ${resultados.length} resultados · ${goleadores.length} goleadores`);
  }
  return null;
}

/**
 * data/<code>/copa.json — the first team's Copa Principado matches of a
 * season and its scorers, from the match reports. The cup is played in
 * August and September, before the league, so a season's file is final
 * once the cup is over; it is (re)built for the current season on every
 * run and for a past season only when missing (or with --backfill).
 */
async function buildCopa(season) {
  console.log(`\n=== Copa Principado ${season.label} ===`);
  const trayectoria = await fetchTrajectory(liga.TEAM_ID, season.code);
  const partidos = trayectoria.filter((m) => /COPA PRINCIPADO/i.test(m.nombre_competicion || ''));
  const actas = [];
  for (const m of partidos) {
    if ((m.estado_partido || '').toLowerCase() !== 'finalizado' || String(m.acta_subida) !== '1') continue;
    await sleep(1000);
    try {
      actas.push({ matchId: m.id, acta: await fetchActa(m.id_grupo, m.id) });
    } catch (err) {
      console.warn(`   ⚠ acta ${m.id}: ${err.message}`);
    }
  }
  const salida = {
    temporada: season.label,
    partidos: partidos.map((m) => ({
      id: m.id, fecha: m.fecha, fase: m.nombre_competicion,
      local: m.nombre_local, visitante: m.nombre_visitante,
      resultado: m.resultado_local === null || m.resultado_local === '' ? null : `${m.resultado_local}-${m.resultado_visitante}`,
    })),
    goleadores: liga.buildGoleadores(actas),
  };
  writeJson(path.join(DATA_DIR, season.code), 'copa.json', salida);
  console.log(`   → ${partidos.length} partidos · ${actas.length} actas · ${salida.goleadores.length} goleadores`);
  await sleep(1000);
}

// «FERNANDEZ OLMEDO , ENRIQUE» y «FERNANDEZ OLMEDO, ENRIQUE» son la misma
// persona: la clave quita los espacios sobrantes.
const claveJugador = (nombre) => String(nombre || '').replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim().toUpperCase();

/**
 * data/historia-goleadores.json — the club's all-time scorers in Primera
 * Nacional and in the Copa Principado, summed over the seasons' files.
 * The Primera list leaves the current season out: the Historia page adds
 * it from the Worker's live scorers (static file as fallback), so the
 * ranking moves with every match without waiting for this script.
 */
function buildHistoriaGoleadores() {
  const sumar = (acumulado, lista, temporada) => {
    for (const p of lista || []) {
      const k = claveJugador(p.nombre);
      const e = acumulado[k] || (acumulado[k] = { nombre: k, goles: 0, partidos: 0, temporadas: [], foto: null });
      e.goles += p.goles || 0;
      e.partidos += p.partidos || 0;
      if (!e.temporadas.includes(temporada)) e.temporadas.push(temporada);
      if (p.foto) e.foto = p.foto;   // la más reciente
    }
  };
  const leer = (code, name) => {
    try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, code, name), 'utf-8')); } catch (err) { return null; }
  };
  const ordenar = (acumulado) => Object.values(acumulado).sort((a, b) => b.goles - a.goles || a.partidos - b.partidos || a.nombre.localeCompare(b.nombre));

  const primera = {}, copa = {};
  const primeraDesde = [], copaDesde = [];
  for (const s of liga.TEMPORADAS) {
    if (s.code !== liga.TEMPORADA_ACTUAL) {
      const g = leer(s.code, 'goleadores.json');
      if (g && g.length) { sumar(primera, g, s.label); primeraDesde.push(s.label); }
    }
    const c = leer(s.code, 'copa.json');
    if (c && c.goleadores && c.goleadores.length) { sumar(copa, c.goleadores, s.label); copaDesde.push(s.label); }
  }
  const actual = liga.TEMPORADAS.find((t) => t.code === liga.TEMPORADA_ACTUAL);
  const salida = {
    actual: { code: actual.code, label: actual.label },
    primera: { desde: primeraDesde[0] || null, goleadores: ordenar(primera) },
    copa: { desde: copaDesde[0] || null, hasta: copaDesde[copaDesde.length - 1] || null, goleadores: ordenar(copa) },
  };
  writeJson(DATA_DIR, 'historia-goleadores.json', salida);
  console.log(`\n=== Goleadores históricos: ${salida.primera.goleadores.length} en Primera (sin la temporada actual) · ${salida.copa.goleadores.length} en Copa ===`);
}

/**
 * data/<current>/equipos/<id>.json — the fallback for the public site's
 * category section (one file per club team shown on the website, the first
 * team included), in the same shape the Worker serves at
 * /api/equipo/<season>/<id>.json: the team's league groups (phases) and the
 * standings, results and upcoming matches of the current one.
 */
async function buildEquipos(firstTeam) {
  const dir = path.join(DATA_DIR, liga.TEMPORADA_ACTUAL, 'equipos');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const equipos = liga.EQUIPOS.filter((e) => e.web).map((e) => ({ id: e.id, nombre: e.nombre }));

  for (const e of liga.EQUIPOS) {
    if (!e.web) continue;
    console.log(`\n=== ${e.nombre} (${e.id}) ===`);
    let salida;
    if (e.id === liga.TEAM_ID) {
      salida = firstTeam;
    } else {
      const trayectoria = await fetchTrajectory(e.id);
      const grupos = liga.gruposDeLiga(trayectoria);
      const actual = grupos.find((g) => g.actual);
      if (!actual) {
        console.log('   → sin competición de liga todavía');
        salida = { grupos: [], grupo: null, clasificacion: [], resultados: [], calendario: [] };
      } else {
        await sleep(1000);
        const matches = await fetchCalendar(actual.id);
        salida = {
          grupos,
          grupo: actual.id,
          clasificacion: liga.buildClasificacion(matches, e.id),
          resultados: liga.buildResultados(matches, e.id),
          calendario: await liga.conSedes(liga.buildCalendario(matches, e.id), fetchStadiumSuave),
        };
        // Scorers only for the senior teams flagged in EQUIPOS.
        if (e.goleadores) salida.goleadores = liga.buildGoleadores(await fetchVetustaActas(matches, actual.id, e.id), e.id);
        console.log(`   → ${grupos.length} grupo(s) de liga · ${salida.clasificacion.length} equipos · ${salida.resultados.length} resultados · ${salida.calendario.length} próximos${salida.goleadores ? ' · ' + salida.goleadores.length + ' goleadores' : ''}`);
      }
      await sleep(1000);
    }
    writeJson(dir, `${e.id}.json`, { equipo: { id: e.id, nombre: e.nombre }, temporada: liga.TEMPORADA_ACTUAL, equipos, ...salida });
  }
}

/**
 * data/<current>/semana.json — this week's matches of every club team, the
 * fallback for the home page's week box (same data as /api/semana.json).
 */
async function buildSemana() {
  const { semanaDelClub, lunesActual, lunesAnterior } = await import('../worker/src/resultados.js');
  // La portada enseña la semana anterior (con resultados) y la en curso.
  for (const [archivo, desde] of [['semana.json', lunesActual()], ['semana-anterior.json', lunesAnterior()]]) {
    const semana = await semanaDelClub(desde);
    if (semana.fallos.length) console.warn(`   ⚠ ${archivo}: sin respuesta de ${semana.fallos.join(', ')}`);
    writeJson(path.join(DATA_DIR, liga.TEMPORADA_ACTUAL), archivo, { desde: semana.desde, dias: semana.dias, partidos: semana.partidos });
    console.log(`\n=== ${archivo} (semana del ${semana.desde}): ${semana.partidos.length} partidos ===`);
  }
}

async function main() {
  console.log('🏐 BM Vetusta — Data Fetcher\n');

  liga = await import('../worker/src/liga.js');

  // Past seasons are immutable: only (re)generated with --backfill or when
  // their folder is missing. The current season is refreshed every run.
  const backfill = process.argv.includes('--backfill');
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

  for (const season of liga.TEMPORADAS) {
    const isCurrent = season.code === liga.TEMPORADA_ACTUAL;
    const dir = path.join(DATA_DIR, season.code);
    if (isCurrent || backfill || !fs.existsSync(path.join(dir, 'copa.json'))) await buildCopa(season);
    if (!isCurrent && !backfill && fs.existsSync(dir)) {
      console.log(`\n=== Temporada ${season.label}: sin cambios (usa --backfill para regenerar) ===`);
      continue;
    }
    const firstTeam = await buildSeason(season, isCurrent);
    if (isCurrent) {
      await buildEquipos(firstTeam);
      await buildSemana();
    }
  }
  buildHistoriaGoleadores();

  console.log('\n✅ Datos escritos en data/<temporada>/ (historia.json, proximo-partido.json e historia-goleadores.json globales)');
}

main().catch((err) => {
  console.error('\n❌ Fatal error:', err.message);
  process.exit(1);
});
