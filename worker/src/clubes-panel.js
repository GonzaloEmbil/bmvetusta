/**
 * Pestaña «Clubes» de Torneo: los clubes a los que invitar, con su contacto,
 * sus equipos y en qué punto está cada invitación.
 *
 * Como PROSPECTOS_JS, va en String.raw (las barras invertidas llegan tal cual)
 * y no puede llevar comillas invertidas ni «${». Comparte el ámbito del script
 * del panel: usa api(), esc(), dato(), fecha() y encajarTabla().
 */
export const CLUBES_JS = String.raw`
  // ── Clubes para el Torneo ─────────────────────────────────────────────────
  var clubes = [];
  var clubAbierto = null;
  var ESTADO_CLUB = { '': 'Sin contactar', contactado: 'Contactado', interesado: 'Interesado',
    inscrito: 'Inscrito', descartado: 'Descartado' };

  // Los campos con varios valores llegan unidos: correos con «; », teléfonos
  // y equipos con « | ».
  function trozos(v, sep){
    return String(v || '').split(sep).map(function(x){ return x.trim(); }).filter(Boolean);
  }
  function sinFederacion(f){ return String(f || '').replace(/^Federación (de )?/, ''); }

  function clubCorreos(c){
    return trozos(c.email, ';').map(function(e){
      return '<a href="mailto:'+esc(e)+'">'+esc(e)+'</a>';
    });
  }
  function clubTelefonos(c){
    return trozos(c.telefono, '|').map(function(t){
      var cifras = t.replace(/[^0-9]/g, '').slice(-9);
      return cifras.length === 9 ? '<a href="tel:+34'+cifras+'">'+esc(t)+'</a>' : esc(t);
    });
  }
  function cuentaEquipos(c){
    var s = trozos(c.equipos, '|').length, k = trozos(c.cantera, '|').length;
    var partes = [];
    if (s) partes.push(s + ' sénior');
    if (k) partes.push(k + ' de cantera');
    return partes.join(' · ');
  }
  function marcaEstado(e){
    return '<span class="estado-club e-'+esc(e || 'nada')+'">'+esc(ESTADO_CLUB[e || ''] || e)+'</span>';
  }

  function cargarClubes(){
    var m = document.getElementById('clubes-msg');
    return api('/admin/clubes').then(function(r){ return r.json(); }).then(function(j){
      clubes = j.clubes || [];
      m.className = 'msg'; m.textContent = '';
      opcionesFederacion();
      pintarClubes();
      return true;
    }).catch(function(){ m.className = 'msg bad'; m.textContent = 'No se han podido cargar los clubes.'; return false; });
  }

  // El desplegable de federaciones se rellena con las que hay en los datos,
  // conservando la que estuviera elegida.
  function opcionesFederacion(){
    var sel = document.getElementById('clubes-fed');
    var elegida = sel.value;
    var feds = [];
    clubes.forEach(function(c){
      trozos(c.federacion, '|').forEach(function(f){ if (feds.indexOf(f) < 0) feds.push(f); });
    });
    feds.sort(function(a, b){ return sinFederacion(a).localeCompare(sinFederacion(b), 'es'); });
    sel.innerHTML = '<option value="">Todas las federaciones</option>' + feds.map(function(f){
      return '<option value="'+esc(f)+'">'+esc(sinFederacion(f))+'</option>';
    }).join('');
    if (feds.indexOf(elegida) >= 0) sel.value = elegida;
  }

  function listaClubes(){
    var q = document.getElementById('buscar-clubes').value.toLowerCase().trim();
    var fed = document.getElementById('clubes-fed').value;
    var est = document.getElementById('clubes-estado').value;
    var correo = document.getElementById('clubes-correo').value;
    return clubes.filter(function(c){
      if (fed && trozos(c.federacion, '|').indexOf(fed) < 0) return false;
      if (est !== 'todos' && (c.estado || '') !== est) return false;
      if (correo === 'si' && !c.email) return false;
      if (correo === 'no' && c.email) return false;
      if (!q) return true;
      return [c.club, c.id_club, c.provincia, c.federacion, c.email, c.telefono, c.equipos, c.cantera, c.notas]
        .join(' ').toLowerCase().indexOf(q) >= 0;
    });
  }

  function pintarClubes(){
    var lista = listaClubes();
    document.getElementById('cuerpo-clubes').innerHTML = lista.map(function(c){
      var contacto = clubCorreos(c).concat(clubTelefonos(c)).join('<br>');
      var lugar = [sinFederacion(trozos(c.federacion, '|').join(', ')), trozos(c.provincia, '|').join(', ')]
        .filter(Boolean).join('<br>');
      return '<tr class="fila-club" data-id="'+c.id+'" tabindex="0">'+
        '<td class="nom" data-k="Club">'+esc(c.club)+
          '<span class="sector">'+(c.id_club ? 'id ' + esc(c.id_club) : 'Sin id: base de datos antigua')+'</span></td>'+
        '<td class="zona" data-k="Federación">'+(lugar ? '<span class="lineas">'+lugar+'</span>' : '<span class="vacio">—</span>')+'</td>'+
        // Cada celda lleva un solo hijo: en el móvil la celda es una fila
        // flexible y varias líneas sueltas se pondrían una al lado de otra.
        '<td class="web contacto" data-k="Contacto">'+(contacto ? '<span class="lineas">'+contacto+'</span>' : '<span class="vacio">—</span>')+'</td>'+
        '<td class="equipos" data-k="Equipos">'+dato(cuentaEquipos(c))+'</td>'+
        '<td data-k="Estado">'+marcaEstado(c.estado)+'</td>'+
        '</tr>';
    }).join('') || '<tr><td colspan="5" style="padding:22px;color:#7b828b">'+
      (clubes.length ? 'Ninguno coincide con la búsqueda.' : 'Todavía no hay clubes cargados.')+'</td></tr>';
    var conCorreo = lista.filter(function(c){ return c.email; }).length;
    document.getElementById('clubes-cuenta').textContent =
      lista.length + (lista.length === 1 ? ' club' : ' clubes') + ' · ' + conCorreo + ' con correo';
    encajarTabla();
  }

  // ── Ficha ─────────────────────────────────────────────────────────────────
  function listaHtml(v){
    var l = trozos(v, '|');
    return l.length ? '<ul>' + l.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('') + '</ul>' : '<span class="vacio">—</span>';
  }

  function abrirClub(c){
    if (!c) return;
    clubAbierto = c;
    document.getElementById('club-titulo').textContent = c.club;
    var contacto = clubCorreos(c).concat(clubTelefonos(c)).join('<br>');
    document.getElementById('club-datos').innerHTML =
      '<dt>Id de club</dt><dd>'+(c.id_club ? esc(c.id_club) : 'Sin id: sale de la base de datos antigua del club')+'</dd>'+
      '<dt>Federación</dt><dd>'+dato(sinFederacion(trozos(c.federacion, '|').join(', ')))+'</dd>'+
      '<dt>Provincia</dt><dd>'+dato(trozos(c.provincia, '|').join(', '))+'</dd>'+
      '<dt>Contacto</dt><dd>'+(contacto || '<span class="vacio">—</span>')+'</dd>'+
      '<dt>Equipos sénior</dt><dd>'+listaHtml(c.equipos)+'</dd>'+
      '<dt>Cantera</dt><dd>'+listaHtml(c.cantera)+'</dd>';
    document.getElementById('club-estado').value = c.estado || '';
    document.getElementById('club-notas').value = c.notas || '';
    document.getElementById('club-quien').textContent = c.actualizado
      ? 'Última modificación: ' + fecha(c.actualizado) + (c.actualizado_por ? ' · ' + c.actualizado_por : '')
      : '';
    var m = document.getElementById('club-msg'); m.className = 'msg'; m.textContent = '';
    document.getElementById('club-dlg').showModal();
    document.getElementById('club-estado').focus();
  }

  function guardarClub(){
    var m = document.getElementById('club-msg');
    var cuerpo = {
      estado: document.getElementById('club-estado').value,
      notas: document.getElementById('club-notas').value,
      actualizado: clubAbierto.actualizado || ''
    };
    var botones = document.querySelectorAll('#club-dlg .acciones button');
    botones.forEach(function(b){ b.disabled = true; });
    m.className = 'msg'; m.textContent = 'Guardando…';
    api('/admin/clubes/' + clubAbierto.id, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo)
    }).then(function(r){ return r.json(); })
      .then(function(j){
        botones.forEach(function(b){ b.disabled = false; });
        if (!j.ok) { m.className = 'msg bad'; m.textContent = j.error || 'No se ha podido guardar.'; return; }
        var i = clubes.map(function(x){ return x.id; }).indexOf(j.club.id);
        if (i >= 0) clubes[i] = j.club;
        document.getElementById('club-dlg').close();
        pintarClubes();
      }).catch(function(){
        botones.forEach(function(b){ b.disabled = false; });
        m.className = 'msg bad'; m.textContent = 'No hay conexión con el servidor.';
      });
  }

  function clubDeFila(tr){
    return clubes.filter(function(c){ return c.id === +tr.dataset.id; })[0];
  }
  document.getElementById('cuerpo-clubes').addEventListener('click', function(ev){
    if (ev.target.closest('a')) return;
    var tr = ev.target.closest('tr[data-id]');
    if (tr) abrirClub(clubDeFila(tr));
  });
  document.getElementById('cuerpo-clubes').addEventListener('keydown', function(ev){
    var tr = ev.target.closest('tr[data-id]');
    if (tr && ev.key === 'Enter') abrirClub(clubDeFila(tr));
  });
  document.getElementById('club-guardar').addEventListener('click', guardarClub);
  document.getElementById('club-cancelar').addEventListener('click', function(){ document.getElementById('club-dlg').close(); });
  ['buscar-clubes', 'clubes-fed', 'clubes-estado', 'clubes-correo'].forEach(function(id){
    document.getElementById(id).addEventListener(id === 'buscar-clubes' ? 'input' : 'change', pintarClubes);
  });
`;
