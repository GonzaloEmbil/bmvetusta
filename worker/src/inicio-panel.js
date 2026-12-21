/**
 * Inicio del panel: la evolución de jugadores, equipos y abonados por
 * temporada. Cada medida va en su propio gráfico de columnas (nunca dos
 * escalas en uno), con la cifra de la última temporada y la diferencia con la
 * anterior encima, y una tabla con todos los datos debajo.
 *
 * Los datos ya están en el panel: jugadores (JUGADORES_JS), datos (abonados
 * de la temporada en curso) y anteriores (los de la temporada pasada). Los
 * equipos se cuentan a partir de los jugadores: un equipo sin ningún jugador
 * inscrito en la federación no sale.
 *
 * Como el resto de módulos, va en String.raw y no puede llevar comillas
 * invertidas ni «${». Usa esc().
 */
export const INICIO_JS = String.raw`
  // ── Inicio ────────────────────────────────────────────────────────────────
  var SERIE = '#257de0';
  var NS = 'http://www.w3.org/2000/svg';

  // '2026/2027' y '2026/27' se escriben igual: '2026/27'.
  function tempCorta(t){
    var m = /^(\d{4})\/(\d{2,4})$/.exec(t || '');
    return m ? m[1] + '/' + m[2].slice(-2) : String(t || '');
  }

  function seriesInicio(){
    var jug = {}, eqs = {};
    jugadores.forEach(function(j){
      var t = tempCorta(j.temporada);
      (jug[t] = jug[t] || {})[j.id_jugador] = 1;
      String(j.equipos || '').split(';').forEach(function(e){
        e = e.trim().replace(/ \(invitado\)$/, '');
        if (e) (eqs[t] = eqs[t] || {})[e] = 1;
      });
    });
    var cuenta = function(o){
      return Object.keys(o).sort().map(function(t){ return { t: t, v: Object.keys(o[t]).length }; });
    };
    var abon = [];
    if (anteriores.length) abon.push({ t: tempCorta('2025/2026'), v: anteriores.length });
    if (datos.length) abon.push({ t: tempCorta('2026/2027'), v: datos.length });
    return { jugadores: cuenta(jug), equipos: cuenta(eqs), abonados: abon };
  }

  // Marcas del eje: números redondos (1, 2 o 5 por una potencia de diez).
  function pasoEje(max){
    var bruto = Math.max(max, 1) / 4, pot = Math.pow(10, Math.floor(Math.log10(bruto)));
    var r = bruto / pot;
    return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * pot;
  }

  function el(nombre, attrs, texto){
    var n = document.createElementNS(NS, nombre);
    Object.keys(attrs || {}).forEach(function(k){ n.setAttribute(k, attrs[k]); });
    if (texto != null) n.textContent = texto;
    return n;
  }

  // Columnas de una serie: 4px redondeados arriba y rectas en la base.
  function columnas(svg, serie, unidad){
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = 360, H = 190, izq = 34, der = 8, arr = 22, abj = 26;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    if (!serie.length) {
      svg.appendChild(el('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', 'class': 'eje' }, 'Sin datos'));
      return;
    }
    var max = Math.max.apply(null, serie.map(function(p){ return p.v; }));
    var paso = pasoEje(max), tope = Math.ceil(max / paso) * paso || paso;
    var alto = H - arr - abj, ancho = W - izq - der;
    var y = function(v){ return arr + alto - (v / tope) * alto; };
    for (var v = 0; v <= tope + 1e-9; v += paso) {
      svg.appendChild(el('line', { x1: izq, x2: W - der, y1: y(v), y2: y(v), 'class': v ? 'rejilla' : 'base' }));
      svg.appendChild(el('text', { x: izq - 6, y: y(v) + 3.5, 'text-anchor': 'end', 'class': 'eje' }, String(v)));
    }
    var banda = ancho / serie.length, grosor = Math.min(24, banda * 0.6);
    serie.forEach(function(p, i){
      var cx = izq + banda * i + banda / 2, x0 = cx - grosor / 2, yt = y(p.v), yb = y(0);
      var r = Math.min(4, (yb - yt) / 2, grosor / 2);
      if (p.v > 0) {
        svg.appendChild(el('path', { fill: SERIE, d:
          'M' + x0 + ',' + yb + 'V' + (yt + r) + 'Q' + x0 + ',' + yt + ' ' + (x0 + r) + ',' + yt +
          'H' + (x0 + grosor - r) + 'Q' + (x0 + grosor) + ',' + yt + ' ' + (x0 + grosor) + ',' + (yt + r) + 'V' + yb + 'Z' }));
      }
      // Con muchas temporadas no caben enteras: «20/21» en vez de «2020/21».
      svg.appendChild(el('text', { x: cx, y: H - 8, 'text-anchor': 'middle', 'class': 'eje' }, banda < 56 ? p.t.slice(2) : p.t));
      // Sólo la última columna lleva su cifra; el resto, en el tooltip y la tabla.
      if (i === serie.length - 1) svg.appendChild(el('text', { x: cx, y: yt - 6, 'text-anchor': 'middle', 'class': 'cifra-col' }, String(p.v)));
      // Zona de ratón: toda la banda, más grande que la columna.
      var zona = el('rect', { x: izq + banda * i, y: arr, width: banda, height: alto, fill: 'transparent', 'class': 'zona' });
      zona.dataset.tip = p.t + ' · ' + p.v + ' ' + unidad;
      svg.appendChild(zona);
    });
  }

  function tarjetaInicio(id, serie, unidad){
    var caja = document.getElementById(id);
    var ult = serie[serie.length - 1], ant = serie[serie.length - 2];
    caja.querySelector('.cifra-grande').textContent = ult ? ult.v : '—';
    var d = caja.querySelector('.delta');
    if (ult && ant) {
      var dif = ult.v - ant.v;
      d.textContent = (dif > 0 ? '+' : dif < 0 ? '−' : '±') + Math.abs(dif) + ' respecto a ' + ant.t;
    } else d.textContent = ult ? 'Temporada ' + ult.t : '';
    columnas(caja.querySelector('svg'), serie, unidad);
  }

  function pintarInicio(){
    var s = seriesInicio();
    tarjetaInicio('ini-jugadores', s.jugadores, 'jugadores');
    tarjetaInicio('ini-equipos', s.equipos, 'equipos');
    tarjetaInicio('ini-abonados', s.abonados, 'abonados');
    var temps = {};
    [s.jugadores, s.equipos, s.abonados].forEach(function(serie){ serie.forEach(function(p){ temps[p.t] = 1; }); });
    var valor = function(serie, t){
      var p = serie.filter(function(x){ return x.t === t; })[0];
      return p ? p.v : '<span class="vacio">—</span>';
    };
    document.getElementById('ini-tabla').innerHTML = Object.keys(temps).sort().reverse().map(function(t){
      return '<tr><td class="nom" data-k="Temporada">'+esc(t)+'</td>'+
        '<td class="cifra" data-k="Jugadores">'+valor(s.jugadores, t)+'</td>'+
        '<td class="cifra" data-k="Equipos">'+valor(s.equipos, t)+'</td>'+
        '<td class="cifra" data-k="Abonados">'+valor(s.abonados, t)+'</td></tr>';
    }).join('');
  }

  // Un solo tooltip para los tres gráficos: sigue al ratón sobre cada banda.
  (function(){
    var tip = document.getElementById('ini-tip');
    document.getElementById('vista-inicio').addEventListener('mousemove', function(ev){
      var z = ev.target.closest && ev.target.closest('.zona');
      if (!z) { tip.hidden = true; return; }
      tip.textContent = z.dataset.tip;
      tip.hidden = false;
      var x = Math.min(ev.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
      tip.style.left = x + 'px';
      tip.style.top = (ev.clientY - tip.offsetHeight - 10) + 'px';
    });
    document.getElementById('vista-inicio').addEventListener('mouseleave', function(){ tip.hidden = true; });
  })();
`;
