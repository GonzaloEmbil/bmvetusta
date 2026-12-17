/* Solicitud de inscripción al IV Torneo — torneo/index.html
 * El formulario se envía al Worker del club, que lo reenvía por correo a
 * balonmanovetusta@gmail.com; no se guarda en ninguna base de datos. Si el
 * envío falla, se ofrece abrir el correo con todo ya escrito, para que nadie
 * se quede sin poder inscribirse.
 */
(function () {
    'use strict';

    var ENDPOINT = 'https://altas.balonmanovetusta.com/torneo';
    var DESTINO = 'balonmanovetusta@gmail.com';

    var form = document.getElementById('torneo-form');
    if (!form) return;

    var boton = form.querySelector('button[type="submit"]');
    var estado = document.getElementById('torneo-estado');
    var ROTULO = boton.textContent;
    var enviando = false;

    var AVISOS = {
        club: 'Indica el nombre del club.',
        localidad: 'Indica la localidad del club.',
        contacto: 'Indica el nombre de la persona de contacto.',
        email: 'Revisa el correo: lo necesitamos para responderte.',
        telefono: 'Revisa el teléfono o déjalo en blanco.',
        categorias: 'Marca al menos una categoría.'
    };

    function limpio(v) {
        return String(v || '').replace(/\s+/g, ' ').trim();
    }

    function recoger() {
        var categorias = [];
        form.querySelectorAll('input[name="categorias"]:checked').forEach(function (c) {
            categorias.push(c.value);
        });
        return {
            club: limpio(form.elements.club.value),
            localidad: limpio(form.elements.localidad.value),
            contacto: limpio(form.elements.contacto.value),
            email: limpio(form.elements.email.value),
            telefono: limpio(form.elements.telefono.value),
            categorias: categorias,
            mensaje: String(form.elements.mensaje.value || '').trim(),
            web: form.elements.web ? form.elements.web.value : ''   // trampa antispam: debe ir vacío
        };
    }

    // Las mismas reglas que aplica el servidor (worker/src/torneo.js), que es
    // quien decide: aquí sólo sirven para avisar antes de enviar.
    function validar(d) {
        var e = [];
        if (d.club.length < 2) e.push('club');
        if (d.localidad.length < 2) e.push('localidad');
        if (d.contacto.length < 2) e.push('contacto');
        if (!/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]{2,}$/.test(d.email)) e.push('email');
        if (d.telefono && !/^\+?[0-9 ()-]{6,20}$/.test(d.telefono)) e.push('telefono');
        if (!d.categorias.length) e.push('categorias');
        return e;
    }

    function cajaDe(nombre) {
        return form.querySelector('[data-campo="' + nombre + '"]');
    }

    // Pinta o quita el aviso de un campo. Devuelve lo que hay que enfocar si
    // el campo está mal.
    function marcarCampo(nombre, mal) {
        var caja = cajaDe(nombre);
        if (!caja) return null;
        var aviso = caja.querySelector('.t27-campo-error');
        var control = caja.querySelector('input, textarea');
        caja.classList.toggle('mal', mal);
        if (aviso) {
            aviso.textContent = mal ? AVISOS[nombre] : '';
            aviso.hidden = !mal;
        }
        if (control && control.type !== 'checkbox') {
            if (mal) control.setAttribute('aria-invalid', 'true');
            else control.removeAttribute('aria-invalid');
        }
        return mal ? control : null;
    }

    function marcar(errores) {
        var primero = null;
        Object.keys(AVISOS).forEach(function (nombre) {
            var control = marcarCampo(nombre, errores.indexOf(nombre) !== -1);
            if (control && !primero) primero = control;
        });
        return primero;
    }

    function decir(texto, clase) {
        estado.textContent = texto || '';
        estado.className = 't27-form-estado' + (clase ? ' ' + clase : '');
    }

    function comoTexto(d) {
        return [
            'SOLICITUD DE INSCRIPCIÓN · IV TORNEO NACIONAL BALONMANO VETUSTA', '',
            'Club: ' + d.club,
            'Localidad: ' + d.localidad,
            'Persona de contacto: ' + d.contacto,
            'Correo: ' + d.email,
            'Teléfono: ' + (d.telefono || '(no indicado)'),
            'Categorías: ' + d.categorias.join(', '), '',
            'Mensaje:',
            d.mensaje || '(sin mensaje)'
        ].join('\n');
    }

    function mostrarOk(d) {
        document.getElementById('torneo-ok-club').textContent = d.club;
        document.getElementById('torneo-ok-email').textContent = d.email;
        var ok = document.getElementById('torneo-ok');
        form.hidden = true;
        ok.hidden = false;
        ok.focus();
    }

    // El envío no ha salido: se deja el formulario como está y se ofrece
    // mandarlo desde el correo de quien escribe, con todo ya redactado. Se
    // monta con nodos y no con HTML para no interpretar nada de lo escrito.
    function salidaPorCorreo(d, porLimite) {
        decir('', 'mal');
        var enlace = document.createElement('a');
        enlace.href = 'mailto:' + DESTINO +
            '?subject=' + encodeURIComponent('Inscripción IV Torneo · ' + d.club) +
            '&body=' + encodeURIComponent(comoTexto(d));
        enlace.textContent = 'Envíanoslo por correo';
        estado.appendChild(document.createTextNode(porLimite
            ? 'Ahora mismo no podemos recibir más solicitudes por el formulario. '
            : 'No hemos podido enviarlo. '));
        estado.appendChild(enlace);
        estado.appendChild(document.createTextNode(' (se abre con todo ya escrito) o inténtalo más tarde.'));
    }

    // Al corregir un campo marcado, su aviso se va sin esperar a reenviar.
    function alCambiar(ev) {
        var caja = ev.target.closest ? ev.target.closest('[data-campo]') : null;
        if (!caja || !caja.classList.contains('mal')) return;
        var nombre = caja.getAttribute('data-campo');
        if (validar(recoger()).indexOf(nombre) === -1) marcarCampo(nombre, false);
    }
    form.addEventListener('input', alCambiar);
    form.addEventListener('change', alCambiar);

    form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        if (enviando) return;

        var d = recoger();
        var errores = validar(d);
        var primero = marcar(errores);
        if (errores.length) {
            decir('Revisa los campos marcados.', 'mal');
            if (primero) primero.focus();
            return;
        }

        enviando = true;
        boton.disabled = true;
        boton.textContent = 'Enviando…';
        decir('', '');

        fetch(ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(d)
        }).then(function (r) {
            return r.json().catch(function () { return null; }).then(function (j) {
                return { estado: r.status, j: j || {} };
            });
        }).then(function (x) {
            if (x.estado === 200 && x.j.ok) { mostrarOk(d); return; }
            // El servidor ha encontrado algo que aquí se pasó: se marca igual.
            if (x.estado === 422 && Array.isArray(x.j.campos)) {
                var control = marcar(x.j.campos);
                decir('Revisa los campos marcados.', 'mal');
                if (control) control.focus();
                return;
            }
            salidaPorCorreo(d, x.estado === 429);
        }).catch(function () {
            salidaPorCorreo(d, false);
        }).then(function () {
            enviando = false;
            boton.disabled = false;
            boton.textContent = ROTULO;
        });
    });

    // El botón llega desactivado en el HTML: sin este script no hay a dónde
    // enviar, y un envío normal del formulario no llevaría a ninguna parte.
    boton.disabled = false;
})();
