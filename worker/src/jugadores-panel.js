/**
 * Pestaña «Plantillas» de Jugadores: los jugadores de cada temporada, con su
 * equipo y sus números, o todas las temporadas juntas con un jugador por fila.
 * Al pulsar un jugador se abre su ficha, temporada a temporada.
 *
 * Como CLUBES_JS, va en String.raw (las barras invertidas llegan tal cual) y
 * no puede llevar comillas invertidas ni «${». Comparte el ámbito del script
 * del panel: usa api(), esc(), dato() y encajarTabla().
 */
export const JUGADORES_JS = String.raw`
  // ── Jugadores ─────────────────────────────────────────────────────────────
  var jugadores = [];
  var TODAS = 'todas';

  function jugTrozos(v){
    return String(v || '').split(';').map(function(x){ return x.trim(); }).filter(Boolean);
  }
  function jugNacimiento(iso){
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
  }
  function jugEdad(iso){
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    var hoy = new Date(), e = hoy.getFullYear() - (+m[1]);
    if (hoy.getMonth() + 1 < +m[2] || (hoy.getMonth() + 1 === +m[2] && hoy.getDate() < +m[3])) e--;
    return e;
  }
  function jugNombre(j){ return [j.nombre, j.apellidos].filter(Boolean).join(' '); }
  function temporadasJug(){
    var t = [];
    jugadores.forEach(function(j){ if (t.indexOf(j.temporada) < 0) t.push(j.temporada); });
    return t.sort().reverse();
  }
  function cifra(n, k){ return '<td class="cifra" data-k="'+k+'">'+(+n || 0)+'</td>'; }

  function cargarJugadores(){
    var m = document.getElementById('jugadores-msg');
    return api('/admin/jugadores').then(function(r){ return r.json(); }).then(function(j){
      jugadores = j.jugadores || [];
      m.className = 'msg'; m.textContent = '';
      opcionesTemporada();
      opcionesEquipo();
      pintarJugadores();
      return true;
    }).catch(function(){ m.className = 'msg bad'; m.textContent = 'No se han podido cargar los jugadores.'; return false; });
  }

  function opcionesTemporada(){
    var sel = document.getElementById('jug-temporada');
    var elegida = sel.value;
    var ts = temporadasJug();
    sel.innerHTML = ts.map(function(t){ return '<option value="'+esc(t)+'">Temporada '+esc(t)+'</option>'; }).join('') +
      '<option value="'+TODAS+'">Todas las temporadas</option>';
    if (elegida && (elegida === TODAS || ts.indexOf(elegida) >= 0)) sel.value = elegida;
  }

  // Los equipos de la temporada elegida, en el orden del club (el de la
  // primera fila en la que sale cada uno).
  function opcionesEquipo(){
    var sel = document.getElementById('jug-equipo');
    var elegido = sel.value;
    var t = document.getElementById('jug-temporada').value;
    var eqs = [];
    jugadores.forEach(function(j){
      if (t !== TODAS && j.temporada !== t) return;
      jugTrozos(j.equipos).forEach(function(e){
        e = e.replace(/ \(invitado\)$/, '');
        if (eqs.indexOf(e) < 0) eqs.push(e);
      });
    });
    if (t === TODAS) eqs.sort(function(a, b){ return a.localeCompare(b, 'es'); });
    sel.innerHTML = '<option value="">Todos los equipos</option>' + eqs.map(function(e){
      return '<option value="'+esc(e)+'">'+esc(e)+'</option>';
    }).join('');
    if (eqs.indexOf(elegido) >= 0) sel.value = elegido;
  }

  function tieneEquipo(j, eq){
    return jugTrozos(j.equipos).some(function(e){ return e.replace(/ \(invitado\)$/, '') === eq; });
  }
  function coincide(j, q){
    return !q || [j.apellidos, j.nombre, j.id_jugador, j.equipos, j.categoria, j.otros_equipos]
      .join(' ').toLowerCase().indexOf(q) >= 0;
  }

  // Todas las temporadas: un jugador por fila, con los datos personales de
  // su temporada más reciente y los números sumados.
  function porJugador(filas){
    var mapa = {}, lista = [];
    filas.forEach(function(j){
      var x = mapa[j.id_jugador];
      if (!x) {
        x = mapa[j.id_jugador] = { id_jugador: j.id_jugador, ultima: j, temporadas: [], partidos: 0, goles: 0, minutos: 0, exclusiones: 0 };
        lista.push(x);
      }
      if (j.temporada > x.ultima.temporada) x.ultima = j;
      x.temporadas.push(j.temporada);
      x.partidos += +j.partidos || 0; x.goles += +j.goles || 0;
      x.minutos += +j.minutos || 0; x.exclusiones += +j.exclusiones || 0;
    });
    lista.forEach(function(x){ x.temporadas.sort(); });
    return lista.sort(function(a, b){
      return (a.ultima.apellidos + ' ' + a.ultima.nombre).localeCompare(b.ultima.apellidos + ' ' + b.ultima.nombre, 'es');
    });
  }

  function celdaJugador(j, extra){
    return '<td class="nom" data-k="Jugador">'+esc(j.apellidos)+(j.nombre ? ', '+esc(j.nombre) : '')+
      '<span class="sector">'+esc(extra)+'</span></td>';
  }
  function celdaNacimiento(j){
    var f = jugNacimiento(j.fecha_nacimiento), e = jugEdad(j.fecha_nacimiento);
    return '<td data-k="Nacimiento">'+(f ? esc(f)+'<span class="sector">'+e+' años</span>' : '<span class="vacio">—</span>')+'</td>';
  }

  function pintarJugadores(){
    var t = document.getElementById('jug-temporada').value;
    var eq = document.getElementById('jug-equipo').value;
    var q = document.getElementById('buscar-jugadores').value.toLowerCase().trim();
    var cabeza = document.getElementById('cabeza-jugadores');
    var cuerpo = document.getElementById('cuerpo-jugadores');
    var n, html;
    if (t === TODAS) {
      var actual = temporadasJug()[0];
      // Se filtra por jugador, no por fila: si en alguna temporada coincide,
      // sale con todas sus temporadas.
      var ids = {};
      jugadores.forEach(function(j){ if ((!eq || tieneEquipo(j, eq)) && coincide(j, q)) ids[j.id_jugador] = true; });
      var lista = porJugador(jugadores.filter(function(j){ return ids[j.id_jugador]; }));
      n = lista.length;
      cabeza.innerHTML = '<tr><th>Jugador</th><th>Nacimiento</th><th>Temporadas</th><th>Último equipo</th>'+
        '<th class="cifra">Partidos</th><th class="cifra">Goles</th><th>En '+esc(actual || '')+'</th></tr>';
      html = lista.map(function(x){
        var u = x.ultima, ts = x.temporadas;
        var rango = ts.length > 1 ? ts[0] + ' – ' + ts[ts.length - 1] : ts[0];
        return '<tr class="fila-jug" data-id="'+esc(x.id_jugador)+'" tabindex="0">'+
          celdaJugador(u, u.categoria)+
          celdaNacimiento(u)+
          '<td data-k="Temporadas">'+ts.length+'<span class="sector">'+esc(rango)+'</span></td>'+
          '<td data-k="Último equipo">'+dato(jugTrozos(u.equipos).join(' · '))+'<span class="sector">'+esc(u.temporada)+'</span></td>'+
          cifra(x.partidos, 'Partidos')+cifra(x.goles, 'Goles')+
          '<td data-k="En '+esc(actual || '')+'">'+(u.temporada === actual ? 'Sí' : '<span class="vacio">No</span>')+'</td>'+
          '</tr>';
      }).join('');
    } else {
      var filas = jugadores.filter(function(j){
        return j.temporada === t && (!eq || tieneEquipo(j, eq)) && coincide(j, q);
      });
      n = filas.length;
      cabeza.innerHTML = '<tr><th>Jugador</th><th>Nacimiento</th><th>Equipo</th>'+
        '<th class="cifra">Partidos</th><th class="cifra">Goles</th><th class="cifra">Minutos</th><th class="cifra">Exclusiones</th></tr>';
      html = filas.map(function(j){
        var eqs = jugTrozos(j.equipos);
        return '<tr class="fila-jug" data-id="'+esc(j.id_jugador)+'" tabindex="0">'+
          celdaJugador(j, j.categoria)+
          celdaNacimiento(j)+
          '<td class="equipos-jug" data-k="Equipo">'+(eqs.length ? '<span class="lineas">'+eqs.map(esc).join('<br>')+'</span>' : '<span class="vacio">—</span>')+'</td>'+
          cifra(j.partidos, 'Partidos')+cifra(j.goles, 'Goles')+cifra(j.minutos, 'Minutos')+cifra(j.exclusiones, 'Exclusiones')+
          '</tr>';
      }).join('');
    }
    cuerpo.innerHTML = html || '<tr><td colspan="7" style="padding:22px;color:#7b828b">'+
      (jugadores.length ? 'Ninguno coincide con la búsqueda.' : 'Todavía no hay jugadores cargados.')+'</td></tr>';
    document.getElementById('jugadores-cuenta').textContent = n + (n === 1 ? ' jugador' : ' jugadores');
    encajarTabla();
  }

  // ── Ficha ─────────────────────────────────────────────────────────────────
  function abrirJugador(id){
    var filas = jugadores.filter(function(j){ return j.id_jugador === id; })
      .sort(function(a, b){ return a.temporada < b.temporada ? 1 : -1; });
    if (!filas.length) return;
    var u = filas[0];
    document.getElementById('jug-titulo').textContent = jugNombre(u);
    var foto = document.getElementById('jug-foto');
    foto.hidden = !u.foto;
    if (u.foto) foto.src = u.foto; else foto.removeAttribute('src');
    var f = jugNacimiento(u.fecha_nacimiento);
    var otros = [];
    filas.forEach(function(j){ jugTrozos(j.otros_equipos).forEach(function(o){ o = j.temporada + ': ' + o; if (otros.indexOf(o) < 0) otros.push(o); }); });
    document.getElementById('jug-datos').innerHTML =
      '<dt>Nacimiento</dt><dd>'+(f ? esc(f) + ' · ' + jugEdad(u.fecha_nacimiento) + ' años' : '<span class="vacio">—</span>')+'</dd>'+
      '<dt>Federado</dt><dd>'+(u.primera_temporada ? 'Desde ' + esc(u.primera_temporada) + ' · ' + (+u.temporadas_federado || 0) + ' temporadas' : '<span class="vacio">—</span>')+'</dd>'+
      '<dt>En el club</dt><dd>'+filas.length+(filas.length === 1 ? ' temporada' : ' temporadas')+'</dd>'+
      '<dt>Fuera del club</dt><dd>'+(otros.length ? otros.map(esc).join('<br>') : '<span class="vacio">—</span>')+'</dd>'+
      '<dt>Id RFEBM</dt><dd>'+esc(u.id_jugador)+'</dd>';
    document.getElementById('jug-temporadas').innerHTML =
      '<thead><tr><th>Temporada</th><th>Equipo</th><th class="cifra">PJ</th><th class="cifra">Goles</th><th class="cifra">Min</th>'+
      '<th class="cifra" title="Amonestaciones">Amon.</th><th class="cifra" title="Exclusiones">Excl.</th><th class="cifra" title="Descalificaciones">Desc.</th></tr></thead><tbody>'+
      filas.map(function(j){
        var comps = jugTrozos(j.competiciones);
        return '<tr><td><b>'+esc(j.temporada)+'</b></td><td>'+esc(jugTrozos(j.equipos).join(' · '))+
          (comps.length ? '<details><summary>'+comps.length+(comps.length === 1 ? ' competición' : ' competiciones')+'</summary><ul>'+
            comps.map(function(c){ return '<li>'+esc(c)+'</li>'; }).join('')+'</ul></details>' : '')+'</td>'+
          cifra(j.partidos, 'Partidos')+cifra(j.goles, 'Goles')+cifra(j.minutos, 'Minutos')+
          cifra(j.amonestaciones, 'Amonest.')+cifra(j.exclusiones, 'Exclusiones')+cifra(j.descalificaciones, 'Descalif.')+'</tr>';
      }).join('')+'</tbody>';
    document.getElementById('jug-dlg').showModal();
    document.getElementById('jug-cerrar').focus();
  }

  document.getElementById('jug-foto').addEventListener('error', function(){ this.hidden = true; });
  document.getElementById('cuerpo-jugadores').addEventListener('click', function(ev){
    var tr = ev.target.closest('tr[data-id]');
    if (tr) abrirJugador(tr.dataset.id);
  });
  document.getElementById('cuerpo-jugadores').addEventListener('keydown', function(ev){
    var tr = ev.target.closest('tr[data-id]');
    if (tr && ev.key === 'Enter') abrirJugador(tr.dataset.id);
  });
  document.getElementById('jug-cerrar').addEventListener('click', function(){ document.getElementById('jug-dlg').close(); });
  document.getElementById('jug-temporada').addEventListener('change', function(){ opcionesEquipo(); pintarJugadores(); });
  document.getElementById('jug-equipo').addEventListener('change', pintarJugadores);
  document.getElementById('buscar-jugadores').addEventListener('input', pintarJugadores);
`;
