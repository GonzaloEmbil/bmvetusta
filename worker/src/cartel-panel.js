/**
 * Sección «Partido» del panel: los dos carteles animados del senior.
 *
 *  - Previa: el mapa (Asturias en casa; el trayecto desde Oviedo fuera), la
 *    sede, la fecha y la hora, «PRIMERA NACIONAL · Jornada N» y los escudos.
 *  - Resultado: «FINAL DEL PARTIDO» con los dos escudos y el marcador, que
 *    sube desde cero.
 *
 * Reproduce en un <canvas> los carteles hechos en Claude Design: mismas
 * medidas, tiempos y curvas. Todo se dibuja a partir del instante T, así que
 * la vista previa y la exportación salen del mismo código. El vídeo se
 * codifica en el navegador (WebCodecs, H.264) y se empaqueta en un MP4
 * escrito aquí mismo; no sale nada del equipo.
 *
 * Escudos, logos y tipografías se cargan de balonmanovetusta.com (con CORS).
 * El diseño usa PP Neue Montreal, que es de pago y no puede ir en el
 * repositorio público: se usa si está instalada en el equipo o si se carga
 * en el panel (se guarda sólo en ese navegador); si no, Inter.
 *
 * Como el resto de módulos del panel, va en String.raw: sin comillas
 * invertidas ni «${». Usa api() y guardarArchivo() del panel.
 */
