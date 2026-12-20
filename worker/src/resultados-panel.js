/**
 * Sección «Partidos» del panel: pide a la federación los partidos de todos
 * los equipos del club en una semana (de lunes a domingo) para la imagen para
 * redes, con flechas para ir a la semana anterior o siguiente.
 *
 * Como el resto de módulos del panel, va en String.raw y no puede llevar
 * comillas invertidas ni «${». Comparte el ámbito del script del panel: usa
 * api() y pintarGrafica().
 */
export const RESULTADOS_JS = String.raw`
  // ── Resultados ────────────────────────────────────────────────────────────
  var semana = null;          // lunes (AAAA-MM-DD) de la semana que se ve
  var resultadosCargados = false;
  var ultimaSemana = null;   // la última respuesta, que usa también la imagen para redes
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  function diaIso(d){
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function deIso(s){ var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function masDias(s, n){ var d = deIso(s); d.setDate(d.getDate() + n); return diaIso(d); }

  // Se abre en la semana en curso, de lunes a domingo.
  function lunesPorDefecto(){
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    hoy.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
    return diaIso(hoy);
  }

  function tituloSemana(lunes){
    var l = deIso(lunes), d = deIso(masDias(lunes, 6));
    return l.getMonth() === d.getMonth()
      ? 'Semana del ' + l.getDate() + ' al ' + d.getDate() + ' de ' + MESES[d.getMonth()]
      : 'Semana del ' + l.getDate() + ' de ' + MESES[l.getMonth()] + ' al ' + d.getDate() + ' de ' + MESES[d.getMonth()];
  }

  // Versión corta para el selector: «14–20 dic» o «29 dic – 4 ene». La
  // semana en curso se rotula «Esta semana».
  function semanaCorta(lunes){
    if (lunes === lunesPorDefecto()) return 'Esta semana';
    var l = deIso(lunes), d = deIso(masDias(lunes, 6));
    var ml = MESES[l.getMonth()].slice(0, 3), md = MESES[d.getMonth()].slice(0, 3);
    return ml === md ? l.getDate() + '–' + d.getDate() + ' ' + md : l.getDate() + ' ' + ml + ' – ' + d.getDate() + ' ' + md;
  }

  function cargarResultados(){
    if (!semana) semana = lunesPorDefecto();
    var m = document.getElementById('resultados-msg');
    document.getElementById('res-titulo').textContent = semanaCorta(semana);
    document.getElementById('res-hoy').title = tituloSemana(semana) + (semana === lunesPorDefecto() ? '' : ' · Pulsa para volver a esta semana');
    m.className = 'msg'; m.textContent = 'Cargando…';
    var pedido = semana;
    return api('/admin/resultados?desde=' + pedido).then(function(r){ return r.json(); }).then(function(j){
      if (pedido !== semana) return true;           // se ha cambiado de semana mientras cargaba
      if (!j.ok) throw new Error('ko');
      resultadosCargados = true;
      pintarResultados(j);
      m.textContent = j.fallos && j.fallos.length ? 'No se han podido consultar: ' + j.fallos.join(', ') + '.' : '';
      if (j.fallos && j.fallos.length) m.className = 'msg bad';
      return !(j.fallos && j.fallos.length);
    }).catch(function(){ m.className = 'msg bad'; m.textContent = 'No se han podido cargar los resultados de la federación.'; return false; });
  }

  // La respuesta la usa la imagen para redes, que es lo único que se pinta.
  function pintarResultados(j){
    ultimaSemana = j;
    pintarGrafica();
  }

  function moverSemana(n){
    semana = masDias(semana || lunesPorDefecto(), 7 * n);
    ultimaSemana = null;
    cargarResultados();
  }

  document.getElementById('res-ant').addEventListener('click', function(){ moverSemana(-1); });
  document.getElementById('res-sig').addEventListener('click', function(){ moverSemana(1); });
  document.getElementById('res-hoy').addEventListener('click', function(){ semana = null; cargarResultados(); });
`;
