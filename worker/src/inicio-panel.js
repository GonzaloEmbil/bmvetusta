/**
 * Inicio del panel: los dossiers del club (con su portada como vista previa)
 * y la evolución de jugadores, equipos, abonados e ingresos
 * por abonados por temporada. Cada medida va en su propio gráfico de columnas (nunca dos
 * escalas en uno), con la cifra de la última temporada y la diferencia con la
 * anterior encima. La cifra de cada columna sale al pasar el ratón.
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
  var SERIE = '#20247c'; // azul marino del club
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
    // Ingresos: el importe de los titulares, que son quienes pagan el abono
    // (un Familiar es una compra de cuatro personas). Cobrado y por cobrar.
    var euros = function(filas, esTitular){
      return filas.filter(esTitular).reduce(function(t, a){ return t + (a.importe || 0); }, 0);
    };
    var abon = [], ingr = [];
    if (anteriores.length) {
      abon.push({ t: tempCorta('2025/2026'), v: anteriores.length });
      ingr.push({ t: tempCorta('2025/2026'), v: euros(anteriores, function(a){ return !a.titular; }) });
    }
    if (datos.length) {
      abon.push({ t: tempCorta('2026/2027'), v: datos.length });
      ingr.push({ t: tempCorta('2026/2027'), v: euros(datos, function(a){ return !a.titular_id; }) });
    }
    return { jugadores: cuenta(jug), equipos: cuenta(eqs), abonados: abon, ingresos: ingr };
  }

  // Marcas del eje: números redondos (1, 2 o 5 por una potencia de diez).
  function pasoEje(max){
    var bruto = Math.max(max, 1) / 4, pot = Math.pow(10, Math.floor(Math.log10(bruto)));
    var r = bruto / pot;
    return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * pot;
  }

  // Cifras a la española (1.250) y, si son euros, con «€».
  function num(v){ return Math.round(v).toLocaleString('es-ES'); }
  function formato(v, unidad){ return unidad === '€' ? num(v) + ' €' : num(v); }

  function el(nombre, attrs, texto){
    var n = document.createElementNS(NS, nombre);
    Object.keys(attrs || {}).forEach(function(k){ n.setAttribute(k, attrs[k]); });
    if (texto != null) n.textContent = texto;
    return n;
  }

  // Columnas de una serie: 4px redondeados arriba y rectas en la base.
  function columnas(svg, serie, unidad){
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    // Se dibuja a la anchura real y con altura fija: así el texto no crece
    // ni encoge con la tarjeta.
    var W = Math.max(Math.round(svg.getBoundingClientRect().width), 240), H = 190, izq = 42, der = 8, arr = 22, abj = 26;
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
      svg.appendChild(el('text', { x: izq - 6, y: y(v) + 3.5, 'text-anchor': 'end', 'class': 'eje' }, num(v)));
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
      if (i === serie.length - 1) svg.appendChild(el('text', { x: cx, y: yt - 6, 'text-anchor': 'middle', 'class': 'cifra-col' }, formato(p.v, unidad)));
      // Zona de ratón: toda la banda, más grande que la columna.
      var zona = el('rect', { x: izq + banda * i, y: arr, width: banda, height: alto, fill: 'transparent', 'class': 'zona' });
      zona.dataset.tip = p.t + ' · ' + (unidad === '€' ? formato(p.v, unidad) : num(p.v) + ' ' + unidad);
      svg.appendChild(zona);
    });
  }

  function tarjetaInicio(id, serie, unidad){
    var caja = document.getElementById(id);
    var ult = serie[serie.length - 1], ant = serie[serie.length - 2];
    caja.querySelector('.cifra-grande').textContent = ult ? formato(ult.v, unidad) : '—';
    var d = caja.querySelector('.delta');
    if (ult && ant) {
      var dif = ult.v - ant.v;
      d.textContent = (dif > 0 ? '+' : dif < 0 ? '−' : '±') + formato(Math.abs(dif), unidad) + ' respecto a ' + ant.t;
    } else d.textContent = ult ? 'Temporada ' + ult.t : '';
    caja._serie = serie; caja._unidad = unidad;
    columnas(caja.querySelector('svg'), serie, unidad);
  }

  // Al cambiar el ancho de la ventana (o al abrir el inicio tras estar
  // oculto) los gráficos se vuelven a dibujar a su nueva anchura.
  function redibujarInicio(){
    if (document.getElementById('vista-inicio').hidden) return;
    document.querySelectorAll('.ini-tarjeta').forEach(function(c){
      if (c._serie) columnas(c.querySelector('svg'), c._serie, c._unidad);
    });
  }
  var esperaInicio;
  window.addEventListener('resize', function(){ clearTimeout(esperaInicio); esperaInicio = setTimeout(redibujarInicio, 120); });

  function pintarInicio(){
    var s = seriesInicio();
    tarjetaInicio('ini-jugadores', s.jugadores, 'jugadores federados');
    tarjetaInicio('ini-equipos', s.equipos, 'equipos federados');
    tarjetaInicio('ini-abonados', s.abonados, 'abonados');
    tarjetaInicio('ini-ingresos', s.ingresos, '€');
  }

  // ── Dossiers ──
  // Una tarjeta por dossier: la portada en miniatura, el nombre corto y un
  // botón para descargarlo (con la palabra «Descargar» si la tarjeta es
  // ancha). Toda la tarjeta abre el PDF en su dirección
  // pública, en otra pestaña (el enlace del nombre se estira sobre ella con
  // CSS); el botón de descarga queda por encima. Si una portada no carga, se
  // quita y queda el hueco con el icono de documento. La lista viene de
  // /admin/dossiers.
  var ICONO_ABRIR = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  var ICONO_BAJAR = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
  function pintarDossiers(lista){
    var seccion = document.getElementById('ini-dossiers');
    var grid = document.getElementById('dossiers-grid');
    seccion.hidden = !lista.length;
    grid.innerHTML = lista.map(function(d){
      var nombre = esc(d.nombre || String(d.titulo || '').replace(/^Dossier\s+/i, ''));
      var ver = esc(d.url);
      var propia = '/admin/dossier/' + encodeURIComponent(d.id);
      return '<article class="dossier-tarjeta">' +
        '<span class="dossier-portada"><img src="' + propia + '/portada" alt="" loading="lazy"></span>' +
        '<div class="dossier-texto">' +
          '<h3><a class="dossier-ver" href="' + ver + '" target="_blank" rel="noopener" aria-label="Ver el dossier ' + nombre + ' (se abre en otra pestaña)">' + nombre + '</a></h3>' +
          '<span class="dossier-pista" aria-hidden="true">Ver PDF' + ICONO_ABRIR + '</span>' +
        '</div>' +
        '<a class="dossier-bajar" href="' + propia + '?descargar=1" aria-label="Descargar el dossier ' + nombre + '" title="Descargar PDF">' + ICONO_BAJAR + '<span>Descargar</span></a>' +
      '</article>';
    }).join('');
    Array.prototype.forEach.call(grid.querySelectorAll('.dossier-portada img'), function(img){
      img.addEventListener('error', function(){ img.remove(); });
    });
  }

  // Un solo tooltip para los tres gráficos: sigue al ratón sobre cada banda.
  (function(){
    var tip = document.getElementById('ini-tip');
    // En el móvil no hay ratón: un toque sobre la columna también lo enseña.
    function mostrarTip(ev){
      var z = ev.target.closest && ev.target.closest('.zona');
      if (!z) { tip.hidden = true; return; }
      tip.textContent = z.dataset.tip;
      tip.hidden = false;
      var x = Math.min(ev.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
      tip.style.left = x + 'px';
      tip.style.top = (ev.clientY - tip.offsetHeight - 10) + 'px';
    }
    document.getElementById('vista-inicio').addEventListener('mousemove', mostrarTip);
    document.getElementById('vista-inicio').addEventListener('click', mostrarTip);
    document.getElementById('vista-inicio').addEventListener('mouseleave', function(){ tip.hidden = true; });
  })();
`;
