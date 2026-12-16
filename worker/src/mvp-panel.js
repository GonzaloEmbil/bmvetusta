/**
 * Sección «MVP» del panel: las dos piezas del MVP del partido del senior,
 * con el diseño de Seinte Energía.
 *
 *  - Votación (historia 9:16): «¡Vota por el MVP del partido!» con los cuatro
 *    candidatos abajo.
 *  - Ganador (post 4:5): «MVP de la jornada N» con el jugador elegido, su
 *    nombre, apellido, dorsal y posición.
 *
 * Se dibuja en un <canvas> en el navegador y se descarga en JPG, como la
 * imagen de la semana. Los recortes de los jugadores, las tipografías
 * (Anton, Barlow Condensed y Permanent Marker), el grano, el logo de Seinte
 * y el escudo se cargan de balonmanovetusta.com/src/assets, que envía
 * cabeceras CORS: así el lienzo no queda «contaminado». Un jugador que no
 * esté en la lista se puede añadir con su recorte (PNG con fondo
 * transparente), que se lee en el navegador y no sale del equipo.
 *
 * Como el resto de módulos del panel, va en String.raw: sin comillas
 * invertidas ni «${». Usa api() y guardarArchivo() del panel.
 */
export const MVP_JS = String.raw`
  // ── MVP ───────────────────────────────────────────────────────────────────
  var MVP_WEB = 'https://balonmanovetusta.com/src/assets/';
  // Recortes de la plantilla. story: tamaño en la historia (y «dy», lo que
  // baja respecto a los demás); feed: posición y tamaño en el post, y «ap»,
  // el cuerpo del apellido, que en los largos es menor para que quepa.
  var MVP_JUGADORES = [
    { id: 'martin',  nombre: 'MARTÍN',   apellido: 'G. JONES',     dorsal: '8',  pos: 'EXTREMO DERECHO',   story: [568, 775],     feed: [386, 884, 1207, 150] },
    { id: 'saul',    nombre: 'SAÚL',     apellido: 'TORRECILLA',   dorsal: '10', pos: 'LATERAL DERECHO',   story: [490, 736],     feed: [460, 770, 1156, 132] },
    { id: 'kike',    nombre: 'KIKE',     apellido: 'FDEZ. OLMEDO', dorsal: '73', pos: 'EXTREMO IZQUIERDO', story: [474, 735],     feed: [432, 689, 1070, 108] },
    { id: 'gamonal', nombre: 'LUIS',     apellido: 'GAMONAL',      dorsal: '55', pos: 'PIVOTE',            story: [503, 774],     feed: [410, 701, 1079, 150] },
    { id: 'prieto',  nombre: 'JUAN',     apellido: 'PRIETO',       dorsal: '96', pos: 'PORTERO',           story: [494, 704, 16], feed: [427, 785, 1119, 150] },
    { id: 'pedro',   nombre: 'PEDRO',    apellido: 'ORIHUELA',     dorsal: '21', pos: 'CENTRAL',           story: [454, 754],     feed: [380, 706, 1174, 150] },
    { id: 'ondo',    nombre: 'CRISTIAN', apellido: 'ONDO',         dorsal: '11', pos: 'LATERAL DERECHO',   story: [472, 816],     feed: [415, 742, 1281, 150] },
    { id: 'lucas',   nombre: 'LUCAS',    apellido: 'ALONSO',       dorsal: '17', pos: 'EXTREMO DERECHO',   story: [557, 798],     feed: [350, 867, 1243, 150] },
    { id: 'jaime',   nombre: 'JAIME',    apellido: 'GONZÁLEZ',     dorsal: '4',  pos: 'LATERAL IZQUIERDO', story: [486, 722],     feed: [396, 784, 1165, 150] },
    { id: 'carlos',  nombre: 'CARLOS',   apellido: 'GARCÍA',       dorsal: '2',  pos: 'LATERAL IZQUIERDO', story: [582, 757],     feed: [346, 914, 1189, 150] },
    { id: 'chema',   nombre: 'CHEMA',    apellido: 'CARBAJO',      dorsal: '38', pos: 'CENTRAL DEFENSIVO', story: [463, 778],     feed: [476, 726, 1220, 150] },
    { id: 'revin',   nombre: 'MIKHAIL',  apellido: 'REVIN',        dorsal: '23', pos: 'LATERAL IZQUIERDO', story: [556, 748],     feed: [336, 907, 1220, 150] },
    { id: 'dani',    nombre: 'DANIEL',   apellido: 'FERNÁNDEZ',    dorsal: '16', pos: 'PORTERO',           story: [507, 750],     feed: [443, 702, 1040, 137] },
    // Recortados del retrato de su póster de fichaje o renovación, a la misma
    // escala de cara que los demás. Sin «ap»: el apellido se ajusta solo.
    { id: 'bayod',   nombre: 'LUIS',     apellido: 'BAYOD',        dorsal: '1',  pos: 'PORTERO',           story: [511, 822],      feed: [407, 772, 1242, 0] },
    { id: 'santos',  nombre: 'MANUEL',   apellido: 'SANTOS',       dorsal: '3',  pos: 'LATERAL IZQUIERDO', story: [501, 877, -9],  feed: [433, 731, 1280, 0] },
    { id: 'hugo',    nombre: 'HUGO',     apellido: 'RODRÍGUEZ',    dorsal: '24', pos: 'PIVOTE',            story: [509, 716, 8],   feed: [374, 796, 1118, 0] },
    { id: 'cano',    nombre: 'MARTÍN',   apellido: 'CANO',         dorsal: '25', pos: 'EXTREMO IZQUIERDO', story: [528, 777, -8],  feed: [425, 798, 1175, 0] },
    { id: 'dario',   nombre: 'DARÍO',    apellido: 'PALACIO',      dorsal: '41', pos: 'EXTREMO IZQUIERDO', story: [537, 919, -16], feed: [398, 748, 1280, 0] },
    { id: 'diego',   nombre: 'DIEGO',    apellido: 'REY',          dorsal: '89', pos: 'LATERAL IZQUIERDO', story: [502, 776, 10],  feed: [446, 759, 1174, 0] },
    { id: 'macias',  nombre: 'JUAN',     apellido: 'MACÍAS',       dorsal: '',   pos: 'CENTRAL',           story: [736, 906, -22], feed: [233, 944, 1163, 0] }
  ];
  // Centro de cada uno de los cuatro huecos de la historia, de izquierda a
  // derecha (el de la derecha queda por encima).
  var MVP_HUECOS = [184, 445, 625, 905];
  var MVP_ACENTOS = { amarillo: '#FCEA00', blanco: '#FFFFFF', naranja: '#F8A808' };
  var MVP_NARANJA = '#F08010';
  var MVP_NEGRO = '#0B0B0C';

  var mvp = {
    pieza: 'votacion',       // votacion | ganador
    candidatos: [],          // ids, en el orden de los huecos
    ganador: null,           // id
    textos: null,            // nombre, apellido, dorsal y posición del ganador (editables)
    acento: 'amarillo',
    jornada: '',
    ajustes: {},             // desplazamiento horizontal por pieza y jugador
    imagenes: {},            // promesas de imagen por id
    propios: [],             // jugadores añadidos con su recorte
    recursos: null,
    turno: 0,
    cargada: false
  };

  function mvpFuentes(){
    if (!mvp.fuentesListas) {
      var fuentes = [
        new FontFace('Anton', 'url(' + MVP_WEB + 'fonts/anton.woff2)'),
        new FontFace('Barlow Condensed', 'url(' + MVP_WEB + 'fonts/barlow-condensed-700.woff2)', { weight: '700' }),
        new FontFace('Permanent Marker', 'url(' + MVP_WEB + 'fonts/permanent-marker.woff2)')
      ];
      mvp.fuentesListas = Promise.all(fuentes.map(function(f){
        return f.load().then(function(c){ document.fonts.add(c); }).catch(function(){});
      }));
    }
    return mvp.fuentesListas;
  }

  function mvpImagen(url){
    return new Promise(function(listo){
      var i = new Image();
      if (url.indexOf('data:') !== 0) i.crossOrigin = 'anonymous';
      i.onload = function(){ listo(i); };
      i.onerror = function(){ listo(null); };
      i.src = url;
    });
  }

  function mvpRecursos(){
    if (!mvp.recursos) {
      mvp.recursos = Promise.all([
        mvpImagen(MVP_WEB + 'mvp/grano.png'),
        mvpImagen(MVP_WEB + 'mvp/seinte.png'),
        mvpImagen(MVP_WEB + 'mvp/escudo-blanco.png')
      ]).then(function(r){ return { grano: r[0], seinte: r[1], escudo: r[2] }; });
    }
    return mvp.recursos;
  }

  function mvpJugador(id){
    var todos = MVP_JUGADORES.concat(mvp.propios);
    for (var i = 0; i < todos.length; i++) if (todos[i].id === id) return todos[i];
    return null;
  }

  function mvpFoto(j){
    if (!mvp.imagenes[j.id]) mvp.imagenes[j.id] = mvpImagen(j.datos || (MVP_WEB + 'mvp/jugadores/' + j.id + '.webp'));
    return mvp.imagenes[j.id];
  }

  // ── Dibujo ────────────────────────────────────────────────────────────────
  // Los textos del diseño van con line-height 1: la caja mide lo que el
  // cuerpo y la línea base queda centrada según la métrica de la fuente.
  function mvpBase(ctx, arriba, tam){
    var m = ctx.measureText('M');
    var a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent;
    if (!(a > 0)) { a = tam * 0.9; d = tam * 0.25; }
    return arriba + (tam + a - d) / 2;
  }

  // Degradado radial elíptico (el de CSS «ellipse rx ry at x y»). Los
  // colores se dan como [r, g, b] y cada parada con su opacidad.
  function mvpRadial(ctx, W, H, cx, cy, rx, ry, rgb, paradas){
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    paradas.forEach(function(p){ g.addColorStop(p[0], 'rgba(' + rgb.join(',') + ',' + p[1] + ')'); });
    ctx.fillStyle = g;
    ctx.fillRect(-cx, -cy * rx / ry, W, H * rx / ry);
    ctx.restore();
  }

  function mvpGrano(ctx, W, H, rec){
    if (!rec.grano) return;
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = ctx.createPattern(rec.grano, 'repeat');
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // «MVP» con su contorno naranja desplazado y el relleno degradado con halo.
  function mvpTitular(ctx, x, y, tam, desp, halo){
    ctx.save();
    ctx.font = tam + 'px Anton';
    ctx.lineWidth = 3;
    ctx.strokeStyle = MVP_NARANJA;
    ctx.strokeText('MVP', x + desp, mvpBase(ctx, y + desp, tam));
    var g = ctx.createLinearGradient(0, y, 0, y + tam);
    g.addColorStop(0.08, '#F8C800');
    g.addColorStop(0.35, '#F8A808');
    g.addColorStop(0.62, '#F08010');
    g.addColorStop(0.88, '#E83818');
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(240,128,16,0.5)';
    ctx.shadowBlur = halo;
    ctx.fillText('MVP', x, mvpBase(ctx, y, tam));
    ctx.restore();
  }

  function mvpTexto(ctx, texto, x, y, tam, color){
    ctx.font = tam + 'px Anton';
    ctx.fillStyle = color;
    ctx.fillText(texto, x, mvpBase(ctx, y, tam));
  }

  function mvpDesp(pieza, id){ return mvp.ajustes[pieza + ':' + id] || 0; }

  // Dónde va cada candidato en la historia: [x, y, w, h].
  function mvpCajasHistoria(){
    return mvp.candidatos.map(function(id, i){
      var j = mvpJugador(id);
      var s = j.story;
      return [Math.round(MVP_HUECOS[i] - s[0] / 2) + mvpDesp('votacion', id), 1200 + (s[2] || 0), s[0], s[1]];
    });
  }

  function mvpCajaPost(j){
    var f = j.feed;
    return [f[0] + mvpDesp('ganador', j.id), 1350 + 20 - f[2], f[1], f[2]];
  }

  function mvpHistoria(ctx, rec, fotos){
    var W = 1080, H = 1920;
    ctx.fillStyle = MVP_NEGRO;
    ctx.fillRect(0, 0, W, H);
    mvpRadial(ctx, W, H, 0, 0.28 * H, 760, 560, [252, 234, 0], [[0, 0.10], [0.70, 0]]);
    mvpRadial(ctx, W, H, 0.5 * W, 0.9 * H, 820, 640, [240, 128, 16], [[0, 0.62], [0.45, 0.2], [0.76, 0]]);

    mvpCajasHistoria().forEach(function(c, i){
      if (fotos[i]) ctx.drawImage(fotos[i], c[0], c[1], c[2], c[3]);
    });

    var g = ctx.createLinearGradient(0, H, 0, H - 430);
    g.addColorStop(0, 'rgba(11,11,12,0.94)');
    g.addColorStop(0.45, 'rgba(11,11,12,0.55)');
    g.addColorStop(1, 'rgba(11,11,12,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, H - 430, W, 430);
    mvpGrano(ctx, W, H, rec);

    if (rec.seinte) ctx.drawImage(rec.seinte, 50, 130, 300, 156);
    if (rec.escudo) ctx.drawImage(rec.escudo, W - 56 - 121, 122, 121, 176);

    mvpTexto(ctx, '¡VOTA', 54, 332, 210, '#FFFFFF');
    mvpTexto(ctx, 'POR EL', 54, 535, 190, '#FFFFFF');
    mvpTitular(ctx, 50, 712, 285, 14, 26);
    mvpTexto(ctx, 'DEL PARTIDO!', 54, 983, 196, '#FFFFFF');
  }

  // Cuerpo del apellido: el del diseño si no se ha tocado y, si no, el que
  // quepa (como mucho 150), con la misma medida que «TORRECILLA» a 132.
  function mvpCuerpoApellido(ctx, j, apellido){
    if (j.feed && j.feed[3] && apellido === j.apellido) return j.feed[3];
    ctx.font = '150px Anton';
    var ancho = ctx.measureText(apellido || ' ').width;
    var max = mvp.anchoApellido || 900;
    return Math.max(60, Math.min(150, Math.floor(150 * max / Math.max(1, ancho))));
  }

  function mvpPost(ctx, rec, j, foto){
    var W = 1080, H = 1350;
    var t = mvp.textos || j;
    var acento = MVP_ACENTOS[mvp.acento] || MVP_ACENTOS.amarillo;
    ctx.fillStyle = MVP_NEGRO;
    ctx.fillRect(0, 0, W, H);
    mvpRadial(ctx, W, H, 0, 0, 620, 520, [252, 234, 0], [[0, 0.10], [0.70, 0]]);
    mvpRadial(ctx, W, H, 0.73 * W, 0.5 * H, 720, 780, [240, 128, 16], [[0, 0.30], [0.45, 0.095], [0.73, 0]]);

    if (foto) { var c = mvpCajaPost(j); ctx.drawImage(foto, c[0], c[1], c[2], c[3]); }

    // Sombra en diagonal (CSS «to top right») bajo los textos. En el diseño
    // es una caja de 860 de ancho que dejaba un corte vertical sobre la foto
    // del jugador: aquí el mismo degradado sigue hasta el borde y se apaga.
    var bw = 860, bh = 510, bx = 0, by = 840;
    var diag = Math.sqrt(bw * bw + bh * bh), dx = bh / diag, dy = -bw / diag;
    var largo = 2 * bw * bh / diag, mx = bx + bw / 2, my = by + bh / 2;
    var g = ctx.createLinearGradient(mx - dx * largo / 2, my - dy * largo / 2, mx + dx * largo / 2, my + dy * largo / 2);
    g.addColorStop(0, 'rgba(11,11,12,0.92)');
    g.addColorStop(0.12, 'rgba(11,11,12,0.92)');
    g.addColorStop(0.42, 'rgba(11,11,12,0.5)');
    g.addColorStop(0.70, 'rgba(11,11,12,0)');
    g.addColorStop(1, 'rgba(11,11,12,0)');
    ctx.fillStyle = g;
    ctx.fillRect(bx, by, W, bh);
    mvpGrano(ctx, W, H, rec);

    if (rec.escudo) ctx.drawImage(rec.escudo, W - 48 - 96, 48, 96, 140);
    mvpTitular(ctx, 50, 99, 330, 16, 28);

    // «DE LA JORNADA N», a mano y un poco inclinado.
    ctx.save();
    ctx.translate(64, 428 + 32);
    ctx.rotate(-5 * Math.PI / 180);
    ctx.font = '64px "Permanent Marker"';
    ctx.fillStyle = '#FFFFFF';
    var jornada = String(mvp.jornada || '').trim();
    ctx.fillText(jornada ? 'DE LA JORNADA ' + jornada : 'DEL PARTIDO', 0, mvpBase(ctx, -32, 64));
    ctx.restore();

    if (rec.seinte) ctx.drawImage(rec.seinte, 48, 592, 400, 208);

    ctx.save();
    ctx.font = '112px Anton';
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowOffsetY = 6;
    ctx.shadowBlur = 24;
    ctx.fillText(t.nombre, 54, mvpBase(ctx, 951, 112));
    ctx.restore();

    var ap = mvpCuerpoApellido(ctx, j, t.apellido);
    var pad = Math.round(ap * 0.24);
    var arriba = Math.round(1068 - ap * 0.065 - pad) + pad;
    ctx.font = ap + 'px Anton';
    var base = mvpBase(ctx, arriba, ap);
    ctx.fillStyle = MVP_NARANJA;
    ctx.fillText(t.apellido, 50 + 8, base + 8);
    ctx.fillStyle = acento;
    ctx.fillText(t.apellido, 50, base);

    // «#8 · EXTREMO DERECHO», con el espaciado del diseño (0,14 em).
    ctx.font = '700 32px "Barlow Condensed"';
    var x = 58, yb = mvpBase(ctx, 1222, 32), esp = 32 * 0.14;
    var partes = [];
    if (t.dorsal) partes.push([ '#' + t.dorsal, acento ]);
    partes.push([ (t.dorsal ? ' · ' : '') + t.pos, '#FFFFFF' ]);
    partes.forEach(function(p){
      ctx.fillStyle = p[1];
      Array.from(p[0]).forEach(function(ch){
        ctx.fillText(ch, x, yb);
        x += ctx.measureText(ch).width + esp;
      });
    });
  }

  function mvpPintar(){
    var lienzo = document.getElementById('mvp-lienzo');
    if (!lienzo) return Promise.resolve(false);
    var turno = ++mvp.turno;
    var historia = mvp.pieza === 'votacion';
    var nota = document.getElementById('mvp-nota');
    var lista = historia ? mvp.candidatos.map(mvpJugador) : (mvp.ganador ? [mvpJugador(mvp.ganador)] : []);
    nota.textContent = historia
      ? (lista.length < 4 ? 'Elige ' + (4 - lista.length) + (lista.length === 3 ? ' candidato más' : ' candidatos más') + ' (en el orden en que saldrán, de izquierda a derecha).' : 'Arrastra a un jugador en la imagen para moverlo a los lados.')
      : (lista.length ? 'Arrastra al jugador en la imagen para moverlo a los lados.' : 'Elige al ganador.');
    return Promise.all([mvpFuentes(), mvpRecursos(), Promise.all(lista.map(mvpFoto))]).then(function(r){
      if (turno !== mvp.turno) return false;
      var W = 1080, H = historia ? 1920 : 1350;
      lienzo.width = W; lienzo.height = H;
      lienzo.classList.toggle('historia', historia);
      var ctx = lienzo.getContext('2d');
      if (!mvp.anchoApellido) { ctx.font = '132px Anton'; mvp.anchoApellido = ctx.measureText('TORRECILLA').width; }
      if (historia) mvpHistoria(ctx, r[1], r[2]);
      else if (lista.length) mvpPost(ctx, r[1], lista[0], r[2][0]);
      else { ctx.fillStyle = MVP_NEGRO; ctx.fillRect(0, 0, W, H); }
      return lista.length === (historia ? 4 : 1);
    });
  }

  // ── Controles ─────────────────────────────────────────────────────────────
  function mvpPintarLista(){
    var caja = document.getElementById('mvp-jugadores');
    caja.innerHTML = '';
    // Por dorsal, como en el acta; los que no lo tienen, al final.
    var orden = MVP_JUGADORES.slice().sort(function(a, b){ return (+a.dorsal || 999) - (+b.dorsal || 999); });
    orden.concat(mvp.propios).forEach(function(j){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mvp-chip';
      var n = mvp.pieza === 'votacion' ? mvp.candidatos.indexOf(j.id) : (mvp.ganador === j.id ? 0 : -1);
      if (n >= 0) b.classList.add('on');
      b.setAttribute('aria-pressed', n >= 0 ? 'true' : 'false');
      b.innerHTML = (n >= 0 && mvp.pieza === 'votacion' ? '<span class="mvp-num">' + (n + 1) + '</span>' : '') +
        esc(mvpBonito(j.nombre + ' ' + j.apellido)) +
        (j.dorsal ? ' <small>#' + esc(j.dorsal) + '</small>' : '');
      b.addEventListener('click', function(){ mvpElegir(j.id); });
      caja.appendChild(b);
    });
    document.getElementById('mvp-campos').hidden = mvp.pieza !== 'ganador' || !mvp.ganador;
    document.getElementById('mvp-acentos').hidden = mvp.pieza !== 'ganador';
    document.getElementById('mvp-jornada-caja').hidden = mvp.pieza !== 'ganador';
    document.getElementById('mvp-limpiar').hidden = mvp.pieza !== 'votacion' || !mvp.candidatos.length;
  }

  function mvpBonito(t){
    return t.toLowerCase().replace(/(^|[\s.])([a-záéíóúñü])/g, function(m, a, b){ return a + b.toUpperCase(); });
  }

  function mvpElegir(id){
    if (mvp.pieza === 'votacion') {
      var i = mvp.candidatos.indexOf(id);
      if (i >= 0) mvp.candidatos.splice(i, 1);
      else if (mvp.candidatos.length < 4) mvp.candidatos.push(id);
      else mvp.candidatos[3] = id;
    } else {
      mvp.ganador = id;
      var j = mvpJugador(id);
      mvp.textos = { nombre: j.nombre, apellido: j.apellido, dorsal: j.dorsal, pos: j.pos };
      ['nombre', 'apellido', 'dorsal', 'pos'].forEach(function(k){ document.getElementById('mvp-' + k).value = mvp.textos[k]; });
    }
    mvpPintarLista();
    mvpPintar();
  }

  // La jornada se toma del último partido jugado del senior.
  function mvpCargar(){
    mvpPintarLista();
    mvpPintar();
    if (mvp.cargada) return;
    mvp.cargada = true;
    api('/admin/senior').then(function(r){ return r.json(); }).then(function(j){
      var ultimo = j && j.ok && j.resultados && j.resultados[0];
      var campo = document.getElementById('mvp-jornada');
      if (ultimo && ultimo.jornada && !campo.value) {
        campo.value = mvp.jornada = String(ultimo.jornada);
        mvpPintar();
      }
    }).catch(function(){});
  }

  function mvpDescargar(){
    var b = document.getElementById('mvp-descargar'), lienzo = document.getElementById('mvp-lienzo');
    var nota = document.getElementById('mvp-nota');
    b.disabled = true;
    mvpPintar().then(function(completa){
      if (!completa) { b.disabled = false; nota.textContent = mvp.pieza === 'votacion' ? 'Faltan candidatos: tienen que ser cuatro.' : 'Elige al ganador.'; return; }
      try {
        lienzo.toBlob(function(blob){
          b.disabled = false;
          if (!blob) { nota.textContent = 'No se ha podido generar la imagen.'; return; }
          var j = mvp.jornada ? '-j' + mvp.jornada : '';
          guardarArchivo(blob, mvp.pieza === 'votacion' ? 'mvp-votacion' + j + '.jpg' : 'mvp-ganador' + j + '-' + mvp.ganador + '.jpg');
        }, 'image/jpeg', 0.92);
      } catch (e) {
        b.disabled = false;
        nota.textContent = 'El navegador no deja exportar la imagen.';
      }
    });
  }

  document.querySelectorAll('[data-mvp-pieza]').forEach(function(b){
    b.addEventListener('click', function(){
      mvp.pieza = b.dataset.mvpPieza;
      document.querySelectorAll('[data-mvp-pieza]').forEach(function(x){ x.classList.toggle('on', x === b); });
      mvpPintarLista();
      mvpPintar();
    });
  });
  document.querySelectorAll('[data-mvp-acento]').forEach(function(b){
    b.addEventListener('click', function(){
      mvp.acento = b.dataset.mvpAcento;
      document.querySelectorAll('[data-mvp-acento]').forEach(function(x){ x.classList.toggle('on', x === b); });
      mvpPintar();
    });
  });
  document.getElementById('mvp-jornada').addEventListener('input', function(){
    mvp.jornada = this.value.replace(/[^0-9]/g, '').slice(0, 2);
    if (this.value !== mvp.jornada) this.value = mvp.jornada;
    mvpPintar();
  });
  ['nombre', 'apellido', 'dorsal', 'pos'].forEach(function(k){
    document.getElementById('mvp-' + k).addEventListener('input', function(){
      if (!mvp.textos) return;
      mvp.textos[k] = this.value.toUpperCase();
      mvpPintar();
    });
  });
  document.getElementById('mvp-limpiar').addEventListener('click', function(){
    mvp.candidatos = [];
    mvpPintarLista();
    mvpPintar();
  });
  document.getElementById('mvp-descargar').addEventListener('click', mvpDescargar);

  // Jugador nuevo: su recorte se lee como data: y se le da el tamaño medio
  // de la plantilla (alto fijo, ancho según la foto).
  document.getElementById('mvp-recorte').addEventListener('change', function(){
    var f = this.files && this.files[0];
    this.value = '';
    if (!f) return;
    var nombre = (document.getElementById('mvp-nuevo-nombre').value || '').trim().toUpperCase();
    var apellido = (document.getElementById('mvp-nuevo-apellido').value || '').trim().toUpperCase();
    var nota = document.getElementById('mvp-nota');
    if (!nombre || !apellido) { nota.textContent = 'Escribe el nombre y el apellido del jugador antes de elegir su recorte.'; return; }
    var lector = new FileReader();
    lector.onload = function(){
      mvpImagen(lector.result).then(function(img){
        if (!img) { nota.textContent = 'No se ha podido abrir esa imagen.'; return; }
        var r = img.width / img.height;
        var hs = 760, hf = 1180;
        var j = {
          id: 'propio' + (mvp.propios.length + 1), datos: lector.result,
          nombre: nombre, apellido: apellido,
          dorsal: (document.getElementById('mvp-nuevo-dorsal').value || '').replace(/[^0-9]/g, ''),
          pos: (document.getElementById('mvp-nuevo-pos').value || '').trim().toUpperCase(),
          story: [Math.round(hs * r), hs],
          feed: [Math.round(800 - hf * r / 2), Math.round(hf * r), hf, 0]
        };
        mvp.propios.push(j);
        mvp.imagenes[j.id] = Promise.resolve(img);
        ['nombre', 'apellido', 'dorsal', 'pos'].forEach(function(k){ document.getElementById('mvp-nuevo-' + k).value = ''; });
        document.getElementById('mvp-nuevo').open = false;
        mvpElegir(j.id);
      });
    };
    lector.readAsDataURL(f);
  });

  // Arrastrar en la vista previa mueve al jugador que está debajo (en la
  // historia, el de más arriba de los que se tocan) sólo en horizontal.
  (function(){
    var lienzo = document.getElementById('mvp-lienzo');
    var arr = null;
    function punto(e){
      var r = lienzo.getBoundingClientRect();
      return [(e.clientX - r.left) * lienzo.width / r.width, (e.clientY - r.top) * lienzo.height / r.height, lienzo.width / r.width];
    }
    lienzo.addEventListener('pointerdown', function(e){
      var p = punto(e), id = null;
      if (mvp.pieza === 'votacion') {
        var cajas = mvpCajasHistoria();
        for (var i = cajas.length - 1; i >= 0; i--) {
          var c = cajas[i];
          if (p[0] >= c[0] && p[0] <= c[0] + c[2] && p[1] >= c[1]) { id = mvp.candidatos[i]; break; }
        }
      } else if (mvp.ganador) {
        var k = mvpCajaPost(mvpJugador(mvp.ganador));
        if (p[0] >= k[0] && p[0] <= k[0] + k[2] && p[1] >= k[1]) id = mvp.ganador;
      }
      if (!id) return;
      var clave = mvp.pieza + ':' + id;
      arr = { id: e.pointerId, x: p[0], clave: clave, desde: mvp.ajustes[clave] || 0 };
      lienzo.setPointerCapture(e.pointerId);
      lienzo.classList.add('arrastrando');
      e.preventDefault();
    });
    lienzo.addEventListener('pointermove', function(e){
      if (!arr || e.pointerId !== arr.id) return;
      mvp.ajustes[arr.clave] = Math.round(arr.desde + punto(e)[0] - arr.x);
      mvpPintar();
    });
    function soltar(e){
      if (!arr || e.pointerId !== arr.id) return;
      arr = null;
      lienzo.classList.remove('arrastrando');
    }
    lienzo.addEventListener('pointerup', soltar);
    lienzo.addEventListener('pointercancel', soltar);
    lienzo.addEventListener('dblclick', function(){
      Object.keys(mvp.ajustes).forEach(function(k){ if (k.indexOf(mvp.pieza + ':') === 0) delete mvp.ajustes[k]; });
      mvpPintar();
    });
  })();
`;