export const CARTEL_JS = String.raw`
  // ── Cartel del partido ────────────────────────────────────────────────────
  var CT_WEB = 'https://balonmanovetusta.com/src/assets/';
  var CT_W = 1080, CT_H = 1350, CT_M = 64, CT_FPS = 30;
  var CT_NAVY = '#02071E', CT_TINT = '#0D1537', CT_MUTED = '#B7C0D8', CT_BLANCO = '#FFFFFF';
  var CT_ACENTOS = { amarillo: '#FFE000', aqua: '#3CCCBE', blanco: '#FFFFFF' };
  // Escenas y su duración en segundos, como en el diseño.
  var CT_ESCENAS = {
    previa: [['Mapa', 0.9], ['Cita', 1.5], ['Titular', 1.7], ['Cartel', 1.9]],
    resultado: [['Mapa', 0.8], ['Rotulo', 0.7], ['Marcador', 1.6], ['Cierre', 1.1], ['Cartel', 1.8]]
  };
  // Rivales de la liga. «re» lo reconoce por el nombre de la federación;
  // «corto» es como sale en el resultado; mapa, ciudad y rótulo, el trayecto
  // cuando se juega fuera; etq, dónde va el rótulo respecto al punto
  // [x, y, ancla]; curva, cuánto se comba el trayecto; tam, el tamaño del
  // escudo en la previa (los redondos piden algo menos).
  var CT_RIVALES = [
    { id: 'alcobendas', re: /alcobendas/i, corto: 'Alcobendas', mapa: 'madrid', ciudad: 'alcobendas', rotulo: 'ALCOBENDAS', etq: [34, 13, 'start'], tam: 270 },
    { id: 'arroyo', re: /arroyo/i, corto: 'Arroyo', mapa: 'valladolid', ciudad: 'arroyo', rotulo: 'ARROYO DE LA ENCOMIENDA', pabellon: 'Polideportivo Antonio Garnacho' },
    { id: 'astillero', re: /astillero/i, corto: 'Astillero', mapa: 'cantabria', ciudad: 'astillero', rotulo: 'ASTILLERO', pabellon: 'Pabellón La Cantábrica', tam: 270 },
    { id: 'aviles', re: /atl[eé]tica|avil[eé]s/i, corto: 'Atlética', mapa: 'asturias', ciudad: 'aviles', rotulo: 'AVILÉS', etq: [-24, 9, 'end'], curva: [-24, 6], tam: 270 },
    { id: 'camargo', re: /camargo/i, corto: 'Camargo', mapa: 'cantabria', ciudad: 'camargo', rotulo: 'CAMARGO', etq: [0, 52, 'middle'], pabellon: 'Pabellón Juan Herrera' },
    { id: 'covadonga', re: /covadonga/i, corto: 'RGCC', mapa: 'asturias', ciudad: 'gijon', rotulo: 'GIJÓN', etq: [24, 9, 'start'], curva: [-26, -16], pabellon: 'Pabellón Braulio García' },
    { id: 'jovellanos', re: /jovellanos|gij[oó]n/i, corto: 'Jovellanos', mapa: 'asturias', ciudad: 'gijon', rotulo: 'GIJÓN', etq: [24, 9, 'start'], curva: [-26, -16], pabellon: 'Palacio de Deportes de Gijón' },
    { id: 'maravillas', re: /maravillas/i, corto: 'La Salle Maravillas', mapa: 'madrid', ciudad: 'madrid', rotulo: 'MADRID', pabellon: 'Colegio La Salle Sagrado Corazón' },
    { id: 'pereda', re: /pereda/i, corto: 'Pereda', mapa: 'cantabria', ciudad: 'santander', rotulo: 'SANTANDER', etq: [0, 52, 'middle'], pabellon: 'Pabellón Numancia', tam: 250 },
    { id: 'pinto', re: /pinto/i, corto: 'Pinto', mapa: 'madrid', ciudad: 'pinto', rotulo: 'PINTO', tam: 270 },
    { id: 'salamanca', re: /salamanca/i, corto: 'Salamanca', mapa: 'salamanca', ciudad: 'salamanca', rotulo: 'SALAMANCA', pabellon: 'Pabellón Río Tormes' },
    { id: 'sanse', re: /sanse|reyes/i, corto: 'Sanse', mapa: 'madrid', ciudad: 'sanse', rotulo: 'S. S. DE LOS REYES', etq: [34, 13, 'start'], tam: 270 },
    { id: 'sariegos', re: /sariegos/i, corto: 'Sariegos', mapa: 'leon', ciudad: 'sariegos', rotulo: 'SARIEGOS' },
    { id: 'soria', re: /soria/i, corto: 'Soria', mapa: 'soria', ciudad: 'soria', rotulo: 'SORIA', etq: [0, 36, 'middle'], tam: 250 },
    { id: 'torrelavega', re: /torrelavega/i, corto: 'Torrelavega', mapa: 'cantabria', ciudad: 'torrelavega', rotulo: 'TORRELAVEGA', tam: 250 }
  ];
  // Mapas que no vienen del diseño: sus puntos se llevan a la escala del de Madrid.
  var CT_PROPIOS = { soria: 1, leon: 1 };
  var CT_CASA = 'Florida Arena';

  var ct = {
    tipo: 'previa', acento: 'amarillo', jugando: true, T: 0, t0: 0, raf: null,
    d: {
      previa: { rival: 'camargo', casa: false, jornada: '', pabellon: '', fecha: '', hora: '', rotulo: '', cierre: '' },
      resultado: { rival: 'salamanca', casa: false, jornada: '', gv: '', gr: '', corto: '', pie: '' }
    },
    mapas: null, prom: {}, im: {}, rutas: {}, letras: {}, sombras: {}, altos: {},
    fam: 'Inter', pp: {}, fed: null, cargado: false, exportando: false
  };

  // ── Curvas y tiempos ──────────────────────────────────────────────────────
  var ctE = {
    outCubic: function(t){ t -= 1; return t * t * t + 1; },
    inOutCubic: function(t){ return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1; },
    outQuart: function(t){ t -= 1; return 1 - t * t * t * t; },
    inOutQuart: function(t){ if (t < 0.5) return 8 * t * t * t * t; t -= 1; return 1 - 8 * t * t * t * t; },
    outSine: function(t){ return Math.sin(t * Math.PI / 2); },
    outBack: function(t){ var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  };
  function ctClamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function ctAnim(T, de, a, ini, fin, curva){
    if (T <= ini) return de;
    if (T >= fin) return a;
    return de + (a - de) * curva((T - ini) / (fin - ini));
  }
  // Entrada estándar: aparece y se asienta desde (dx, dy).
  function ctEntra(T, ini, dur, dy, dx){
    var p = ctAnim(T, 0, 1, ini, ini + (dur == null ? 0.7 : dur), ctE.outCubic);
    return { a: ctClamp(p * 1.8, 0, 1), x: (dx || 0) * (1 - p), y: (dy == null ? 22 : dy) * (1 - p) };
  }
  function ctCues(tipo){
    var c = {}, t = 0;
    CT_ESCENAS[tipo].forEach(function(e){ c[e[0]] = Math.round(t * 1000) / 1000; t += e[1]; });
    c.total = Math.round(t * 1000) / 1000;
    return c;
  }

  // ── Recursos ──────────────────────────────────────────────────────────────
  function ctImagen(url){
    return new Promise(function(ok){
      var i = new Image();
      if (url.indexOf('data:') !== 0) i.crossOrigin = 'anonymous';
      i.onload = function(){ ok(i); };
      i.onerror = function(){ ok(null); };
      i.src = url;
    });
  }
  function ctPedir(clave, url){
    if (!ct.prom[clave]) ct.prom[clave] = ctImagen(url).then(function(i){ ct.im[clave] = i; return i; });
    return ct.prom[clave];
  }
  function ctEscudo(id){
    if (id === 'otro') return Promise.resolve(ct.im['esc:otro'] || null);
    return ctPedir('esc:' + id, CT_WEB + 'redes/escudos/' + id + '.webp');
  }

  // PP Neue Montreal: primero la que se haya cargado en este navegador,
  // después la instalada en el equipo. Con Medium y Bold basta para usarla.
  var CT_PESOS = { 400: ['Book', 'Regular'], 500: ['Medium'], 700: ['Bold'] };
  function ctBase(){
    return new Promise(function(ok){
      try {
        var p = indexedDB.open('bmv-cartel', 1);
        p.onupgradeneeded = function(){ p.result.createObjectStore('fuentes'); };
        p.onsuccess = function(){ ok(p.result); };
        p.onerror = function(){ ok(null); };
      } catch (e) { ok(null); }
    });
  }
  function ctFuenteGuardada(peso){
    return ctBase().then(function(bd){
      if (!bd) return null;
      return new Promise(function(ok){
        try {
          var r = bd.transaction('fuentes').objectStore('fuentes').get(String(peso));
          r.onsuccess = function(){ ok(r.result || null); };
          r.onerror = function(){ ok(null); };
        } catch (e) { ok(null); }
      });
    });
  }
  function ctUsarFuente(peso, origen){
    var f = new FontFace('PP Neue Montreal', origen, { weight: String(peso) });
    return f.load().then(function(c){ document.fonts.add(c); ct.pp[peso] = true; return true; }).catch(function(){ return false; });
  }
  function ctFuentePP(){
    return Promise.all(Object.keys(CT_PESOS).map(function(peso){
      return ctFuenteGuardada(peso).then(function(buf){
        return buf ? ctUsarFuente(peso, buf) : false;
      }).then(function(ok){
        if (ok) return true;
        var locales = [];
        CT_PESOS[peso].forEach(function(n){ locales.push('local("PP Neue Montreal ' + n + '")', 'local("PPNeueMontreal-' + n + '")'); });
        return ctUsarFuente(peso, locales.join(', '));
      });
    })).then(ctFamilia);
  }
  function ctFamilia(){
    ct.fam = ct.pp[500] && ct.pp[700] ? '"PP Neue Montreal"' : 'Inter';
    ct.letras = {}; ct.sombras = {}; ct.altos = {};
    var e = document.getElementById('ct-fuente-estado');
    if (e) e.textContent = ct.fam === 'Inter'
      ? 'Se está usando Inter. La del diseño, PP Neue Montreal, no está en este equipo.'
      : 'Se está usando PP Neue Montreal, la del diseño.';
  }
  function ctFuentes(){
    if (!ct.fuentes) {
      var lista = [
        new FontFace('Bebas Neue', 'url(' + CT_WEB + 'fonts/bebas-neue.woff2)'),
        new FontFace('Inter', 'url(' + CT_WEB + 'fonts/inter.woff2)', { weight: '100 900' })
      ];
      ct.fuentes = Promise.all(lista.map(function(f){
        return f.load().then(function(c){ document.fonts.add(c); }).catch(function(){});
      })).then(ctFuentePP);
    }
    return ct.fuentes;
  }
  function ctMapas(){
    if (!ct.promMapas) {
      ct.promMapas = api('/admin/cartel/mapas.json').then(function(r){ return r.json(); })
        .then(function(j){ ct.mapas = j; return j; })
        .catch(function(){ ct.promMapas = null; return null; });
    }
    return ct.promMapas;
  }
  function ctPreparar(){
    return Promise.all([
      ctFuentes(), ctMapas(),
      ctPedir('vetusta', CT_WEB + 'redes/escudos/vetusta.webp'),
      ctPedir('rfebm', CT_WEB + 'redes/rfebm-blanco.webp'),
      ctPedir('iso', CT_WEB + 'redes/vetusta-iso.webp'),
      ctEscudo(ct.d.previa.rival), ctEscudo(ct.d.resultado.rival)
    ]);
  }

  function ctRival(id){
    for (var i = 0; i < CT_RIVALES.length; i++) if (CT_RIVALES[i].id === id) return CT_RIVALES[i];
    return null;
  }
  function ctRivalPorNombre(n){
    for (var i = 0; i < CT_RIVALES.length; i++) if (CT_RIVALES[i].re.test(n || '')) return CT_RIVALES[i];
    return null;
  }

  // ── Texto ─────────────────────────────────────────────────────────────────
  // Posición de cada letra con el espaciado de CSS (letter-spacing) y sin
  // perder el kerning: el avance se mide sobre el texto acumulado.
  function ctLetras(ctx, txt, esp){
    var k = ctx.font + '|' + esp + '|' + txt;
    if (!ct.letras[k]) {
      // Cada letra empieza donde acaba el texto hasta ella, menos su ancho:
      // así entra el ajuste (kerning) con la letra anterior.
      var ch = Array.from(txt), pos = [], pre = '';
      for (var i = 0; i < ch.length; i++) {
        pre += ch[i];
        pos.push(ctx.measureText(pre).width - ctx.measureText(ch[i]).width + i * esp);
      }
      var m = ctx.measureText('Hg');
      ct.letras[k] = {
        ch: ch, pos: pos, ancho: ctx.measureText(txt).width + ch.length * esp,
        sube: m.fontBoundingBoxAscent || 0, baja: m.fontBoundingBoxDescent || 0
      };
    }
    return ct.letras[k];
  }
  // Alto de línea «normal» de una fuente (por unidad de cuerpo), que el
  // lienzo no da: se mide en el documento.
  function ctAltoNormal(fam, peso){
    var k = fam + '|' + peso;
    if (!ct.altos[k]) {
      var s = document.createElement('span');
      s.textContent = 'Hg';
      s.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;line-height:normal;font:' + peso + ' 100px ' + fam;
      document.body.appendChild(s);
      ct.altos[k] = (s.getBoundingClientRect().height || 120) / 100;
      s.remove();
    }
    return ct.altos[k];
  }
  // Silueta del texto, para proyectar su sombra de una vez (letra a letra
  // las sombras se sumarían donde se pisan).
  function ctSilueta(ctx, txt, esp, L, tam){
    var k = ctx.font + '|' + esp + '|' + txt;
    if (!ct.sombras[k]) {
      var c = document.createElement('canvas'), pad = 8;
      c.width = Math.ceil(L.ancho) + pad * 2; c.height = Math.ceil(tam * 1.7);
      var x = c.getContext('2d');
      x.font = ctx.font; x.fillStyle = '#000';
      for (var i = 0; i < L.ch.length; i++) x.fillText(L.ch[i], pad + L.pos[i], tam * 1.25);
      ct.sombras[k] = { c: c, pad: pad, base: tam * 1.25 };
    }
    return ct.sombras[k];
  }
  // Dibuja un texto como lo coloca CSS. o: fam, peso, tam, esp (px), color,
  // alinear ('left' | 'center' | 'right' sobre x), sombras [[dx, dy, radio,
  // color]] y una de: arriba + alto (caja de línea), centro (centrado en
  // vertical) o base (línea base).
  function ctTexto(ctx, txt, x, o){
    if (!txt) return 0;
    ctx.font = (o.peso || 400) + ' ' + o.tam + 'px ' + o.fam;
    var esp = o.esp || 0, L = ctLetras(ctx, txt, esp), y;
    if (o.base != null) y = o.base;
    else if (o.centro != null) y = o.centro + (L.sube - L.baja) / 2;
    else y = o.arriba + ((o.alto != null ? o.alto : ctAltoNormal(o.fam, o.peso || 400) * o.tam) + L.sube - L.baja) / 2;
    if (o.alinear === 'center') x -= L.ancho / 2;
    else if (o.alinear === 'right') x -= L.ancho;
    if (o.sombras) {
      var s = ctSilueta(ctx, txt, esp, L, o.tam), a = ctx.getTransform().a, LEJOS = 3000;
      for (var j = o.sombras.length - 1; j >= 0; j--) {
        var sm = o.sombras[j];
        ctx.save();
        ctx.shadowColor = sm[3]; ctx.shadowBlur = sm[2] * a;
        ctx.shadowOffsetX = (sm[0] + LEJOS) * a; ctx.shadowOffsetY = sm[1] * a;
        ctx.drawImage(s.c, x - s.pad - LEJOS, y - s.base);
        ctx.restore();
      }
    }
    ctx.fillStyle = o.color || CT_BLANCO;
    for (var i = 0; i < L.ch.length; i++) ctx.fillText(L.ch[i], x + L.pos[i], y);
    return L.ancho;
  }
  // Rótulo que sube tras una máscara: el gesto de cartel deportivo.
  function ctTelon(ctx, T, ini, dur, x, y, w, h, pinta){
    var p = ctAnim(T, 1, 0, ini, ini + dur, ctE.outQuart);
    if (p >= 1) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.translate(0, p * h * 1.05);
    pinta();
    ctx.restore();
  }
  function ctImg(ctx, img, x, y, w, h, alfa, sombra){
    if (!img || alfa <= 0) return;
    var k = Math.min(w / img.width, h / img.height), iw = img.width * k, ih = img.height * k;
    ctx.save();
    ctx.globalAlpha *= alfa;
    ctx.imageSmoothingQuality = 'high';
    if (sombra) {
      var a = ctx.getTransform().a;
      ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 42 * a; ctx.shadowOffsetY = 18 * a;
    }
    ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    ctx.restore();
  }
  function ctApaisado(img){ return !!img && img.width / img.height > 1.3; }
  function ctCirculo(ctx, x, y, r, color, alfa){
    if (alfa <= 0 || r <= 0) return;
    ctx.save();
    ctx.globalAlpha *= alfa; ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function ctVelo(ctx, x, y, w, h, paradas){
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    paradas.forEach(function(p){ g.addColorStop(p[0], 'rgba(2,7,30,' + p[1] + ')'); });
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  }

  // ── Mapa ──────────────────────────────────────────────────────────────────
  function ctCaja(g, L, T, W, H){
    var sc = Math.min(W / g.w, H / g.h);
    return { L: L, T: T, W: W, H: H, sc: sc, x: L + (W - g.w * sc) / 2, y: T + (H - g.h * sc) / 2, ancho: g.h / g.w < 0.6 };
  }
  // En la previa los mapas anchos (Asturias, Cantabria) van a lo ancho del
  // cartel y los altos, centrados bajo el titular.
  function ctEncajePrevia(g){
    if (g.h / g.w < 0.6) return ctCaja(g, 25, 750 - Math.round(1030 * g.h / g.w / 2), 1030, Math.round(1030 * g.h / g.w));
    return ctCaja(g, Math.round((1080 - 620 * g.w / g.h) / 2), 370, Math.round(620 * g.w / g.h), 620);
  }
  // En el resultado el mapa es textura de fondo, a sangre.
  function ctEncajeResultado(g, clave){
    if (clave === 'asturias') return ctCaja(g, 40, 470, 1000, 560);
    if (g.h / g.w < 0.6) return ctCaja(g, 20, 600, 1040, Math.round(1040 * g.h / g.w));
    var k = Math.min(1100 / g.h, 1040 / g.w), W = Math.round(g.w * k), H = Math.round(g.h * k);
    return ctCaja(g, Math.round((1080 - g.w * k) / 2), 170 + Math.round((1100 - H) / 2), W, H);
  }
  // Longitud de un trazado de rectas (M, L, Z), para dibujar el contorno.
  function ctLargo(d){
    var total = 0, re = /([MLZ])([^MLZ]*)/g, m, x = 0, y = 0, x0 = 0, y0 = 0;
    while ((m = re.exec(d))) {
      if (m[1] === 'Z') { total += Math.hypot(x0 - x, y0 - y); x = x0; y = y0; continue; }
      var n = m[2].split(/[ ,]+/).filter(Boolean).map(Number);
      for (var i = 0; i + 1 < n.length; i += 2) {
        if (m[1] === 'M' && i === 0) { x0 = n[0]; y0 = n[1]; }
        else total += Math.hypot(n[i] - x, n[i + 1] - y);
        x = n[i]; y = n[i + 1];
      }
    }
    return total;
  }
  function ctRutas(clave, g, e){
    var k = clave + ':' + e.L + ':' + e.T + ':' + e.W + ':' + e.H;
    if (!ct.rutas[k]) {
      var m = new DOMMatrix([e.sc, 0, 0, e.sc, e.x, e.y]);
      var silueta = new Path2D(), interior = new Path2D();
      silueta.addPath(new Path2D(g.path), m);
      interior.addPath(new Path2D(g.interior), m);
      ct.rutas[k] = { silueta: silueta, interior: interior, largo: ctLargo(g.path) * e.sc };
    }
    return ct.rutas[k];
  }
  function ctMapaDe(d){
    var r = ctRival(d.rival);
    var clave = !d.casa && r && r.mapa && ct.mapas[r.mapa] ? r.mapa : 'asturias';
    return { clave: clave, g: ct.mapas[clave], rival: r, viaje: !d.casa && !!(r && r.mapa && ct.mapas[r.mapa]) };
  }
  // Silueta, fronteras interiores y contorno que se va trazando. Los
  // grosores no escalan con el mapa, como en el diseño.
  function ctSiluetas(ctx, rt, g, relleno, dentro, borde, traza){
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.globalAlpha = relleno; ctx.fillStyle = CT_BLANCO; ctx.fill(rt.silueta);
    ctx.strokeStyle = CT_BLANCO;
    if (dentro > 0) { ctx.globalAlpha = dentro; ctx.lineWidth = 1; ctx.stroke(rt.interior); }
    if (traza < 1) {
      ctx.globalAlpha = borde; ctx.lineWidth = 1.5;
      ctx.setLineDash([rt.largo, rt.largo]); ctx.lineDashOffset = traza * rt.largo;
      ctx.stroke(rt.silueta);
    }
    ctx.restore();
  }
  function ctMapaPrevia(ctx, T, C, d, acento){
    if (!ct.mapas) return;
    var M = ctMapaDe(d), g = M.g;
    if (!g) return;
    var e = ctEncajePrevia(g), rt = ctRutas(M.clave, g, e), r = M.rival, viaje = M.viaje;
    var crece = ctAnim(T, 1.06, 1, 0, C.Cartel, ctE.outSine);
    var aparece = ctAnim(T, 0, 1, C.Mapa + 0.05, C.Mapa + 0.65, ctE.outCubic);
    var traza = ctAnim(T, 1, 0, C.Mapa + 0.12, C.Mapa + 1.0, ctE.inOutQuart);
    var dentro = ctAnim(T, 0, 1, C.Mapa + 0.4, C.Mapa + 0.95, ctE.outCubic);
    // Cuándo se enciende el punto de destino: al llegar el viaje o, en casa, enseguida.
    var t1 = C.Cita + (viaje ? 1.25 : 0.3);
    var salta = ctAnim(T, 0.1, 1, t1, t1 + 0.5, ctE.outBack);
    var halo = 0.5 + 0.5 * Math.sin((Math.min(T, C.Cartel) - t1) * 3.4);
    var haloOn = ctClamp((T - t1 + 0.05) * 2, 0, 1) * ctClamp((C.Cartel - T) * 2.5, 0, 1);
    // Medidas de puntos y rótulo, en unidades del mapa.
    var m = !e.ancho && CT_PROPIOS[M.clave] ? 0.505 / e.sc : 1;
    var q = e.ancho
      ? { viajeHalo: 26, viaje: 8, origen: 7, halo: [30, 12], punto: 9, fuente: 30, esp: 2.2 }
      : { viajeHalo: 49 * m, viaje: 15 * m, origen: 13 * m, halo: [57 * m, 23 * m], punto: 17 * m, fuente: 19 / e.sc, esp: 2.6 * m };
    var P = function(c){ return [e.x + c[0] * e.sc, e.y + c[1] * e.sc]; };

    ctx.save();
    var ox = e.L + e.W * 0.5, oy = e.T + e.H * 0.35;
    ctx.translate(ox, oy); ctx.scale(crece, crece); ctx.translate(-ox, -oy);
    ctSiluetas(ctx, rt, g, 0.13 * aparece, (g.tipo === 'concejos' ? 0.17 : 0.24) * dentro, 0.32, traza);

    var destino = P(g.ciudades.oviedo);
    if (viaje) {
      var A = g.ciudades.oviedo, B = g.ciudades[r.ciudad] || A;
      var cv = r.curva || (e.ancho ? [0, -70] : [110 * m, -40 * m]);
      var a = P(A), b = P(B), c = P([(A[0] + B[0]) / 2 + cv[0], (A[1] + B[1]) / 2 + cv[1]]);
      var viajado = ctAnim(T, 0, 1, C.Cita + 0.1, C.Cita + 1.35, ctE.inOutQuart), u = 1 - viajado;
      var tx = u * u * a[0] + 2 * u * viajado * c[0] + viajado * viajado * b[0];
      var ty = u * u * a[1] + 2 * u * viajado * c[1] + viajado * viajado * b[1];
      if (viajado <= 0) ctCirculo(ctx, a[0], a[1], 1.5, acento, 0.5);
      else {
        // Longitud de la curva, para trazar sólo lo recorrido.
        var largo = 0, px = a[0], py = a[1];
        for (var i = 1; i <= 48; i++) {
          var s = i / 48, v = 1 - s;
          var qx = v * v * a[0] + 2 * v * s * c[0] + s * s * b[0], qy = v * v * a[1] + 2 * v * s * c[1] + s * s * b[1];
          largo += Math.hypot(qx - px, qy - py); px = qx; py = qy;
        }
        ctx.save();
        ctx.globalAlpha = 0.5; ctx.strokeStyle = acento; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.setLineDash([viajado * largo, largo * 1.5]);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]); ctx.stroke();
        ctx.restore();
      }
      ctCirculo(ctx, tx, ty, q.viajeHalo * e.sc, acento, 0.18 * ctClamp(viajado * 8, 0, 1) * (1 - viajado * 0.6));
      ctCirculo(ctx, tx, ty, q.viaje * e.sc, acento, ctClamp(viajado * 8, 0, 1));
      ctCirculo(ctx, a[0], a[1], q.origen * e.sc, CT_BLANCO, 0.55 * ctClamp((T - C.Mapa - 0.75) * 3, 0, 1));
      destino = b;
    }
    var grupo = ctClamp((T - t1 + 0.1) * 4, 0, 1);
    ctCirculo(ctx, destino[0], destino[1], (q.halo[0] * halo + q.halo[1]) * e.sc, acento, grupo * 0.2 * (1 - halo) * haloOn);
    ctCirculo(ctx, destino[0], destino[1], q.punto * e.sc * salta, acento, grupo);
    var etq = viaje ? (r.etq || (e.ancho ? [-24, 9, 'end'] : [-24 * m, -32 * m, 'end'])) : [24, 9, 'start'];
    var rotulo = (viaje ? (d.rotulo || r.rotulo) : 'Oviedo').toUpperCase();
    ctx.save();
    ctx.globalAlpha *= grupo * ctClamp((T - t1 + (viaje ? 0.05 : 0)) * 3, 0, 1);
    ctTexto(ctx, rotulo, destino[0] + etq[0] * e.sc, {
      fam: ct.fam, peso: 700, tam: q.fuente * e.sc, esp: q.esp * e.sc, base: destino[1] + etq[1] * e.sc,
      alinear: etq[2] === 'end' ? 'right' : etq[2] === 'middle' ? 'center' : 'left'
    });
    ctx.restore();
    ctx.restore();
  }
  function ctMapaResultado(ctx, T, C, d){
    if (!ct.mapas) return;
    var M = ctMapaDe(d), g = M.g;
    if (!g) return;
    var e = ctEncajeResultado(g, M.clave), rt = ctRutas(M.clave, g, e);
    var aparece = ctAnim(T, 0, 1, C.Mapa + 0.05, C.Mapa + 0.6, ctE.outCubic);
    var traza = ctAnim(T, 1, 0, C.Mapa + 0.1, C.Mapa + 0.85, ctE.inOutQuart);
    var dentro = ctAnim(T, 0, 1, C.Mapa + 0.35, C.Mapa + 0.8, ctE.outCubic);
    var crece = ctAnim(T, 1.06, 1, 0, C.Cartel, ctE.outSine);
    ctx.save();
    var ox = e.L + e.W * 0.5, oy = e.T + e.H * 0.35;
    ctx.translate(ox, oy); ctx.scale(crece, crece); ctx.translate(-ox, -oy);
    // De fondo sólo se marcan los concejos; las provincias, como en el diseño, no.
    ctSiluetas(ctx, rt, g, 0.07 * aparece, g.tipo === 'concejos' ? 0.13 * dentro : 0, 0.24, traza);
    ctx.restore();
  }

  // ── Piezas comunes ────────────────────────────────────────────────────────
  // Fondo: degradado radial del diseño (128% × 78% en 50% 30%).
  function ctFondo(ctx){
    ctx.fillStyle = CT_NAVY; ctx.fillRect(0, 0, CT_W, CT_H);
    var rx = 1.28 * CT_W, ry = 0.78 * CT_H, cx = 0.5 * CT_W, cy = 0.3 * CT_H;
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(1, ry / rx);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, CT_TINT); g.addColorStop(0.64, CT_NAVY);
    ctx.fillStyle = g;
    ctx.fillRect(-cx, -cy * rx / ry, CT_W, CT_H * rx / ry);
    ctx.restore();
  }
  // Cámara casi quieta: un empuje lento hacia el cartel final.
  function ctCamara(ctx, T, C, desde){
    var s = ctAnim(T, desde, 1, 0, C.Cartel, ctE.inOutCubic), ty = ctAnim(T, 16, 0, 0, C.Cartel, ctE.inOutCubic);
    ctx.translate(CT_W * 0.5, CT_H * 0.45); ctx.scale(s, s); ctx.translate(-CT_W * 0.5, -CT_H * 0.45 + ty);
  }
  function ctCabecera(ctx, T, C, dur, derecha, retraso){
    var a = ctEntra(T, C.Mapa, dur, -14);
    ctx.save();
    ctx.globalAlpha *= a.a; ctx.translate(0, a.y);
    ctImg(ctx, ct.im.vetusta, CT_M, 54, 96, 96, 1);
    ctTexto(ctx, 'BALONMANO VETUSTA', CT_M + 96 + 16, { fam: ct.fam, peso: 700, tam: 24, esp: 24 * 0.2, centro: 54 + 48 });
    ctx.restore();
    var b = ctEntra(T, C.Mapa + retraso, dur, -14);
    ctx.save();
    ctx.translate(0, b.y);
    ctImg(ctx, derecha, CT_W - CT_M - 96, 54, 96, 96, b.a);
    ctx.restore();
  }
  function ctFundido(ctx, T, C){
    var fuera = ctAnim(T, 0, 1, C.total - 1.0, C.total, ctE.inOutCubic);
    if (fuera > 0) { ctx.save(); ctx.globalAlpha = fuera; ctx.fillStyle = CT_NAVY; ctx.fillRect(0, 0, CT_W, CT_H); ctx.restore(); }
  }
  var CT_CHINCHETA = null;

  // ── Previa ────────────────────────────────────────────────────────────────
  function ctPrevia(ctx, T){
    var C = ctCues('previa'), d = ct.d.previa, acento = CT_ACENTOS[ct.acento] || CT_ACENTOS.amarillo;
    var M = ct.mapas ? ctMapaDe(d) : null;
    var alto = M && M.g && M.g.h / M.g.w >= 0.6;        // mapa alto: todo sube un poco
    var yTit = alto ? 196 : 260, yCita = alto ? 945 : 916, yFecha = alto ? 1055 : 1026;
    var BEBAS = '"Bebas Neue"';
    ctFondo(ctx);
    ctx.save();
    ctCamara(ctx, T, C, 1.055);
    ctMapaPrevia(ctx, T, C, d, acento);
    ctVelo(ctx, 0, 760, CT_W, 590, [[0, 0], [0.36, 0.34], [0.66, 0.58], [1, 0.72]]);
    ctVelo(ctx, 0, 0, CT_W, 300, [[0, 0.9], [1, 0]]);

    // Titular
    ctTelon(ctx, T, C.Titular + 0.05, 0.9, CT_M, yTit, CT_W - CT_M * 2, 112, function(){
      ctTexto(ctx, 'PRIMERA NACIONAL', CT_M, {
        fam: BEBAS, tam: 122, alto: 122 * 0.88, esp: 122 * 0.005, arriba: yTit,
        sombras: [[0, 22, 48, 'rgba(0,0,0,0.82)'], [0, 4, 14, 'rgba(0,0,0,0.5)']]
      });
    });
    ctTelon(ctx, T, C.Titular + 0.35, 0.8, CT_M, yTit + 126, CT_W - CT_M * 2, 50, function(){
      ctTexto(ctx, 'Jornada ' + (d.jornada || ''), CT_M, {
        fam: ct.fam, peso: 500, tam: 40, alto: 44, esp: 40 * 0.04, arriba: yTit + 126, color: acento,
        sombras: [[0, 12, 30, 'rgba(0,0,0,0.6)']]
      });
    });

    // Sede, fecha y hora
    var ch = ctEntra(T, C.Cita + 0.05, 0.5, 0);
    if (ch.a > 0) {
      if (!CT_CHINCHETA) CT_CHINCHETA = new Path2D('M12 0C5.4 0 0 5.4 0 12c0 9.2 12 20 12 20s12-10.8 12-20C24 5.4 18.6 0 12 0z');
      ctx.save();
      ctx.globalAlpha *= ch.a;
      ctx.translate(CT_M, yCita + 6); ctx.scale(27 / 24, 27 / 24);
      ctx.fillStyle = acento; ctx.fill(CT_CHINCHETA);
      ctx.fillStyle = CT_NAVY; ctx.beginPath(); ctx.arc(12, 12, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    var sede = ctEntra(T, C.Cita + 0.15, 0.6, 16);
    ctx.save();
    ctx.globalAlpha *= sede.a; ctx.translate(0, sede.y);
    ctTexto(ctx, d.pabellon, CT_M + 27 + 16, { fam: ct.fam, peso: 700, tam: 40, alto: 44, esp: -0.4, arriba: yCita });
    ctx.restore();
    ctTelon(ctx, T, C.Cita + 0.45, 0.8, CT_M - 20, yFecha, 700, 114, function(){
      ctTexto(ctx, d.fecha, CT_M, { fam: BEBAS, tam: 120, alto: 120 * 0.92, esp: 1.2, arriba: yFecha });
    });
    ctTelon(ctx, T, C.Cita + 0.75, 0.8, CT_M - 20, yFecha + 114, 700, 114, function(){
      ctTexto(ctx, d.hora, CT_M, { fam: BEBAS, tam: 120, alto: 120 * 0.92, esp: 1.2, arriba: yFecha + 114, color: acento });
    });

    // Escudos: primero el local, después el visitante
    var SZ = 270, CY = 1140, r = ctRival(d.rival), tam = (r && r.tam) || 260;
    var inA = ctAnim(T, 0, 1, C.Titular + 0.25, C.Titular + 1.1, ctE.outCubic);
    var inB = ctAnim(T, 0, 1, C.Titular + 0.6, C.Titular + 1.45, ctE.outCubic);
    var deriva = Math.sin(Math.min(T, C.Cartel) * 0.9) * 3;
    var esc = ct.im['esc:' + d.rival];
    // El del rival se apoya abajo, a la altura del nuestro; si es apaisado
    // (el del Grupo Covadonga) ocupa todo el ancho y se centra.
    var ancho = ctApaisado(esc), ew = ancho ? SZ : tam, eh = ancho ? 145 : tam;
    var ey = (ancho ? CY - 72 : CY + SZ / 2 - tam) - deriva;
    if (d.casa) {
      ctImg(ctx, ct.im.vetusta, 497 + 300 * (1 - inA), CY - SZ / 2 + deriva, SZ, SZ, ctClamp(inA * 1.8, 0, 1));
      ctImg(ctx, esc, 787 + 340 * (1 - inB), ey, ew, eh, ctClamp(inB * 1.8, 0, 1), true);
    } else {
      ctImg(ctx, ct.im.vetusta, 787 + 300 * (1 - inB), CY - SZ / 2 + deriva, SZ, SZ, ctClamp(inB * 1.8, 0, 1));
      ctImg(ctx, esc, 497 + SZ - ew + 340 * (1 - inA), ey, ew, eh, ctClamp(inA * 1.8, 0, 1), true);
    }

    ctCabecera(ctx, T, C, 0.6, ct.im.rfebm, 0.12);
    if (d.cierre) {
      var ci = ctEntra(T, C.Titular + 1.0, 0.7, 12);
      ctx.save();
      ctx.globalAlpha *= ci.a; ctx.translate(0, ci.y);
      ctTexto(ctx, d.cierre.toUpperCase(), CT_M, { fam: ct.fam, peso: 500, tam: 22, esp: 22 * 0.16, arriba: 800, color: acento });
      ctx.restore();
    }
    ctx.restore();
    ctFundido(ctx, T, C);
  }

  // ── Resultado ─────────────────────────────────────────────────────────────
  // Parte en dos líneas un nombre que no cabe en su columna.
  function ctLineas(ctx, txt, o, max){
    ctx.font = (o.peso || 400) + ' ' + o.tam + 'px ' + o.fam;
    if (ctLetras(ctx, txt, o.esp).ancho <= max) return [txt];
    var p = txt.split(' '), mejor = null;
    for (var i = 1; i < p.length; i++) {
      var a = p.slice(0, i).join(' '), b = p.slice(i).join(' ');
      var w = Math.max(ctLetras(ctx, a, o.esp).ancho, ctLetras(ctx, b, o.esp).ancho);
      if (!mejor || w < mejor[0]) mejor = [w, a, b];
    }
    return mejor ? [mejor[1], mejor[2]] : [txt];
  }
  function ctColumna(ctx, T, C, cx, retraso, img, nombre, goles, color){
    var entra = ctAnim(T, 0, 1, C.Marcador + retraso, C.Marcador + retraso + 0.85, ctE.outCubic);
    var sube = ctAnim(T, 0, goles, C.Marcador + retraso + 0.35, C.Marcador + retraso + 1.25, ctE.outQuart);
    var aw = ctApaisado(img) ? 310 : 200;               // los apaisados, en una caja más ancha
    ctImg(ctx, img, cx - aw / 2, 460 + 26 * (1 - entra), aw, 200, ctClamp(entra * 1.8, 0, 1));
    var n = ctEntra(T, C.Marcador + retraso + 0.2, 0.6, 14);
    var o = { fam: ct.fam, peso: 700, tam: 26, esp: 26 * 0.2, alto: 32.5, color: CT_MUTED, alinear: 'center' };
    var lineas = ctLineas(ctx, nombre.toUpperCase(), o, 350);   // la columna mide 400: que no roce la raya
    ctx.save();
    ctx.globalAlpha *= n.a; ctx.translate(0, n.y);
    lineas.forEach(function(l, i){
      o.arriba = 686 + (66 - lineas.length * 32.5) / 2 + i * 32.5;
      ctTexto(ctx, l, cx, o);
    });
    ctx.restore();
    ctx.save();
    ctx.globalAlpha *= ctClamp((entra - 0.25) * 3, 0, 1);
    ctTexto(ctx, String(Math.round(sube)), cx, {
      fam: '"Bebas Neue"', tam: 250, alto: 250 * 0.82, esp: 1.25, arriba: 778, color: color, alinear: 'center',
      sombras: [[0, 22, 48, 'rgba(0,0,0,0.8)']]
    });
    ctx.restore();
  }
  function ctResultado(ctx, T){
    var C = ctCues('resultado'), d = ct.d.resultado, acento = CT_ACENTOS[ct.acento] || CT_ACENTOS.amarillo;
    var r = ctRival(d.rival), gv = +d.gv || 0, gr = +d.gr || 0;
    var nombre = d.corto || (r ? r.corto : 'Rival'), esc = ct.im['esc:' + d.rival];
    ctFondo(ctx);
    ctx.save();
    ctCamara(ctx, T, C, 1.05);
    ctMapaResultado(ctx, T, C, d);
    ctVelo(ctx, 0, 620, CT_W, 730, [[0, 0], [0.32, 0.7], [0.6, 0.96], [1, 1]]);
    ctVelo(ctx, 0, 0, CT_W, 320, [[0, 0.92], [1, 0]]);
    ctCabecera(ctx, T, C, 0.38, ct.im.iso, 0.08);

    ctTelon(ctx, T, C.Rotulo + 0.1, 0.5, CT_M, 291, CT_W - CT_M * 2, 112, function(){
      ctTexto(ctx, 'FINAL DEL PARTIDO', CT_W / 2, { fam: '"Bebas Neue"', tam: 120, alto: 108, esp: 1.2, arriba: 291, alinear: 'center' });
    });

    // El local a la izquierda. Los goles del Vetusta, en el color de acento.
    if (d.casa) {
      ctColumna(ctx, T, C, 340, 0.1, ct.im.vetusta, 'Vetusta', gv, acento);
      ctColumna(ctx, T, C, 740, 0.35, esc, nombre, gr, CT_BLANCO);
    } else {
      ctColumna(ctx, T, C, 340, 0.1, esc, nombre, gr, CT_BLANCO);
      ctColumna(ctx, T, C, 740, 0.35, ct.im.vetusta, 'Vetusta', gv, acento);
    }
    var regla = ctAnim(T, 0, 1, C.Marcador + 0.5, C.Marcador + 1.4, ctE.outQuart);
    if (regla > 0) {
      var alto = 500 * regla, y0 = 720 - alto / 2, g = ctx.createLinearGradient(0, y0, 0, y0 + alto);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.22, 'rgba(255,255,255,0.28)');
      g.addColorStop(0.78, 'rgba(255,255,255,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(CT_W / 2 - 1, y0, 2, alto);
    }

    var comp = { fam: ct.fam, peso: 700, tam: 26, esp: 26 * 0.28, color: acento, alinear: 'center' };
    ctTelon(ctx, T, C.Cierre + 0.05, 0.85, CT_M, 1100, CT_W - CT_M * 2, 52, function(){
      comp.arriba = 1100; ctTexto(ctx, 'PRIMERA NACIONAL', CT_W / 2, comp);
    });
    ctTelon(ctx, T, C.Cierre + 0.25, 0.85, CT_M, 1152, CT_W - CT_M * 2, 52, function(){
      comp.arriba = 1152; ctTexto(ctx, 'JORNADA ' + (d.jornada || ''), CT_W / 2, comp);
    });
    var pie = ctEntra(T, C.Cierre + 0.5, 0.6, 14);
    ctx.save();
    ctx.globalAlpha *= pie.a; ctx.translate(0, pie.y);
    ctTexto(ctx, (d.pie || '').toUpperCase(), CT_W / 2, { fam: ct.fam, peso: 500, tam: 26, esp: 26 * 0.12, arriba: 1204, color: CT_MUTED, alinear: 'center' });
    ctx.restore();
    ctx.restore();
    ctFundido(ctx, T, C);
  }

  function ctDibujar(ctx, T){
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    if (ct.tipo === 'previa') ctPrevia(ctx, T); else ctResultado(ctx, T);
  }

  // ── MP4 mínimo: un vídeo H.264, sin audio ─────────────────────────────────
  function mp4Caja(tipo){
    var partes = Array.prototype.slice.call(arguments, 1), n = 8;
    partes.forEach(function(p){ n += p.length; });
    var b = new Uint8Array(n);
    new DataView(b.buffer).setUint32(0, n);
    for (var i = 0; i < 4; i++) b[4 + i] = tipo.charCodeAt(i);
    var o = 8;
    partes.forEach(function(p){ b.set(p, o); o += p.length; });
    return b;
  }
  function mp4U32(){
    var b = new Uint8Array(arguments.length * 4), v = new DataView(b.buffer);
    for (var i = 0; i < arguments.length; i++) v.setUint32(i * 4, arguments[i] >>> 0);
    return b;
  }
  function mp4U16(){
    var b = new Uint8Array(arguments.length * 2), v = new DataView(b.buffer);
    for (var i = 0; i < arguments.length; i++) v.setUint16(i * 2, arguments[i] & 0xffff);
    return b;
  }
  function mp4Txt(s){ var b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
  // muestras: [{ datos: Uint8Array, clave: bool, pts: microsegundos }], en orden de codificación.
  function mp4Montar(muestras, avcC, ancho, alto, fps, color){
    var N = muestras.length, ESCALA = fps * 1000, PASO = 1000;
    var durMedia = N * PASO, durMs = Math.round(N * 1000 / fps);
    var MATRIZ = mp4U32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
    // Si el codificador reordena fotogramas, cada muestra lleva su desfase.
    var desfases = muestras.map(function(m, i){ return Math.round(m.pts * ESCALA / 1e6) - i * PASO; });
    var minimo = Math.min.apply(null, desfases), reordena = desfases.some(function(v){ return v !== desfases[0]; });
    // Entrada de muestra «avc1»: 6 bytes reservados, índice de datos y la parte visual.
    var entrada = [new Uint8Array(6), mp4U16(1), mp4U16(0, 0), mp4U32(0, 0, 0), mp4U16(ancho, alto), mp4U32(0x480000, 0x480000, 0), mp4U16(1),
      new Uint8Array(32), mp4U16(0x18, 0xffff), mp4Caja('avcC', avcC)];
    if (color) entrada.push(mp4Caja('colr', mp4Txt('nclx'), mp4U16(color[0], color[1], color[2]), new Uint8Array([color[3] ? 0x80 : 0])));
    entrada.push(mp4Caja('pasp', mp4U32(1, 1)));
    var claves = [];
    muestras.forEach(function(m, i){ if (m.clave) claves.push(i + 1); });
    var tablas = [
      mp4Caja('stsd', mp4U32(0, 1), mp4Caja.apply(null, ['avc1'].concat(entrada))),
      mp4Caja('stts', mp4U32(0, 1, N, PASO))
    ];
    if (reordena) tablas.push(mp4Caja('ctts', mp4U32(0, N), mp4U32.apply(null, [].concat.apply([], desfases.map(function(v){ return [1, v - minimo]; })))));
    tablas.push(
      mp4Caja('stss', mp4U32(0, claves.length), mp4U32.apply(null, claves)),
      mp4Caja('stsc', mp4U32(0, 1, 1, N, 1)),
      mp4Caja('stsz', mp4U32(0, 0, N), mp4U32.apply(null, muestras.map(function(m){ return m.datos.length; })))
    );
    var ftyp = mp4Caja('ftyp', mp4Txt('isom'), mp4U32(0x200), mp4Txt('isomiso2avc1mp41'));
    function moov(desplazamiento){
      var stbl = mp4Caja.apply(null, ['stbl'].concat(tablas, [mp4Caja('stco', mp4U32(0, 1, desplazamiento))]));
      var minf = mp4Caja('minf',
        mp4Caja('vmhd', mp4U32(1), mp4U16(0, 0, 0, 0)),
        mp4Caja('dinf', mp4Caja('dref', mp4U32(0, 1), mp4Caja('url ', mp4U32(1)))),
        stbl);
      var mdia = mp4Caja('mdia',
        mp4Caja('mdhd', mp4U32(0, 0, 0, ESCALA, durMedia), mp4U16(0x55c4, 0)),
        mp4Caja('hdlr', mp4U32(0, 0), mp4Txt('vide'), mp4U32(0, 0, 0), mp4Txt('VideoHandler'), new Uint8Array(1)),
        minf);
      var pista = [
        mp4Caja('tkhd', mp4U32(3, 0, 0, 1, 0, durMs, 0, 0), mp4U16(0, 0, 0, 0), MATRIZ, mp4U32(ancho << 16, alto << 16))
      ];
      if (reordena) pista.push(mp4Caja('edts', mp4Caja('elst', mp4U32(0, 1, durMs, -minimo, 0x10000))));
      pista.push(mdia);
      return mp4Caja('moov',
        mp4Caja('mvhd', mp4U32(0, 0, 0, 1000, durMs, 0x10000), mp4U16(0x100, 0), mp4U32(0, 0), MATRIZ, mp4U32(0, 0, 0, 0, 0, 0, 2)),
        mp4Caja.apply(null, ['trak'].concat(pista)));
    }
    // El índice va delante de los datos, para que el vídeo empiece a verse antes.
    var tam = moov(0).length;
    var cabecera = moov(ftyp.length + tam + 8);
    var total = 0;
    muestras.forEach(function(m){ total += m.datos.length; });
    var partes = [ftyp, cabecera, mp4U32(total + 8), mp4Txt('mdat')].concat(muestras.map(function(m){ return m.datos; }));
    return new Blob(partes, { type: 'video/mp4' });
  }
  var MP4_COLOR = {
    primarias: { bt709: 1, bt470bg: 5, smpte170m: 6 },
    curva: { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 },
    matriz: { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 }
  };

  // ── Exportación ───────────────────────────────────────────────────────────
  function ctNombre(ext){
    var d = ct.d[ct.tipo];
    return ct.tipo + (d.jornada ? '-j' + d.jornada : '') + '-' + d.rival + '.' + ext;
  }
  function ctNota(t, mal){
    var n = document.getElementById('ct-nota');
    n.textContent = t || ''; n.className = mal ? 'nota msg bad' : 'nota';
  }
  function ctCodec(){
    var base = { width: CT_W, height: CT_H, bitrate: 10000000, framerate: CT_FPS, avc: { format: 'avc' } };
    var lista = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'];
    function probar(i){
      if (i >= lista.length) return Promise.resolve(null);
      var cfg = Object.assign({ codec: lista[i] }, base);
      return VideoEncoder.isConfigSupported(cfg).then(function(r){ return r && r.supported ? cfg : probar(i + 1); }).catch(function(){ return probar(i + 1); });
    }
    return probar(0);
  }
  function ctVideo(){
    if (ct.exportando) return;
    if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
      ctNota('Este navegador no puede generar el vídeo. Prueba con Chrome, Edge o Safari actualizados.', true);
      return;
    }
    var boton = document.getElementById('ct-video');
    var vista = document.getElementById('vista-cartel');
    ct.exportando = true; boton.disabled = true; vista.classList.add('ct-ocupado');
    ctNota('Preparando el vídeo…');
    var C = ctCues(ct.tipo), N = Math.round(C.total * CT_FPS);
    var lienzo = document.createElement('canvas');
    lienzo.width = CT_W; lienzo.height = CT_H;
    var ctx = lienzo.getContext('2d');
    var muestras = [], avcC = null, color = null, fallo = null, codificador = null;
    function fin(error){
      ct.exportando = false; boton.disabled = false; vista.classList.remove('ct-ocupado');
      try { if (codificador && codificador.state !== 'closed') codificador.close(); } catch (e) {}
      if (error) ctNota('No se ha podido generar el vídeo (' + error + ').', true);
    }
    Promise.all([ctPreparar(), ctCodec()]).then(function(r){
      var cfg = r[1];
      if (!cfg) { fin('el navegador no codifica H.264 a este tamaño'); return; }
      codificador = new VideoEncoder({
        output: function(trozo, meta){
          var datos = new Uint8Array(trozo.byteLength);
          trozo.copyTo(datos);
          muestras.push({ datos: datos, clave: trozo.type === 'key', pts: trozo.timestamp });
          var dc = meta && meta.decoderConfig;
          if (dc && dc.description && !avcC) avcC = new Uint8Array(dc.description instanceof ArrayBuffer ? dc.description : dc.description.buffer.slice(dc.description.byteOffset, dc.description.byteOffset + dc.description.byteLength));
          if (dc && dc.colorSpace && !color) {
            var cs = dc.colorSpace;
            if (MP4_COLOR.primarias[cs.primaries] && MP4_COLOR.curva[cs.transfer] && MP4_COLOR.matriz[cs.matrix] != null)
              color = [MP4_COLOR.primarias[cs.primaries], MP4_COLOR.curva[cs.transfer], MP4_COLOR.matriz[cs.matrix], !!cs.fullRange];
          }
        },
        error: function(e){ fallo = e && e.message ? e.message : 'error del codificador'; }
      });
      codificador.configure(cfg);
      var i = 0;
      function paso(){
        if (fallo) { fin(fallo); return; }
        if (i >= N) {
          codificador.flush().then(function(){
            if (fallo || !avcC || !muestras.length) { fin(fallo || 'sin datos'); return; }
            guardarArchivo(mp4Montar(muestras, avcC, CT_W, CT_H, CT_FPS, color), ctNombre('mp4'));
            ctRecordar();
            fin();
            ctNota('Vídeo descargado: ' + C.total.toFixed(0) + ' segundos, ' + CT_W + '×' + CT_H + '.');
          }).catch(function(e){ fin(e && e.message ? e.message : 'error al cerrar'); });
          return;
        }
        // No se adelanta al codificador: si tiene cola, se le espera.
        if (codificador.encodeQueueSize > 3) { setTimeout(paso, 4); return; }
        ctDibujar(ctx, i / CT_FPS);
        var f = new VideoFrame(lienzo, { timestamp: Math.round(i * 1e6 / CT_FPS), duration: Math.round(1e6 / CT_FPS) });
        codificador.encode(f, { keyFrame: i % CT_FPS === 0 });
        f.close();
        i++;
        if (i % 6 === 0) { ctNota('Generando el vídeo… ' + Math.round(i * 100 / N) + ' %'); setTimeout(paso, 0); }
        else paso();
      }
      paso();
    }).catch(function(e){ fin(e && e.message ? e.message : 'error'); });
  }
  // La imagen fija es el cartel ya asentado, antes del fundido final.
  function ctFoto(){
    var boton = document.getElementById('ct-imagen');
    boton.disabled = true;
    ctPreparar().then(function(){
      var lienzo = document.createElement('canvas');
      lienzo.width = CT_W; lienzo.height = CT_H;
      ctDibujar(lienzo.getContext('2d'), ctCues(ct.tipo).Cartel + 0.5);
      lienzo.toBlob(function(b){
        boton.disabled = false;
        if (!b) { ctNota('No se ha podido generar la imagen.', true); return; }
        guardarArchivo(b, ctNombre('jpg'));
        ctRecordar();
      }, 'image/jpeg', 0.94);
    });
  }
  // La sede de la previa se guarda para proponerla en el pie del resultado.
  function ctRecordar(){
    if (ct.tipo !== 'previa') return;
    try { localStorage.setItem('bmv-cartel-previa', JSON.stringify({ jornada: ct.d.previa.jornada, pabellon: ct.d.previa.pabellon })); } catch (e) {}
  }

  // ── Datos de la federación ────────────────────────────────────────────────
  function ctPabellon(n){
    n = String(n || '').replace(/\s+/g, ' ').trim();
    if (/florida arena/i.test(n)) return 'Florida Arena';
    return n.replace(/^pabellon\b/i, 'Pabellón').replace(/^polideportivo municipal\b/i, 'Polideportivo');
  }
  function ctDiaMes(f){ var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(f || ''); return m ? m[3] + '/' + m[2] : ''; }
  function ctRellenar(tipo){
    var j = ct.fed;
    if (!j || !j.ok) return false;
    if (tipo === 'previa') {
      var p = j.proximo, d = ct.d.previa;
      if (!p || !p.local) return false;
      var cal = (j.calendario || [])[0] || {};
      var r = ctRivalPorNombre(p.es_local ? p.visitante.nombre : p.local.nombre);
      d.casa = !!p.es_local; d.jornada = String(p.jornada || '');
      d.rival = r ? r.id : 'otro';
      d.fecha = p.fecha_por_definir ? '' : ctDiaMes(p.fecha);
      d.hora = p.fecha_por_definir ? '' : String(p.fecha || '').slice(11, 16);
      d.pabellon = (!d.casa && r && r.pabellon) || ctPabellon(cal.jornada === p.jornada ? cal.pabellon : '') || (d.casa ? CT_CASA : '');
      d.rotulo = r ? r.rotulo : '';
      return true;
    }
    var u = (j.resultados || [])[0], e = ct.d.resultado;
    if (!u) return false;
    var rv = ctRivalPorNombre(u.rival);
    e.casa = !!u.es_local; e.jornada = String(u.jornada || '');
    e.rival = rv ? rv.id : 'otro';
    e.gv = String(u.goles_vetusta); e.gr = String(u.goles_rival);
    e.corto = rv ? rv.corto : '';
    var sede = '';
    try { var g = JSON.parse(localStorage.getItem('bmv-cartel-previa') || 'null'); if (g && g.jornada === e.jornada) sede = g.pabellon; } catch (x) {}
    if (!sede) sede = e.casa ? CT_CASA : ((rv && rv.pabellon) || '');
    e.pie = [sede, ctDiaMes(u.fecha)].filter(Boolean).join(' · ');
    return true;
  }

  // ── Controles ─────────────────────────────────────────────────────────────
  var CT_CAMPOS = {
    previa: ['jornada', 'pabellon', 'fecha', 'hora', 'rotulo', 'cierre'],
    resultado: ['jornada', 'gv', 'gr', 'corto', 'pie']
  };
  function ctVolcar(){
    var d = ct.d[ct.tipo];
    document.querySelectorAll('[data-ct-solo]').forEach(function(x){ x.hidden = x.dataset.ctSolo !== ct.tipo; });
    document.getElementById('ct-rival').value = d.rival;
    document.querySelectorAll('[data-ct-campo]').forEach(function(x){ x.classList.toggle('on', (x.dataset.ctCampo === 'casa') === d.casa); });
    document.querySelectorAll('[data-ct-tipo]').forEach(function(x){ x.classList.toggle('on', x.dataset.ctTipo === ct.tipo); });
    CT_CAMPOS[ct.tipo].forEach(function(k){ document.getElementById('ct-' + ct.tipo + '-' + k).value = d[k] || ''; });
    document.getElementById('ct-rotulo-caja').hidden = d.casa;
    document.getElementById('ct-otro').hidden = d.rival !== 'otro';
    var C = ctCues(ct.tipo), barra = document.getElementById('ct-tiempo');
    barra.max = C.total;
    ctNota('');
  }
  // Al cambiar de rival o de campo se proponen sus datos conocidos.
  function ctPorDefecto(){
    var d = ct.d[ct.tipo], r = ctRival(d.rival);
    if (ct.tipo === 'previa') {
      d.rotulo = r ? r.rotulo : '';
      d.pabellon = d.casa ? CT_CASA : ((r && r.pabellon) || '');
    } else {
      d.corto = r ? r.corto : '';
    }
  }
  function ctRefrescar(){
    ctPreparar().then(function(){ if (!ct.jugando) ctPintarUna(); });
    ctArrancar();
  }
  function ctPintarUna(){
    var l = document.getElementById('ct-lienzo');
    if (l) ctDibujar(l.getContext('2d'), ct.T);
  }
  function ctBucle(ahora){
    ct.raf = null;
    var v = document.getElementById('vista-cartel');
    if (!v || v.hidden) return;                       // se para al salir de la sección
    if (ct.jugando && !ct.exportando) {
      var C = ctCues(ct.tipo);
      ct.T = ((ahora - ct.t0) / 1000) % C.total;
      if (ct.T < 0) ct.T = 0;
      document.getElementById('ct-tiempo').value = ct.T;
    }
    if (!ct.exportando) ctPintarUna();
    ct.raf = requestAnimationFrame(ctBucle);
  }
  function ctArrancar(){
    if (ct.raf) return;
    ct.t0 = performance.now() - ct.T * 1000;
    ct.raf = requestAnimationFrame(ctBucle);
  }
  function ctCargar(){
    if (!ct.cargado) {
      ct.cargado = true;
      var s = document.getElementById('ct-rival');
      CT_RIVALES.forEach(function(r){
        var o = document.createElement('option');
        o.value = r.id; o.textContent = r.corto;
        s.appendChild(o);
      });
      var otro = document.createElement('option');
      otro.value = 'otro'; otro.textContent = 'Otro (con su escudo)';
      s.appendChild(otro);
      ctPorDefecto();
      api('/admin/senior').then(function(r){ return r.json(); }).then(function(j){
        ct.fed = j;
        ctRellenar('previa'); ctRellenar('resultado');
        ctVolcar(); ctRefrescar();
      }).catch(function(){});
    }
    ctVolcar();
    ctRefrescar();
  }

  document.querySelectorAll('[data-ct-tipo]').forEach(function(b){
    b.addEventListener('click', function(){ ct.tipo = b.dataset.ctTipo; ct.T = 0; ct.t0 = performance.now(); ctVolcar(); ctRefrescar(); });
  });
  document.querySelectorAll('[data-ct-acento]').forEach(function(b){
    b.addEventListener('click', function(){
      ct.acento = b.dataset.ctAcento;
      document.querySelectorAll('[data-ct-acento]').forEach(function(x){ x.classList.toggle('on', x === b); });
      ctRefrescar();
    });
  });
  document.querySelectorAll('[data-ct-campo]').forEach(function(b){
    b.addEventListener('click', function(){ ct.d[ct.tipo].casa = b.dataset.ctCampo === 'casa'; ctPorDefecto(); ctVolcar(); ctRefrescar(); });
  });
  document.getElementById('ct-rival').addEventListener('change', function(){
    ct.d[ct.tipo].rival = this.value; ctPorDefecto(); ctVolcar(); ctRefrescar();
  });
  Object.keys(CT_CAMPOS).forEach(function(tipo){
    CT_CAMPOS[tipo].forEach(function(k){
      document.getElementById('ct-' + tipo + '-' + k).addEventListener('input', function(){
        ct.d[tipo][k] = this.value;
        if (!ct.jugando) ctPintarUna();
      });
    });
  });
  document.getElementById('ct-rellenar').addEventListener('click', function(){
    var hecho = ctRellenar(ct.tipo);
    ctVolcar(); ctRefrescar();
    if (!hecho) ctNota('No hay datos de la federación para rellenar.', true);
  });
  document.getElementById('ct-play').addEventListener('click', function(){
    ct.jugando = !ct.jugando;
    this.textContent = ct.jugando ? 'Pausa' : 'Reproducir';
    ct.t0 = performance.now() - ct.T * 1000;
  });
  document.getElementById('ct-tiempo').addEventListener('input', function(){
    ct.T = +this.value; ct.jugando = false;
    document.getElementById('ct-play').textContent = 'Reproducir';
    ctPintarUna();
  });
  document.getElementById('ct-video').addEventListener('click', ctVideo);
  document.getElementById('ct-imagen').addEventListener('click', ctFoto);
  // Escudo de un rival que no está en la lista: se lee en el navegador.
  document.getElementById('ct-escudo').addEventListener('change', function(){
    var f = this.files && this.files[0];
    this.value = '';
    if (!f) return;
    var lector = new FileReader();
    lector.onload = function(){
      ctImagen(lector.result).then(function(i){
        if (!i) { ctNota('No se ha podido abrir esa imagen.', true); return; }
        ct.im['esc:otro'] = i;
        if (!ct.jugando) ctPintarUna();
      });
    };
    lector.readAsDataURL(f);
  });
  // Tipografía del diseño: se guarda en este navegador (IndexedDB) y no se sube.
  document.getElementById('ct-fuente').addEventListener('change', function(){
    var archivos = Array.prototype.slice.call(this.files || []);
    this.value = '';
    if (!archivos.length) return;
    Promise.all(archivos.map(function(f){
      var peso = /bold/i.test(f.name) ? 700 : /medium/i.test(f.name) ? 500 : /book|regular/i.test(f.name) ? 400 : 0;
      if (!peso) return false;
      return f.arrayBuffer().then(function(buf){
        return ctUsarFuente(peso, buf.slice(0)).then(function(ok){
          if (!ok) return false;
          return ctBase().then(function(bd){
            if (bd) try { bd.transaction('fuentes', 'readwrite').objectStore('fuentes').put(buf, String(peso)); } catch (e) {}
            return true;
          });
        });
      });
    })).then(function(r){
      ctFamilia();
      if (!r.some(Boolean)) ctNota('No se ha reconocido ninguna tipografía: los archivos deben llamarse …Book, …Medium y …Bold.', true);
      if (!ct.jugando) ctPintarUna();
    });
  });
`;
