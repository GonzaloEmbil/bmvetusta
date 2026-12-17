(function() {
    // La tabla sale del JSON estático que genera la Action de GitHub.
    // La fila de la temporada en curso es la única que cambia, y es la
    // línea del Vetusta en la clasificación de Primera Nacional, que el
    // worker calcula en vivo para la portada: se pide también y, si
    // llega, sustituye a la del JSON (que así deja de depender de que
    // la Action haya corrido). Si el worker no responde en 5 s, se
    // queda la del JSON.
    var TEMPORADA = { code: '2627', label: '2026/2027' };
    // Lo que llega de la federación se pinta como texto, nunca como HTML.
    function escapar(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    var cacheBust = '?v=' + Date.now();
    var estatico = fetch('../data/historia.json' + cacheBust)
        .then(function(r) { return r.ok ? r.json() : []; })
        .catch(function() { return []; });
    var control = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var tope = control ? setTimeout(function() { control.abort(); }, 5000) : null;
    var enVivo = fetch('/api/liga/' + TEMPORADA.code + '/clasificacion.json', control ? { signal: control.signal } : {})
        .then(function(r) { if (!r.ok) throw new Error('api ' + r.status); return r.json(); })
        .then(function(clasif) {
            if (tope) clearTimeout(tope);
            if (!Array.isArray(clasif)) return null;
            var v = null;
            clasif.forEach(function(t) { if (t.es_vetusta) v = t; });
            if (!v || !v.PJ) return null;
            return {
                temporada: TEMPORADA.label, division: '1ª Nacional', fase: 'Liga Regular',
                pos: v.posicion, equipos: clasif.length,
                PJ: v.PJ, PG: v.PG, PE: v.PE, PP: v.PP, puntos: v.puntos,
                GF: v.GF, GC: v.GC, DIF: v.DIF, en_curso: true
            };
        })
        .catch(function() { if (tope) clearTimeout(tope); return null; });
    Promise.all([estatico, enVivo])
        .then(function(res) {
            var data = res[0] || [], viva = res[1];
            if (viva) {
                var i = -1;
                data.forEach(function(s, k) { if (s.temporada === TEMPORADA.label && !s.sub) i = k; });
                if (i >= 0) {
                    // Si la Action ya dio la temporada por cerrada, se respeta.
                    viva.en_curso = data[i].en_curso;
                    data[i] = viva;
                } else {
                    data.push(viva);
                }
            }
            var tbody = document.querySelector('#historia-table tbody');
            if (!tbody || !data.length) return;
            tbody.innerHTML = '';
            // Full fase labels are stored in the data; these are the
            // shorter forms shown only on mobile (see .fase-abbr CSS).
            var faseAbbr = {
                'Liga Regular': 'Liga',
                'Fase Final Asturias': 'F. Final Ast.',
                'Fase de Ascenso': 'F. Ascenso'
            };
            data.forEach(function(s, idx) {
                var tr = document.createElement('tr');
                var difClass = s.DIF > 0 ? 'st-dif-pos' : s.DIF < 0 ? 'st-dif-neg' : 'st-dif-zero';
                var difText = (s.DIF > 0 ? '+' : '') + s.DIF;
                var divClass = (s.division || '').indexOf('2') >= 0 ? 'historia-div-2' : 'historia-div-1';
                tr.className = divClass + (s.sub ? ' historia-sub' : '');

                // Count how many consecutive rows share this temporada
                var sameTemp = idx > 0 && data[idx - 1].temporada === s.temporada;
                // Mark rows that open a new season so CSS can draw a
                // stronger divider between one temporada and the next
                if (idx > 0 && !sameTemp) tr.className += ' historia-season-start';
                var temporadaCell;
                if (s.sub && sameTemp) {
                    temporadaCell = '';
                } else if (s.sub) {
                    // First sub-row of a group: count rowspan
                    var span = 1;
                    for (var j = idx + 1; j < data.length && data[j].temporada === s.temporada; j++) span++;
                    var label = s.temporada + (s.en_curso ? ' *' : '');
                    temporadaCell = '<td class="historia-season" rowspan="' + span + '">' + escapar(label) + '</td>';
                } else {
                    temporadaCell = '<td class="historia-season">' + escapar(s.temporada) + (s.en_curso ? ' *' : '') + '</td>';
                }

                tr.innerHTML =
                    temporadaCell +
                    '<td>' + escapar(s.division || '') + '</td>' +
                    '<td class="historia-fase">' +
                        '<span class="fase-full">' + escapar(s.fase || '') + '</span>' +
                        '<span class="fase-abbr">' + escapar(faseAbbr[s.fase] || s.fase || '') + '</span>' +
                        (s.ascenso ? ' <span class="historia-ascenso">&#9650;</span>' : '') +
                    '</td>' +
                    '<td class="historia-highlight">' + escapar(s.pos) + 'º</td>' +
                    '<td class="historia-highlight">' + escapar(s.puntos) + '</td>' +
                    '<td>' + escapar(s.PJ) + '</td>' +
                    '<td>' + escapar(s.PG) + '</td>' +
                    '<td>' + escapar(s.PE) + '</td>' +
                    '<td>' + escapar(s.PP) + '</td>' +
                    '<td>' + escapar(s.GF) + '</td>' +
                    '<td>' + escapar(s.GC) + '</td>' +
                    '<td class="' + difClass + '">' + escapar(difText) + '</td>';
                tbody.appendChild(tr);
            });
            // Add footnote if any season is en_curso
            if (data.some(function(s) { return s.en_curso; })) {
                var note = document.createElement('p');
                note.className = 'historia-note';
                note.textContent = '* Temporada en curso';
                document.querySelector('.historia-table-wrapper').appendChild(note);
            }
        });
})();

// Máximos goleadores: una sola clasificación con Primera Nacional y Copa
// Principado sumadas por jugador. Las temporadas cerradas de Primera y
// todas las Copas vienen sumadas en data/historia-goleadores.json (lo
// genera la Action); la temporada en curso de Primera se pide al worker
// (los mismos goleadores de la portada) y se suma aquí, con el JSON
// estático de la temporada como respaldo. La Copa se juega en agosto y
// septiembre, así que va entera en el JSON.
(function() {
    var TEMPORADA = { code: '2627', label: '2026/2027' };
    var TOPE = 15;
    var cacheBust = '?v=' + Date.now();

    function clave(n) { return String(n || '').replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim().toUpperCase(); }
    // Lo que llega de la federación se pinta como texto, nunca como HTML.
    function escapar(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    // «FERNANDEZ GRANDA, PABLO» → «Pablo Fernandez Granda»
    var MENUDAS = ['DE', 'DEL', 'LA', 'LAS', 'LOS', 'Y', 'DA', 'DOS'];
    function nombre(raw) {
        var partes = String(raw || '').split(',');
        var apellidos = partes[0] || '', propio = partes.slice(1).join(',');
        function cap(t) { return MENUDAS.indexOf(t) >= 0 ? t.toLowerCase() : t.charAt(0) + t.slice(1).toLowerCase(); }
        var todo = (propio + ' ' + apellidos).trim().split(/\s+/).map(cap).join(' ');
        return todo.charAt(0).toUpperCase() + todo.slice(1);
    }
    // «2021/2022» se ordena bien como texto.
    function anterior(a, b) { return !a ? b : !b ? a : (a < b ? a : b); }

    function pintar(lista) {
        var cont = document.getElementById('hg-lista');
        if (!cont) return;
        if (!lista.length) { cont.innerHTML = '<p class="hg-vacio">Sin datos.</p>'; return; }
        cont.innerHTML = lista.slice(0, TOPE).map(function(p, i) {
            var goles = p.liga + p.copa;
            var media = p.partidos ? String(Math.round(goles / p.partidos * 10) / 10).replace('.', ',') : '0';
            var temps = p.temporadas.length + (p.temporadas.length === 1 ? ' temporada' : ' temporadas');
            return '<div class="hg-fila">' +
                '<span class="hg-pos">' + (i + 1) + '</span>' +
                (p.foto ? '<img class="hg-foto" src="' + escapar(p.foto) + '" alt="" loading="lazy" decoding="async">' : '<span class="hg-foto hg-foto-vacia"></span>') +
                '<span class="hg-jugador"><span class="hg-nombre">' + escapar(nombre(p.nombre)) + '</span>' +
                // Espacios duros dentro de cada dato: en móvil la línea
                // sólo se parte por los puntos.
                '<span class="hg-datos">' + escapar(p.partidos) + '&nbsp;partidos · ' + escapar(media) + '&nbsp;goles/partido · ' + temps.replace(' ', '&nbsp;') + '</span></span>' +
                '<span class="hg-goles"><span class="hg-goles-num">' + escapar(goles) + '</span>' +
                '<span class="hg-goles-txt"><span>' + escapar(p.liga) + ' liga</span><span class="hg-sep"> · </span><span>' + escapar(p.copa) + ' copa</span></span></span>' +
            '</div>';
        }).join('');
    }

    var historico = fetch('../data/historia-goleadores.json' + cacheBust)
        .then(function(r) { return r.ok ? r.json() : null; })
        .catch(function() { return null; });
    var control = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var tope = control ? setTimeout(function() { control.abort(); }, 5000) : null;
    var actual = fetch('/api/liga/' + TEMPORADA.code + '/goleadores.json', control ? { signal: control.signal } : {})
        .then(function(r) { if (!r.ok) throw new Error('api ' + r.status); return r.json(); })
        .catch(function() { return fetch('../data/' + TEMPORADA.code + '/goleadores.json' + cacheBust).then(function(r) { return r.ok ? r.json() : []; }); })
        .then(function(j) { if (tope) clearTimeout(tope); return Array.isArray(j) ? j : []; })
        .catch(function() { return []; });

    Promise.all([historico, actual]).then(function(res) {
        var h = res[0], ahora = res[1];
        if (!h) {
            var c = document.getElementById('hg-lista');
            if (c) c.innerHTML = '<p class="hg-vacio">No se han podido cargar los datos.</p>';
            return;
        }
        // Por jugador: goles de liga y de copa por separado, y partidos y
        // temporadas de las dos competiciones juntas.
        var mapa = {};
        function sumar(lista, campo, temporada) {
            (lista || []).forEach(function(p) {
                var k = clave(p.nombre);
                var e = mapa[k] || (mapa[k] = { nombre: k, liga: 0, copa: 0, partidos: 0, temporadas: [], foto: null });
                e[campo] += p.goles || 0;
                e.partidos += p.partidos || 0;
                (p.temporadas || [temporada]).forEach(function(t) { if (t && e.temporadas.indexOf(t) < 0) e.temporadas.push(t); });
                if (p.foto && (!e.foto || campo === 'liga')) e.foto = p.foto;
            });
        }
        sumar(h.copa && h.copa.goleadores, 'copa');
        sumar(h.primera && h.primera.goleadores, 'liga');
        sumar(ahora, 'liga', TEMPORADA.label);   // la foto más reciente, la de esta temporada
        var lista = Object.keys(mapa).map(function(k) { return mapa[k]; })
            .sort(function(a, b) { return (b.liga + b.copa) - (a.liga + a.copa) || a.partidos - b.partidos || a.nombre.localeCompare(b.nombre); });
        pintar(lista);
        var desde = anterior(h.primera && h.primera.desde, h.copa && h.copa.desde);
        var d = document.getElementById('hg-desde');
        if (d && desde) d.textContent = 'desde ' + desde;
    });
})();

// Fotos que rotan (Fundación, Actualidad): una cada 5 segundos, con
// fundido. Cada bloque va por su cuenta; si sólo tiene una foto, se queda
// quieta.
document.querySelectorAll('.historia-slideshow').forEach(function(caja) {
    var slides = caja.querySelectorAll('.historia-slide');
    if (slides.length < 2) return;
    var i = 0;
    setInterval(function() {
        slides[i].classList.remove('active');
        i = (i + 1) % slides.length;
        slides[i].classList.add('active');
    }, 5000);
});
