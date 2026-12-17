// Solicitud de inscripción al torneo (formulario de balonmanovetusta.com/torneo/).
//
// No se guarda en la base de datos: el Worker sólo comprueba lo que llega y lo
// reenvía por correo al buzón del club, con la dirección de quien escribe en
// «Responder a» para que baste con contestar al correo.
//
// A quien escribe NO se le manda copia. Si se hiciera, cualquiera podría usar
// el formulario para enviar correos del club a la dirección que quisiera.

export const CATEGORIAS = ['Cadete masculino', 'Cadete femenino', 'Infantil masculino', 'Infantil femenino'];

// Topes de cada campo. Los mismos que pone el formulario en sus maxlength.
const MAX = { club: 120, localidad: 80, contacto: 120, email: 160, telefono: 20, mensaje: 2000 };

/** Texto en una línea: sin saltos ni caracteres de control, que en un asunto
 *  o en un «Responder a» servirían para colar cabeceras. */
function linea(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Texto de varias líneas: conserva los saltos y quita el resto de controles. */
function parrafos(v, max) {
  return String(v == null ? '' : v)
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

/**
 * Limpia y valida lo que manda el formulario.
 * Devuelve { datos, errores }: `errores` lleva el nombre de cada campo que no
 * pasa, y `datos` sólo vale si viene vacío.
 */
export function validarTorneo(d) {
  d = d && typeof d === 'object' ? d : {};
  const datos = {
    club: linea(d.club, MAX.club),
    localidad: linea(d.localidad, MAX.localidad),
    contacto: linea(d.contacto, MAX.contacto),
    email: linea(d.email, MAX.email).toLowerCase(),
    telefono: linea(d.telefono, MAX.telefono),
    // Sólo las categorías del torneo, sin repetir y en su orden.
    categorias: CATEGORIAS.filter((c) => Array.isArray(d.categorias) && d.categorias.includes(c)),
    mensaje: parrafos(d.mensaje, MAX.mensaje),
  };

  const errores = [];
  if (datos.club.length < 2) errores.push('club');
  if (datos.localidad.length < 2) errores.push('localidad');
  if (datos.contacto.length < 2) errores.push('contacto');
  if (!/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]{2,}$/.test(datos.email)) errores.push('email');
  // El teléfono es opcional; si viene, que lo parezca.
  if (datos.telefono && !/^\+?[0-9 ()-]{6,20}$/.test(datos.telefono)) errores.push('telefono');
  if (!datos.categorias.length) errores.push('categorias');
  return { datos, errores };
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
  ));
}

/** Fecha y hora de España, dd/mm/aaaa hh:mm. */
function cuando(ahora) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(ahora).map((x) => [x.type, x.value]));
  return `${p.day}/${p.month}/${p.year} a las ${p.hour}:${p.minute}`;
}

/**
 * El correo que recibe el club. `datos` es lo que devuelve validarTorneo.
 * `ahora` se inyecta en las pruebas.
 */
export function correoTorneo(datos, ahora = new Date()) {
  const filas = [
    ['Club', datos.club],
    ['Localidad', datos.localidad],
    ['Persona de contacto', datos.contacto],
    ['Correo', datos.email],
    ['Teléfono', datos.telefono || '(no indicado)'],
    ['Categorías', datos.categorias.join(', ')],
  ];
  const pie = `Enviado desde balonmanovetusta.com/torneo el ${cuando(ahora)}. ` +
    'Para contestar basta con responder a este correo: la respuesta va a la persona de contacto.';

  const texto = [
    'SOLICITUD DE INSCRIPCIÓN · IV TORNEO NACIONAL BALONMANO VETUSTA',
    '',
    ...filas.map(([k, v]) => `${k}: ${v}`),
    '',
    'Mensaje:',
    datos.mensaje || '(sin mensaje)',
    '',
    pie,
  ].join('\n');

  const celda = 'padding:8px 0;border-top:1px solid #e2e5ea;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.45;vertical-align:top';
  const html = `<!DOCTYPE html><html lang="es"><body style="margin:0;padding:24px;background:#f4f4f5">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e5ea;border-radius:10px">
<tr><td style="padding:22px 24px">
<p style="margin:0 0 4px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:1.2px;text-transform:uppercase;color:#7b828b">IV Torneo Nacional Balonmano Vetusta</p>
<p style="margin:0 0 18px;font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:bold;line-height:1.25;color:#14161a">Solicitud de inscripción de ${esc(datos.club)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse">
${filas.map(([k, v]) => `<tr><td style="${celda};width:38%;color:#7b828b">${esc(k)}</td><td style="${celda};color:#14161a;font-weight:bold;word-break:break-word">${esc(v)}</td></tr>`).join('\n')}
</table>
<p style="margin:18px 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:1.2px;text-transform:uppercase;color:#7b828b">Mensaje</p>
<p style="margin:0 0 20px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#14161a;white-space:pre-wrap;word-break:break-word">${esc(datos.mensaje || '(sin mensaje)')}</p>
<p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#7b828b">${esc(pie)}</p>
</td></tr></table>
</body></html>`;

  return { asunto: `Inscripción IV Torneo · ${datos.club}`, texto, html };
}
