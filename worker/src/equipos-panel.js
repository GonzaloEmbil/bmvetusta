/**
 * Sección «Equipos»: los equipos del club de cada temporada, con su plantilla,
 * su competición y su clasificación, o todas las temporadas juntas con un
 * equipo por fila. Al pulsar un equipo se abre su ficha: datos, plantilla
 * (cada jugador abre su propia ficha) y partidos.
 *
 * La plantilla sale de los jugadores (JUGADORES_JS), unidos por temporada y
 * nombre del equipo; la competición, la clasificación y los partidos, de la
 * tabla equipos. Si esa tabla aún no se ha cargado, la sección funciona igual
 * con lo que dan los jugadores.
 *
 * Como el resto de módulos, va en String.raw y no puede llevar comillas
 * invertidas ni «${». Comparte el ámbito del script del panel: usa api(),
 * esc(), encajarTabla() y, de JUGADORES_JS, jugadores, jugTrozos(),
 * jugNacimiento(), jugEdad(), cifra() y abrirJugador().
 */
export const EQUIPOS_JS = String.raw`
  // ── Equipos ───────────────────────────────────────────────────────────────
  var equiposApi = [];
  var EQ_TODAS = 'todas';

  function cargarEquipos(){
    var m = document.getElementById('equipos-msg');
    return api('/admin/equipos').then(function(r){ return r.json(); }).then(function(j){
      equiposApi = j.equipos || [];
      m.className = 'msg'; m.textContent = '';
      return true;
    }).catch(function(){ m.className = 'msg bad'; m.textContent = 'No se han podido cargar los equipos.'; return false; });
  }

  // Sin tildes y en minúsculas, para comparar.
  function eqPlano(s){
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  // Los nombres de la federación vienen en mayúsculas: «CAMPEONATO ESTATAL DE
  // PRIMERA DIVISIÓN» → «Campeonato Estatal de Primera División». Las
  // palabras cortas de enlace van en minúscula; los números romanos, las
  // letras sueltas de grupo («Grupo B») y las siglas conocidas, en mayúscula.
  var EQ_MENUDAS = { de: 1, del: 1, la: 1, las: 1, los: 1, el: 1, y: 1, e: 1, en: 1, a: 1, al: 1, por: 1, con: 1 };
  var EQ_SIGLAS = { bm: 1, cp: 1, ceip: 1, ies: 1, cd: 1, sd: 1, ud: 1, rgcc: 1, cyl: 1 };
  function eqBonito(s){
    s = String(s || '').trim();
    if (!s || s !== s.toUpperCase()) return s;
    var i = 0;
    return s.toLowerCase().replace(/[^\s\-·/,()]+/g, function(w){
      var primera = i++ === 0, limpia = w.replace(/[.]/g, '');
      if (/^x{0,3}(ix|iv|v?i{0,3})$/.test(limpia) && limpia.length > 1) return w.toUpperCase();
      if (EQ_SIGLAS[limpia]) return w.toUpperCase();
      if (!primera && EQ_MENUDAS[w]) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    });
  }
  function eqPartes(c){ return String(c || '').split(' - ').map(function(x){ return x.trim(); }).filter(Boolean); }

  // Categoría para el filtro, de la categoría de la federación o del nombre.
  function eqGrupo(e){
    var t = eqPlano(e.categoria + ' ' + e.nombre);
    if (/playa/.test(t)) return 'Playa';
    if (/primera|segunda|senior/.test(t)) return 'Sénior';
    if (/juvenil/.test(t)) return 'Juvenil';
    if (/cadete/.test(t)) return 'Cadete';
    if (/infantil/.test(t)) return 'Infantil';
    if (/alevin/.test(t)) return 'Alevín';
    if (/prebenjamin/.test(t)) return 'Prebenjamín';
    if (/benjamin/.test(t)) return 'Benjamín';
    return 'Otros';
  }
  var EQ_GRUPOS = ['Sénior', 'Juvenil', 'Cadete', 'Infantil', 'Alevín', 'Benjamín', 'Prebenjamín', 'Playa', 'Otros'];

  // Un equipo por temporada: lo que dicen los jugadores (plantilla, en el
  // orden del club) más lo que dice la tabla equipos (competición…).
  function modeloEquipos(){
    var mapa = {}, lista = [], primeros = {};
    function entrada(t, nombre){
      var k = t + '|' + nombre;
      if (!mapa[k]) {
        primeros[t] = (primeros[t] || 0) + 1;
        mapa[k] = { clave: k, temporada: t, nombre: nombre, id_equipo: '', categoria: '', nombre_rfebm: '',
          competicion: '', estadio: '', posicion: 0, puntos: 0, jugados: 0, ganados: 0, empatados: 0, perdidos: 0,
          goles_favor: 0, goles_contra: 0, partidos: '[]', orden: 1000 + primeros[t], plantilla: [], invitados: [] };
        lista.push(mapa[k]);
      }
      return mapa[k];
    }
    jugadores.forEach(function(j){
      jugTrozos(j.equipos).forEach(function(e){
        var inv = / \(invitado\)$/.test(e);
        var x = entrada(j.temporada, e.replace(/ \(invitado\)$/, ''));
        (inv ? x.invitados : x.plantilla).push(j);
      });
    });
    equiposApi.forEach(function(a){
      var x = entrada(a.temporada, a.nombre);
      ['id_equipo', 'categoria', 'nombre_rfebm', 'competicion', 'estadio', 'posicion', 'puntos', 'jugados',
       'ganados', 'empatados', 'perdidos', 'goles_favor', 'goles_contra', 'partidos'].forEach(function(c){ x[c] = a[c]; });
      x.orden = +a.orden || 0;
    });
    lista.forEach(function(x){ x.grupo = eqGrupo(x); });
    return lista.sort(function(a, b){
      return a.temporada !== b.temporada ? (a.temporada < b.temporada ? 1 : -1) : a.orden - b.orden;
    });
  }

  function eqTemporadas(lista){
    var t = [];
    lista.forEach(function(x){ if (t.indexOf(x.temporada) < 0) t.push(x.temporada); });
    return t.sort().reverse();
  }

  function opcionesEquipos(lista){
    var sel = document.getElementById('eq-temporada'), elegida = sel.value;
    var ts = eqTemporadas(lista);
    sel.innerHTML = ts.map(function(t){ return '<option value="'+esc(t)+'">Temporada '+esc(t)+'</option>'; }).join('') +
      '<option value="'+EQ_TODAS+'">Todas las temporadas</option>';
    if (elegida && (elegida === EQ_TODAS || ts.indexOf(elegida) >= 0)) sel.value = elegida;
    var cat = document.getElementById('eq-categoria'), elegido = cat.value;
    var hay = EQ_GRUPOS.filter(function(g){ return lista.some(function(x){ return x.grupo === g; }); });
    cat.innerHTML = '<option value="">Todas las categorías</option>' + hay.map(function(g){
      return '<option value="'+esc(g)+'">'+esc(g)+'</option>';
    }).join('');
    if (hay.indexOf(elegido) >= 0) cat.value = elegido;
  }

  function eqCoincide(x, q){
    if (!q) return true;
    var texto = [x.nombre, x.nombre_rfebm, x.categoria, x.competicion, x.estadio, x.id_equipo].concat(
      x.plantilla.concat(x.invitados).map(function(j){ return j.nombre + ' ' + j.apellidos; })).join(' ');
    return eqPlano(texto).indexOf(eqPlano(q)) >= 0;
  }

  function eqGoles(gf, gc, jugados){
    return jugados ? '<td class="cifra" data-k="Goles">'+(+gf || 0)+'–'+(+gc || 0)+'</td>' : '<td class="cifra" data-k="Goles"><span class="vacio">—</span></td>';
  }
  function eqNumeros(x){
    return cifra(x.jugados, 'PJ') + cifra(x.ganados, 'G') + cifra(x.empatados, 'E') + cifra(x.perdidos, 'P') +
      eqGoles(x.goles_favor, x.goles_contra, x.jugados);
  }
  function eqCompeticion(x){
    var p = eqPartes(x.competicion);
    return '<td class="comp" data-k="Competición">'+(p.length ? esc(eqBonito(p[0]))+(p.length > 1 ? '<span class="sector">'+esc(eqBonito(p[p.length - 1]))+'</span>' : '') : '<span class="vacio">—</span>')+'</td>';
  }

  var eqLista = [];
  function pintarEquipos(){
    eqLista = modeloEquipos();
    opcionesEquipos(eqLista);
    var t = document.getElementById('eq-temporada').value;
    var g = document.getElementById('eq-categoria').value;
    var q = document.getElementById('buscar-equipos').value.trim();
    var cabeza = document.getElementById('cabeza-equipos');
    var cuerpo = document.getElementById('cuerpo-equipos');
    var filtradas = eqLista.filter(function(x){ return (!g || x.grupo === g) && eqCoincide(x, q); });
    // Sin la tabla equipos no hay competición ni números: esas columnas no salen.
    var completo = equiposApi.length > 0;
    var NUMEROS = '<th class="cifra" title="Partidos jugados en la liga">PJ</th><th class="cifra" title="Ganados">G</th><th class="cifra" title="Empatados">E</th><th class="cifra" title="Perdidos">P</th><th class="cifra">Goles</th>';
    var n, html;
    if (t === EQ_TODAS) {
      // Un equipo por fila: el mismo id de la federación aunque cambie de
      // nombre; sin id (tabla equipos sin cargar), el mismo nombre.
      var mapa = {}, filas = [];
      filtradas.forEach(function(x){
        var k = x.id_equipo || ('n:' + x.nombre);
        var a = mapa[k];
        if (!a) {
          a = mapa[k] = { clave: x.clave, ultima: x, temporadas: [], ids: {}, jugados: 0, ganados: 0, empatados: 0, perdidos: 0, goles_favor: 0, goles_contra: 0 };
          filas.push(a);
        }
        a.temporadas.push(x.temporada);
        x.plantilla.forEach(function(j){ a.ids[j.id_jugador] = 1; });
        ['jugados', 'ganados', 'empatados', 'perdidos', 'goles_favor', 'goles_contra'].forEach(function(c){ a[c] += +x[c] || 0; });
      });
      n = filas.length;
      cabeza.innerHTML = '<tr><th>Equipo</th><th>Temporadas</th><th class="cifra">Jugadores</th>'+(completo ? NUMEROS : '')+'</tr>';
      html = filas.map(function(a){
        var ts = a.temporadas.slice().sort(), u = a.ultima;
        return '<tr class="fila-eq" data-clave="'+esc(u.clave)+'" tabindex="0">'+
          '<td class="nom" data-k="Equipo">'+esc(u.nombre)+'<span class="sector">'+esc(u.grupo)+'</span></td>'+
          '<td data-k="Temporadas">'+ts.length+'<span class="sector">'+esc(ts.length > 1 ? ts[0] + ' – ' + ts[ts.length - 1] : ts[0])+'</span></td>'+
          '<td class="cifra ancha" data-k="Jugadores">'+Object.keys(a.ids).length+'</td>'+(completo ? eqNumeros(a) : '')+'</tr>';
      }).join('');
    } else {
      var lista = filtradas.filter(function(x){ return x.temporada === t; });
      n = lista.length;
      cabeza.innerHTML = '<tr><th>Equipo</th><th class="cifra">Jugadores</th>'+
        (completo ? '<th>Competición</th>' + NUMEROS + '<th class="cifra">Puesto</th>' : '')+'</tr>';
      html = lista.map(function(x){
        return '<tr class="fila-eq" data-clave="'+esc(x.clave)+'" tabindex="0">'+
          '<td class="nom" data-k="Equipo">'+esc(x.nombre)+'<span class="sector">'+esc(x.grupo)+'</span></td>'+
          '<td class="cifra ancha" data-k="Jugadores">'+x.plantilla.length+(x.invitados.length ? '<span class="sector">+'+x.invitados.length+(x.invitados.length === 1 ? ' invitado' : ' invitados')+'</span>' : '')+'</td>'+
          (completo ? eqCompeticion(x)+eqNumeros(x)+
            '<td class="cifra" data-k="Puesto">'+(x.posicion && x.jugados ? x.posicion+'º' : '<span class="vacio">—</span>')+'</td>' : '')+
          '</tr>';
      }).join('');
    }
    cuerpo.innerHTML = html || '<tr><td colspan="9" style="padding:22px;color:#7b828b">'+
      (eqLista.length ? 'Ninguno coincide con la búsqueda.' : 'Todavía no hay equipos cargados.')+'</td></tr>';
    document.getElementById('equipos-cuenta').textContent = n + (n === 1 ? ' equipo' : ' equipos');
    document.getElementById('equipos-nota').hidden = equiposApi.length > 0 || !eqLista.length;
    encajarTabla();
  }

  // ── Ficha ─────────────────────────────────────────────────────────────────
  function eqFecha(f){
    var m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?/.exec(f || '');
    return m ? m[3] + '/' + m[2] + '/' + m[1].slice(2) + (m[4] && m[4] !== '00:00' ? ' · ' + m[4] : '') : '';
  }

  function eqResultado(p){
    var jugado = p.gf !== '' && p.gc !== '' && /^\d+$/.test(p.gf) && /^\d+$/.test(p.gc);
    if (p.sets && p.sets.length) {
      var a = 0, b = 0;
      p.sets.forEach(function(s){ var x = s.split('-'); if (+x[0] > +x[1]) a++; else if (+x[1] > +x[0]) b++; });
      var r = a > b ? 'G' : a < b ? 'P' : 'E';
      return { texto: p.sets.join(' · '), r: p.e === 'Finalizado' ? r : '' };
    }
    if (!jugado) return { texto: p.e && p.e !== 'Pendiente' ? p.e : 'Pendiente', r: '' };
    var gf = +p.gf, gc = +p.gc;
    return { texto: gf + '–' + gc, r: gf > gc ? 'G' : gf < gc ? 'P' : 'E' };
  }

  function abrirEquipo(clave){
    var x = eqLista.filter(function(e){ return e.clave === clave; })[0];
    if (!x) return;
    document.getElementById('eq-titulo').textContent = x.nombre;
    var comp = eqPartes(x.competicion).map(eqBonito);
    var datos = '<dt>Temporada</dt><dd>'+esc(x.temporada)+'</dd>'+
      '<dt>Categoría</dt><dd>'+esc(eqBonito(x.categoria) || x.grupo)+'</dd>'+
      (x.nombre_rfebm ? '<dt>En la federación</dt><dd>'+esc(x.nombre_rfebm)+'</dd>' : '')+
      '<dt>Competición</dt><dd>'+(comp.length ? esc(comp.join(' · ')) : '<span class="vacio">—</span>')+'</dd>'+
      (x.jugados ? '<dt>Clasificación</dt><dd>'+(x.posicion ? x.posicion + 'º · ' : '')+(+x.puntos || 0)+' puntos · '+
        x.jugados+' PJ: '+x.ganados+' G, '+x.empatados+' E, '+x.perdidos+' P · goles '+x.goles_favor+'–'+x.goles_contra+'</dd>' : '')+
      (x.estadio ? '<dt>Pabellón</dt><dd>'+esc(eqBonito(x.estadio))+'</dd>' : '')+
      (x.id_equipo ? '<dt>Id RFEBM</dt><dd>'+esc(x.id_equipo)+'</dd>' : '');
    document.getElementById('eq-datos').innerHTML = datos;

    // Otras temporadas del mismo equipo (mismo id; sin id, mismo nombre).
    var otras = eqLista.filter(function(e){ return x.id_equipo ? e.id_equipo === x.id_equipo : e.nombre === x.nombre; })
      .sort(function(a, b){ return a.temporada < b.temporada ? 1 : -1; });
    var caja = document.getElementById('eq-otras');
    caja.hidden = otras.length < 2;
    caja.innerHTML = otras.length < 2 ? '' : '<span class="eq-etiqueta">Temporadas</span>' + otras.map(function(e){
      return '<button type="button" class="chip-temp" data-clave="'+esc(e.clave)+'"'+(e.clave === x.clave ? ' aria-pressed="true"' : '')+'>'+esc(e.temporada)+'</button>';
    }).join('');

    var gente = x.plantilla.map(function(j){ return { j: j, inv: false }; })
      .concat(x.invitados.map(function(j){ return { j: j, inv: true }; }));
    document.getElementById('eq-plantilla-t').textContent = 'Plantilla · ' + x.plantilla.length + (x.invitados.length ? ' + ' + x.invitados.length + (x.invitados.length === 1 ? ' invitado' : ' invitados') : '');
    document.getElementById('eq-plantilla').innerHTML = gente.length
      ? '<thead><tr><th>Jugador</th><th>Nacimiento</th><th class="cifra" title="Partidos de la temporada en el club">PJ</th><th class="cifra" title="Goles de la temporada en el club">Goles</th></tr></thead><tbody>'+
        gente.map(function(g){
          var j = g.j, f = jugNacimiento(j.fecha_nacimiento);
          return '<tr class="fila-jug" data-id="'+esc(j.id_jugador)+'" tabindex="0">'+
            '<td data-k="Jugador"><b>'+esc(j.apellidos)+(j.nombre ? ', '+esc(j.nombre) : '')+'</b>'+(g.inv ? ' <span class="eq-inv">invitado</span>' : '')+'</td>'+
            '<td data-k="Nacimiento">'+(f ? esc(f.slice(-4))+' · '+jugEdad(j.fecha_nacimiento)+' años' : '<span class="vacio">—</span>')+'</td>'+
            cifra(j.partidos, 'PJ')+cifra(j.goles, 'Goles')+'</tr>';
        }).join('')+'</tbody>'
      : '<tbody><tr><td style="color:#7b828b">Sin jugadores inscritos.</td></tr></tbody>';

    var partidos = [];
    try { partidos = JSON.parse(x.partidos || '[]'); } catch(e){}
    var jugados = partidos.filter(function(p){ return eqResultado(p).r; }).length;
    document.getElementById('eq-partidos-t').textContent = partidos.length
      ? 'Partidos · ' + jugados + ' de ' + partidos.length + ' jugados' : 'Partidos';
    // Agrupados por competición (en el orden de su primer partido) y, dentro
    // de cada una, por fecha.
    var grupos = [], porComp = {};
    partidos.forEach(function(p){
      if (!porComp[p.c]) { porComp[p.c] = []; grupos.push(p.c); }
      porComp[p.c].push(p);
    });
    document.getElementById('eq-partidos').innerHTML = partidos.length
      ? '<thead><tr><th>Fecha</th><th>Rival</th><th class="cifra">Resultado</th></tr></thead><tbody>'+
        grupos.map(function(c){
          var g = porComp[c], hechos = g.filter(function(p){ return eqResultado(p).r; });
          var bal = { G: 0, E: 0, P: 0 };
          hechos.forEach(function(p){ bal[eqResultado(p).r]++; });
          return '<tr class="eq-grupo"><td colspan="3">'+esc(eqPartes(c).map(eqBonito).join(' · ') || 'Otros partidos')+
            (hechos.length ? '<span class="eq-balance">'+bal.G+' G · '+bal.E+' E · '+bal.P+' P</span>' : '')+'</td></tr>'+
            g.map(function(p){
              var r = eqResultado(p);
              return '<tr>'+
                '<td data-k="Fecha">'+(eqFecha(p.f) ? esc(eqFecha(p.f)) : '<span class="vacio">Por fijar</span>')+(p.j ? '<span class="sector">Jornada '+esc(p.j)+'</span>' : '')+'</td>'+
                '<td data-k="Rival"><span class="eq-rival">'+(p.escudo ? '<img src="'+esc(p.escudo)+'" alt="" width="22" height="22" loading="lazy">' : '<span class="eq-sin-escudo"></span>')+
                  '<span>'+esc(p.rival)+'<span class="sector">'+(p.casa ? 'En casa' : 'Fuera')+'</span></span></span></td>'+
                '<td class="cifra" data-k="Resultado">'+esc(r.texto)+(r.r ? ' <span class="eq-r eq-r-'+r.r+'">'+r.r+'</span>' : '')+'</td>'+
                '</tr>';
            }).join('');
        }).join('')+'</tbody>'
      : '<tbody><tr><td style="color:#7b828b">'+(equiposApi.length ? 'Sin partidos.' : 'Los partidos salen al cargar la tabla de equipos.')+'</td></tr></tbody>';

    var dlg = document.getElementById('eq-dlg');
    if (!dlg.open) dlg.showModal();
    // El foco va a «Cerrar» sin bajar hasta él: la ficha se lee desde arriba.
    document.getElementById('eq-cerrar').focus({ preventScroll: true });
    dlg.querySelector('.caja').scrollTop = 0;
    dlg.scrollTop = 0;
  }

  // Los escudos de los rivales vienen de la federación: si alguno no carga, fuera.
  document.getElementById('eq-partidos').addEventListener('error', function(ev){
    if (ev.target.tagName === 'IMG') ev.target.remove();
  }, true);
  document.getElementById('eq-otras').addEventListener('click', function(ev){
    var b = ev.target.closest('button[data-clave]');
    if (b) abrirEquipo(b.dataset.clave);
  });
  // Un jugador de la plantilla abre su ficha encima de la del equipo.
  document.getElementById('eq-plantilla').addEventListener('click', function(ev){
    var tr = ev.target.closest('tr[data-id]');
    if (tr) abrirJugador(tr.dataset.id);
  });
  document.getElementById('eq-plantilla').addEventListener('keydown', function(ev){
    var tr = ev.target.closest('tr[data-id]');
    if (tr && ev.key === 'Enter') abrirJugador(tr.dataset.id);
  });
  document.getElementById('cuerpo-equipos').addEventListener('click', function(ev){
    var tr = ev.target.closest('tr[data-clave]');
    if (tr) abrirEquipo(tr.dataset.clave);
  });
  document.getElementById('cuerpo-equipos').addEventListener('keydown', function(ev){
    var tr = ev.target.closest('tr[data-clave]');
    if (tr && ev.key === 'Enter') abrirEquipo(tr.dataset.clave);
  });
  document.getElementById('eq-cerrar').addEventListener('click', function(){ document.getElementById('eq-dlg').close(); });
  document.getElementById('eq-temporada').addEventListener('change', pintarEquipos);
  document.getElementById('eq-categoria').addEventListener('change', pintarEquipos);
  document.getElementById('buscar-equipos').addEventListener('input', pintarEquipos);
`;
