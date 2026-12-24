/**
 * Panel de la zona privada: abonados, patrocinadores, campañas y redes.
 *
 * Se sirve DESDE EL WORKER, no desde GitHub Pages, y sólo en
 * admin.balonmanovetusta.com, detrás de Cloudflare Access. Este archivo es
 * solo la interfaz: el repositorio no contiene ninguna credencial y las
 * comprobaciones ocurren en el servidor (acceso.js), así que clonarlo no da
 * acceso a nada.
 *
 * No hay contraseña ni sesión propia. La identidad viaja en la cookie de
 * Access, y como el navegador la manda sola, el servidor sólo acepta
 * escrituras cuyo Origin sea el del propio panel.
 */
// Escudo en versión oscura (la de fondos claros), reducido a 128px e incrustado
// como data: URI. Va dentro del HTML a propósito: el panel no carga ningún
// recurso externo, y enlazarlo a la web del club obligaría a abrir la
// Content-Security-Policy a otro origen por una imagen.
const ESCUDO = 'data:image/png;base64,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';

import { DESCARGAS_JS } from './descargas.js';
import { CAMPANAS_JS } from './campanas-panel.js';
import { PROSPECTOS_JS } from './prospectos-panel.js';
import { CLUBES_JS } from './clubes-panel.js';
import { JUGADORES_JS } from './jugadores-panel.js';
import { EQUIPOS_JS } from './equipos-panel.js';
import { INICIO_JS } from './inicio-panel.js';
import { RESULTADOS_JS } from './resultados-panel.js';
import { GRAFICA_JS } from './grafica-panel.js';
import { MVP_JS } from './mvp-panel.js';
import { CARTEL_JS } from './cartel-panel.js';

export const ADMIN_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Abonados · Balonmano Vetusta</title>
<style>
*,*::before,*::after{box-sizing:border-box}
/* hidden tiene que ocultar siempre, aunque la regla del elemento le dé otro
   display (la caja de programar es flex y, sin esto, salía abierta). */
[hidden]{display:none!important}
/* La letra de la web del club, servida desde balonmanovetusta.com (la CSP
   del panel la permite en font-src). Mientras llega, la del sistema. */
@font-face{font-family:'Inter';src:url('https://balonmanovetusta.com/src/assets/fonts/inter.woff2') format('woff2');font-weight:100 900;font-style:normal;font-display:swap}
/* Colores del club en tono sobrio: el azul marino para lo que se pulsa y lo
   activo, y el amarillo sólo como detalle (no sirve para texto sobre blanco). */
:root{--t:#14161a;--t2:#4a5058;--t3:#7b828b;--l:#e2e5ea;--l2:#cbd1d9;--bg:#fff;--bg2:#f6f7f9;--ok:#17803d;--err:#c0392b;
  --marino:#20247c;--marino2:#171a5e;--marino-s:#eef0fa;--amarillo:#fded3a;--anillo:rgba(32,36,124,.16)}
body{margin:0;background:var(--bg);color:var(--t);font:15px/1.5 'Inter',-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;letter-spacing:-.006em;-webkit-font-smoothing:antialiased}
td,.kpi b,.mod b{font-variant-numeric:tabular-nums}
/* Cabecera: en el escritorio no se ve (la barra lateral ya dice dónde se
   está), pero el título sigue ahí para los lectores de pantalla. En el móvil
   es la barra con el botón del menú y el título. */
header{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
header h1{font-size:1.1rem;margin:0;font-weight:800;letter-spacing:-.3px}
button{font:inherit;cursor:pointer;border-radius:9px;border:1.5px solid var(--l2);background:var(--bg);padding:9px 15px;font-weight:600}
button:hover{background:var(--bg2)}
button.pri{background:var(--marino);color:#fff;border-color:var(--marino)}
button.pri:hover{background:var(--marino2);border-color:var(--marino2)}
button:disabled{opacity:.5;cursor:default}
/* Foco visible con teclado en todo el panel (con ratón no aparece). */
:where(button,a,input,select,textarea,summary,tr[tabindex]):focus-visible{outline:2px solid var(--marino);outline-offset:2px}
.boton-archivo:focus-within{outline:2px solid var(--marino);outline-offset:2px}
main{padding:22px}
/* Acceso */
.msg{font-size:.9rem;margin-top:12px;min-height:20px}
.msg.bad{color:var(--err)}
/* Resumen.
   En rejilla y no en fila: con flex, cada tarjeta se anchaba según lo largo
   que fuera su texto y la fila quedaba desigual. Con columnas iguales se
   alinean todas y, al no caber las seis, bajan de tres en tres, que es
   justamente como se agrupan: tres de gente y tres de dinero. El ancho
   máximo evita que en un monitor grande queden seis tarjetas larguísimas con
   un número diminuto dentro. */
.resumen{margin-bottom:22px}
.kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:522px}
.kpi{background:var(--bg2);border:1px solid var(--l);border-radius:11px;padding:12px 16px;min-width:0}
.kpi b{display:block;font-size:1.5rem;letter-spacing:-.5px}
.kpi span{display:block;font-size:.72rem;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;color:var(--t3);line-height:1.3}
/* Reparto por modalidad: misma familia visual pero en segundo plano, para que
   no compita con los indicadores de arriba. Lleva rótulo porque si no, esas
   cuatro cifras sueltas parecen más indicadores con nombres crípticos. */
/* Cada reparto cuelga de SU indicador: la tarjeta de Abonados o la de Compras
   hace de raíz y el desglose cuelga de ella. Por eso esas dos no están en la
   fila de indicadores de abajo — estarían contadas dos veces, y además el
   árbol no podría nacer de ellas: un grupo de cuatro tarjetas no cabe bajo una
   sola columna de esa fila.
   El raíl horizontal se dibuja con el borde superior de cada rama, estirado
   desde su centro hasta el centro de la siguiente; la última no lo lleva, y
   por eso no sobresale por los lados. */
/* Cuatro columnas idénticas que reparten todo el ancho: mismo hueco entre
   árboles y el primero y el último a ras de los márgenes. Que las columnas
   sean iguales tiene un precio: el árbol de modalidad mete cuatro tarjetas
   donde los demás meten dos, así que las suyas salen más estrechas. */
.arboles{display:grid;grid-template-columns:minmax(0,1fr);gap:26px;margin-bottom:20px}
/* La raíz se centra sobre el grupo para que el tronco caiga por su eje. El
   alto mínimo las iguala aunque una cifra ocupe más que otra. */
.raiz{width:min(100%,186px);margin:0 auto;min-height:77px;display:flex;flex-direction:column;justify-content:center}
.tronco{width:0;height:11px;margin:0 auto;border-left:1px solid var(--l2)}
.ramas{display:grid;gap:10px;height:9px}
.ramas i{position:relative}
.ramas i::before{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:1px solid var(--l2)}
.ramas i::after{content:"";position:absolute;left:50%;right:calc(-10px - 50%);top:0;border-top:1px solid var(--l2)}
.ramas i:last-child::after{content:none}
.mods{display:grid;gap:10px}
.mods,.ramas{grid-template-columns:repeat(2,minmax(0,1fr))}
.arbol.tres .mods,.arbol.tres .ramas{grid-template-columns:repeat(3,minmax(0,1fr))}
.mod{border:1px solid var(--l);border-radius:9px;padding:8px 11px;min-width:0}
.mod b{display:block;font-size:1.1rem;line-height:1.2}
/* Con cuatro columnas iguales, las tarjetas del árbol de modalidad son la
   mitad de anchas que las de los demás y «MATRIMONIO» no cabe en una línea.
   Se parte con guion en vez de desbordar el recuadro. */
.mod span{display:block;font-size:.7rem;font-weight:700;letter-spacing:.4px;text-transform:uppercase;color:var(--t3);overflow-wrap:break-word;hyphens:auto}
/* Los cortes van a mano y no con auto-fit: seis y cuatro tarjetas se reparten
   bien en 2, 3 y 6 columnas, mientras que dejando decidir al navegador se
   quedaba una suelta al final de la fila. */
/* Los cortes miden el ancho de <main>, no el de la ventana: con la barra
   lateral el contenido es 220px más estrecho que la pantalla, y con media
   queries los árboles se apretarían justo en el tramo en que no caben. Los
   umbrales son los de antes menos el relleno de main (22px por lado). */
@container (min-width:576px){
  .kpis{grid-template-columns:repeat(3,minmax(0,1fr))}
  /* Las ramas tienen que partir la fila igual que las tarjetas, o el raíl
     dejaría de caer sobre el centro de cada una. */
  .arbol:not(.dos):not(.tres) .mods,
  .arbol:not(.dos):not(.tres) .ramas{grid-template-columns:repeat(5,minmax(0,1fr))}
}

/* En estrecho las cuatro modalidades bajan a dos filas, y un árbol de una sola
   rama por columna dejaría el raíl colgando sobre la fila de arriba. Se
   retiran los trazos y queda el número como rótulo, que es lo que dicen. */
/* Los cuatro en fila sólo a partir de aquí. Con columnas iguales, el árbol de
   modalidad mete cuatro tarjetas donde los demás meten dos, y por debajo de
   este ancho sus rótulos empiezan a partirse en varias líneas. Antes que eso,
   mejor dos y dos, que da tarjetas holgadas. */
/* Los tres árboles, en una sola fila en cualquier pantalla de ordenador.
   Cada columna es proporcional a las tarjetas que cuelgan de ella (3, 5 y
   2): así todas miden lo mismo y el árbol de modalidad no se aprieta, que
   es lo que pasaba con columnas iguales. El rótulo de las tarjetas
   crece y mengua con el ancho (cqi) para que «MATRIMONIO» o «POR ABONADO»
   quepan siempre en una línea. Por debajo de este ancho (tablet), un árbol
   debajo de otro. */
@container (min-width:880px){
  .arboles{grid-template-columns:minmax(0,3fr) minmax(0,5fr) minmax(0,2fr);column-gap:clamp(10px,2cqi,26px)}
  .mod{padding-left:clamp(4px,.55cqi,11px);padding-right:clamp(4px,.55cqi,11px)}
  .mod span{font-size:clamp(.42rem,.75cqi,.7rem);letter-spacing:0;white-space:nowrap}
}
@container (max-width:575px){
  .tronco,.ramas{display:none}
  .raiz{text-align:left}
  /* Tres tarjetas por fila: el rótulo se ajusta para que «COMPROMISOS» quepa
     en una línea sin partirse. */
  .arbol.tres .mod{padding-left:8px;padding-right:8px}
  .arbol.tres .mod span{font-size:.62rem;letter-spacing:0;hyphens:none}
}
/* Tabla */
/* El scroll lateral se queda sólo como red de seguridad: lo normal es que la
   tabla se encoja hasta caber, y sólo si tuviera que encogerse tanto que
   dejara de leerse se permite arrastrarla. */
.tabla-wrap{overflow-x:auto;border:1px solid var(--l);border-radius:12px}
table{border-collapse:collapse;width:100%;font-size:.88rem}
th,td{padding:10px 11px;text-align:left;border-bottom:1px solid var(--l);white-space:nowrap;vertical-align:top}
/* Celdas agrupadas de los abonados: en el escritorio, DNI bajo el nombre,
   forma de pago bajo la modalidad y correo bajo el móvil; en el móvil, cada
   dato en su línea de la ficha. */
@media (min-width:769px){ .tabla-wrap .solo-movil{display:none} }
@media (max-width:768px){ .tabla-wrap .solo-ancho{display:none} }
/* Fila bajo el ratón: se oscurece un poco sobre su propio color. */
tbody tr:hover>td{background-image:linear-gradient(rgba(32,36,124,.04),rgba(32,36,124,.04))}
/* Enlaces dentro de las tablas: sin el subrayado fuerte, que en las columnas
   de contacto lo llenaba todo. */
td a{color:inherit;text-decoration:underline;text-decoration-color:var(--l2);text-underline-offset:3px}
td a:hover{color:var(--marino);text-decoration-color:currentColor}
th{background:var(--bg2);font-size:.7rem;letter-spacing:1px;text-transform:uppercase;color:var(--t3);position:sticky;top:0}
tbody tr:last-child td{border-bottom:none}
tbody tr.pagado{background:#f2fbf5}
/* Abonos sin cargo («Compromisos»): en azul, para no confundirlos con los
   pagados. */
tbody tr.gratis{background:#eef4ff}
td.num{font-weight:800}
.chip{display:inline-block;padding:3px 9px;border-radius:999px;font-size:.72rem;font-weight:700;border:1px solid var(--l2)}
.chip.si{background:#e7f7ec;border-color:#a9dcb8;color:var(--ok)}
.chip.gratis{background:#e3edff;border-color:#a9c4f5;color:#1f58c7}
.chip.no{background:#fdf3f2;border-color:#e8b4ae;color:var(--err)}
.chip.tit{background:#eef1f6;color:var(--t2)}
tbody tr.asoc td.nom{padding-left:26px;position:relative}
tbody tr.asoc td.nom::before{content:"↳";position:absolute;left:12px;color:var(--t3)}
/* La de asociado va en hueco, para que la de titular siga destacando. El
   borde a trazos y el cursor avisan de que guarda algo debajo: el vínculo y
   el número del titular salen al posar el ratón. */
.chip.aso{background:var(--bg);color:var(--t3);border-style:dashed;cursor:help}
/* En escritorio el vínculo vive en el título emergente de la etiqueta; en
   táctil no hay forma de sacarlo, así que allí se escribe. */
.vinc-tactil{display:none}
.detalle{font-size:.82rem;color:var(--t2);white-space:normal;min-width:200px;max-width:280px}
.vacio{color:var(--t3)}
th[title]{cursor:help;text-decoration:underline dotted 1px;text-underline-offset:3px}
/* Dinero a la izquierda y buscador a la derecha, alineados por abajo para que
   el borde inferior del campo case con el de las tarjetas. El margen
   automático es lo que lo empuja al extremo derecho. */
.fila-mods{display:flex;gap:12px 16px;align-items:center;flex-wrap:wrap}
.filtros{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-left:auto}
/* Descargar va junto a la búsqueda: baja lo que se ve con ella y el filtro. */
.filtros .descargar{display:inline-flex;align-items:center;gap:7px}
/* Misma barra en todas las páginas con tabla: búsqueda y filtros a la
   izquierda; el recuento y la acción principal, a la derecha. */
.filtros.izq{margin-left:0}
.filtros input,.filtros select,.filtros button{height:42px}
.filtros.con-descarga{flex:1 1 auto;margin-left:0}
.filtros.con-descarga .descargar{margin-left:auto}
.cuenta-tabla{margin-left:auto;align-self:center;font-size:.85rem;color:var(--t3);white-space:nowrap}
/* Enlaces con aspecto de botón (el dossier se abre o se descarga: son
   enlaces de verdad, no botones con guion). */
a.boton{display:inline-flex;align-items:center;gap:7px;height:42px;padding:0 15px;border-radius:9px;border:1.5px solid var(--l2);background:var(--bg);color:var(--t);font-weight:600;text-decoration:none;white-space:nowrap}
a.boton:hover{background:var(--bg2)}
a.boton.pri{background:var(--marino);color:#fff;border-color:var(--marino)}
a.boton.pri:hover{background:var(--marino2);border-color:var(--marino2)}
.dossier-info{font-size:.85rem;color:var(--t3);white-space:nowrap;margin-right:4px}
@media (max-width:768px){
  .filtros.dossier a.boton{flex:1 1 0;justify-content:center}
  .dossier-info{width:100%;margin:0}
}
.cuenta-tabla+.pri{margin-left:0}

/* ── Móvil ────────────────────────────────────────────────────────────────
   Dieciséis columnas no caben en un teléfono por mucho que se encojan, así
   que la tabla se deshace: cada fila pasa a ser una ficha y cada celda una
   línea de «etiqueta … valor». La etiqueta sale del data-k de la celda, de
   modo que la cabecera de la tabla y las fichas no pueden desincronizarse:
   son el mismo HTML. */
@media (max-width: 768px){
  main{padding:14px}
  header{position:static;width:auto;height:auto;overflow:visible;clip:auto;white-space:normal;display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--l);box-shadow:inset 0 3px 0 var(--amarillo)}

  .filtros{margin-left:0;width:100%}
  .filtros input{width:100%;min-width:0}
  /* En los abonados, la búsqueda y Descargar comparten fila. */
  .filtros.con-descarga{flex-wrap:nowrap}
  .filtros.con-descarga input{width:auto;flex:1 1 auto}

  .tabla-wrap{border:0;border-radius:0;overflow:visible}
  table{font-size:.9rem}
  thead{display:none}

  tbody tr{
    display:flex;
    flex-direction:column;
    border:1px solid var(--l);
    border-radius:12px;
    padding:12px 14px;
    margin-bottom:10px;
  }
  tbody tr.asoc{margin-left:14px}
  tbody tr.asoc td.nom{padding-left:0}
  tbody tr.asoc td.nom::before{content:none}

  tbody td{
    order:2;          /* número y nombre se adelantan; el resto, en su orden */
    display:flex;
    justify-content:space-between;
    align-items:baseline;
    gap:14px;
    padding:4px 0;
    border:0;
    white-space:normal;
    text-align:right;
    min-width:0;
  }

  tbody td::before{
    content:attr(data-k);
    flex:0 0 auto;
    font-size:.68rem;
    font-weight:700;
    letter-spacing:.8px;
    text-transform:uppercase;
    color:var(--t3);
    text-align:left;
  }

  /* Número y nombre hacen de titular de la ficha: sin etiqueta y en grande. */
  tbody td.num{order:0}
  tbody td.nom{order:1}
  tbody td.num,
  tbody td.nom{display:block;text-align:left;padding:0}
  tbody td.logo{order:0;display:block;padding:0 0 8px;width:auto}
  tbody td.logo::before{content:none}
  tbody td.num::before,
  tbody td.nom::before{content:none}
  tbody td.num{font-size:1.35rem;line-height:1.1}
  tbody td.nom{font-size:1rem;font-weight:600;padding-bottom:8px;border-bottom:1px solid var(--l);margin-bottom:8px}

  /* Las filas sin dato no ocupan sitio: una ficha con ocho rayas no dice nada. */
  tbody td:has(> .vacio:only-child){display:none}

  .detalle{max-width:none;min-width:0;text-align:right}

  .chip.aso{cursor:default}
  .vinc-tactil{display:block;font-size:.82rem;color:var(--t2);padding-top:4px}
}
.filtros input{padding:9px 12px;border:1.5px solid var(--l2);border-radius:9px;font:inherit;min-width:220px}
.filtros input[type=search]{width:290px;padding-left:36px;background:var(--bg) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%237b828b' stroke-width='2.2' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='m20 20-3.5-3.5'/%3E%3C/svg%3E") no-repeat 12px center}
.filtros input:focus,.filtros select:focus{outline:none;border-color:var(--marino);box-shadow:0 0 0 3px var(--anillo)}
/* Barra lateral: una entrada por sección del área privada y, colgando de
   cada una, sus subpestañas. Ocupa todo el alto y se queda quieta al bajar
   por la tabla, que es larga. La navegación tiene su propio scroll para que
   la cuenta, al pie, se vea siempre. */
.cuerpo{display:flex;align-items:flex-start;min-height:100vh}
.lateral{flex:0 0 196px;min-width:0;position:sticky;top:0;height:100vh;background:var(--bg2);border-right:1px solid var(--l);display:flex;flex-direction:column;box-shadow:inset 0 3px 0 var(--amarillo)}
.lateral nav{flex:1 1 auto;overflow-y:auto;padding:14px 10px 18px}
.marca{display:flex;align-items:center;gap:9px;height:77px;flex:0 0 auto;padding:0 14px;border-bottom:1px solid var(--l);font-weight:800;font-size:1rem;letter-spacing:-.2px;white-space:nowrap}
.marca .escudo{width:54px;height:54px;display:block;flex:0 0 auto}
.columna{flex:1 1 auto;min-width:0}
/* La sección: icono y nombre. Lleva a su primera subpestaña. La que
   contiene la pestaña abierta (.activa) se marca en negro; las demás, en gris. */
.lateral .seccion{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;padding:8px 10px;border-radius:9px;font-weight:700;font-size:.92rem;color:var(--t2);text-align:left}
.lateral .seccion:hover{background:#eceef2;color:var(--t)}
.lateral .seccion svg{flex:0 0 auto;color:var(--t3)}
.lateral .grupo.activa .seccion{color:var(--marino)}
.lateral .grupo.activa .seccion svg{color:var(--marino)}
/* Una sección sin subpestañas (Jugadores, Abonados, Torneo) es ella misma la pestaña. */
.lateral .seccion[aria-current="page"]{background:var(--bg);box-shadow:0 0 0 1px var(--l),0 1px 2px rgba(20,22,26,.06)}
.lateral .grupo+.grupo{margin-top:10px}
/* Las subpestañas cuelgan de una guía vertical; la abierta, en blanco con un
   trazo negro sobre la guía, para que se lea de un vistazo dónde se está. */
.lateral .subs{display:flex;flex-direction:column;gap:1px;margin:2px 0 0 19px;padding-left:10px;border-left:1px solid var(--l2)}
.lateral .sub{position:relative;border:0;background:none;text-align:left;padding:6px 10px;border-radius:7px;color:var(--t2);font-weight:500;font-size:.9rem}
.lateral .sub:hover{background:#eceef2;color:var(--t)}
.lateral .sub[aria-current="page"]{background:var(--bg);color:var(--marino);font-weight:700;box-shadow:0 0 0 1px var(--l),0 1px 2px rgba(20,22,26,.06)}
.lateral .sub[aria-current="page"]::before{content:"";position:absolute;left:-12px;top:6px;bottom:6px;width:3px;border-radius:3px;background:var(--amarillo);box-shadow:0 0 0 1px rgba(122,104,0,.18)}
.lateral button:focus-visible,#menu:focus-visible{outline:2px solid var(--marino);outline-offset:1px}
/* Al pie: quién ha entrado y el botón de salir. El correo se recorta con
   puntos suspensivos y entero en el title. */
.cuenta{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:10px 8px 10px 12px;border-top:1px solid var(--l)}
.avatar{flex:0 0 auto;width:28px;height:28px;border-radius:50%;background:var(--marino);color:#fff;display:grid;place-items:center;font-weight:700;font-size:.8rem;text-transform:uppercase}
.quien{flex:1 1 auto;min-width:0;font-size:.78rem;color:var(--t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cuenta .icono{flex:0 0 auto;display:grid;place-items:center;width:30px;height:30px;padding:0;border:0;background:none;color:var(--t3);border-radius:8px}
.cuenta .icono:hover{background:#eceef2;color:var(--t)}
#salir:hover{color:var(--err)}
/* Recargar: el icono gira mientras se piden los datos y luego, un momento,
   pasa a un ✓ verde o a una ✕ roja. */
#recargar .i-ok,#recargar .i-error{display:none}
#recargar[data-estado="ok"] .i-recargar,#recargar[data-estado="error"] .i-recargar{display:none}
#recargar[data-estado="ok"] .i-ok{display:block}
#recargar[data-estado="error"] .i-error{display:block}
#recargar[data-estado="ok"]{color:var(--ok)}
#recargar[data-estado="error"]{color:var(--err)}
#recargar:disabled{cursor:default;opacity:1}
#recargar[data-estado="cargando"] .i-recargar{animation:girar .8s linear infinite}
@keyframes girar{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){ #recargar[data-estado="cargando"] .i-recargar{animation:none;opacity:.5} }
/* El botón del menú y el velo sólo existen en el móvil. */
#menu,.velo{display:none}
main{container-type:inline-size}
/* Filtro de renovación: tres opciones excluyentes en una sola pieza. */
.segmento{display:inline-flex;border:1.5px solid var(--l2);border-radius:9px;overflow:hidden}
.segmento button{border:0;border-radius:0;padding:8px 13px;font-size:.85rem}
.segmento button+button{border-left:1.5px solid var(--l2)}
.segmento button.on{background:var(--marino);color:#fff}
.kpis.cuatro{max-width:820px}
/* Patrocinadores: el logo en una cajita blanca, como en la web. */
.logo-patro{display:block;width:96px;height:48px;object-fit:contain;background:#fff;border:1px solid var(--l);border-radius:8px;padding:4px}
td.logo{width:1%}
#vista-patro2526 td,#vista-patro2627 td{vertical-align:middle}
td.web a{color:var(--t2)}
td.tel{white-space:normal;min-width:150px}
/* Candidatos a patrocinador */
.fila-posible{cursor:pointer}
.fila-posible:hover td{background:var(--bg2)}
#vista-posibles td{vertical-align:top;white-space:normal}
@media (min-width:769px){
  #vista-posibles td.zona{min-width:120px;max-width:170px}
  #vista-posibles td.motivo{min-width:200px;max-width:300px}
  #vista-posibles td.contacto{white-space:nowrap}
}
.lineas{display:block}
/* Un correo largo no tiene por dónde partirse y ensancharía la ficha en el móvil. */
#vista-posibles .lineas a{overflow-wrap:anywhere}
td .sector{display:block;font-size:.8rem;font-weight:400;color:var(--t3);white-space:normal}
/* Candidato con aviso («No contactar…»): la fila en rojo y el texto debajo
   del nombre. */
.fila-posible.avisada td{background:#fdf1ef}
.fila-posible.avisada:hover td{background:#fbe3df}
.fila-posible.avisada td.nom{box-shadow:inset 3px 0 0 var(--err);color:var(--err)}
td .aviso-rojo{display:block;margin-top:3px;font-size:.8rem;font-weight:700;color:var(--err);white-space:normal}
@media (max-width:768px){
  tbody tr.fila-posible.avisada{background:#fdf1ef;border-color:#e9b3aa}
  .fila-posible.avisada td.nom{box-shadow:none;border-bottom-color:#e9b3aa}
}
dialog#posible{border:0;border-radius:16px;padding:0;width:min(94vw,760px);max-height:92vh;color:var(--t);box-shadow:0 24px 64px rgba(0,0,0,.28)}
dialog#posible::backdrop{background:rgba(20,22,26,.45)}
#posible .caja{padding:24px}
#posible h2{margin:0 0 18px;font-size:1.15rem}
.rejilla{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 16px}
.rejilla .ancho{grid-column:1/-1}
.rejilla .campo{margin-bottom:14px}
.rejilla select{width:100%;padding:10px 12px;border:1.5px solid var(--l2);border-radius:9px;font:inherit;background:var(--bg)}
.rejilla input[type=date]{width:100%;padding:9px 12px;border:1.5px solid var(--l2);border-radius:9px;font:inherit;background:var(--bg)}
#posible .rejilla textarea{min-height:90px}
#posible .acciones{justify-content:flex-end;align-items:center}
/* Clubes para el Torneo */
.fila-club{cursor:pointer}
.fila-club:hover td{background:var(--bg2)}
#vista-clubes td{vertical-align:top;white-space:normal}
#vista-clubes .lineas a{overflow-wrap:anywhere}
@media (min-width:769px){
  #vista-clubes td.zona{min-width:130px;max-width:190px}
  #vista-clubes td.contacto{min-width:220px}
  #vista-clubes td.equipos{white-space:nowrap}
}
.filtros select{padding:9px 10px;border:1.5px solid var(--l2);border-radius:9px;font:inherit;background:var(--bg)}
@media (max-width:768px){ .filtros select{flex:1 1 140px;min-width:0} }
.estado-club{display:inline-block;padding:3px 9px;border-radius:99px;font-size:.78rem;font-weight:800;white-space:nowrap;background:#eceef2;color:var(--t2)}
.estado-club.e-contactado{background:#e6effc;color:#1d4f91}
.estado-club.e-interesado{background:#fff4d6;color:#7a5600}
.estado-club.e-inscrito{background:#dff3e4;color:#1e6b34}
.estado-club.e-descartado{background:#f3e3e3;color:#8a2b2b}
.aviso-clubes{margin:10px 0 0;font-size:.82rem;color:var(--t3)}
dialog#club-dlg{border:0;border-radius:16px;padding:0;width:min(94vw,760px);max-height:92vh;color:var(--t);box-shadow:0 24px 64px rgba(0,0,0,.28)}
dialog#club-dlg::backdrop{background:rgba(20,22,26,.45)}
#club-dlg .caja{padding:24px}
#club-dlg h2{margin:0 0 14px;font-size:1.15rem}
#club-datos{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:6px 16px;margin:0 0 18px;font-size:.9rem}
#club-datos dt{font-weight:800;color:var(--t3)}
#club-datos dd{margin:0;overflow-wrap:anywhere}
#club-datos ul{margin:0;padding-left:18px}
#club-dlg .rejilla textarea{min-height:90px}
#club-dlg .acciones{justify-content:flex-end;align-items:center}
@media (max-width:560px){ #club-datos{grid-template-columns:minmax(0,1fr)} #club-datos dd{margin-bottom:6px} }
/* Inicio */
a.marca{color:inherit;text-decoration:none}
a.marca:hover span{text-decoration:underline;text-underline-offset:3px}
a.marca[aria-current] span{color:var(--t)}
.inicio-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
@media (max-width:700px){ .inicio-grid{grid-template-columns:minmax(0,1fr)} }
.ini-tarjeta{border:1px solid var(--l);border-radius:14px;padding:18px 18px 12px;background:var(--bg);min-width:0}
.ini-tarjeta h2{margin:0;font-size:.78rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--t3)}
.ini-cifra{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:6px 0 10px}
.ini-cifra .cifra-grande{font-size:2.1rem;line-height:1;font-weight:800;letter-spacing:-.02em;color:var(--t)}
.ini-cifra .delta{font-size:.84rem;color:var(--t2)}
.ini-graf{display:block;width:100%;height:190px}
.ini-graf .rejilla{stroke:var(--l);stroke-width:1}
.ini-graf .base{stroke:var(--l2);stroke-width:1}
.ini-graf .eje{font-size:11.5px;fill:var(--t3)}
.ini-graf .cifra-col{font-size:11.5px;font-weight:800;fill:var(--t)}
.ini-graf .zona{cursor:default}
.ini-tip{position:fixed;z-index:50;pointer-events:none;padding:6px 10px;border-radius:8px;background:var(--t);color:#fff;font-size:.8rem;font-weight:700;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.18)}
/* Dossiers del Inicio: una tarjeta por PDF, con la portada como vista previa. */
.ini-dossiers{margin:0 0 16px}
.ini-dossiers>h2{margin:0 0 10px;font-size:.78rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--t3)}
.dossiers-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.dossier-tarjeta{display:flex;flex-direction:column;border:1px solid var(--l);border-radius:14px;background:var(--bg);overflow:hidden;min-width:0}
.dossier-portada{display:grid;place-items:center;aspect-ratio:16/10;padding:16px;background:var(--bg2);border-bottom:1px solid var(--l);color:var(--t3);overflow:hidden}
.dossier-portada img{display:block;max-width:100%;max-height:100%;min-height:0;object-fit:contain;border-radius:3px;box-shadow:0 4px 14px rgba(0,0,0,.2);transition:transform .15s}
a.dossier-portada:hover img{transform:scale(1.03)}
.dossier-pie{display:flex;flex-direction:column;gap:3px;flex:1;padding:14px 16px 16px}
.dossier-pie h3{margin:0;font-size:1rem;font-weight:800;color:var(--t)}
.dossier-pie p{margin:0;font-size:.84rem;color:var(--t3)}
.dossier-botones{display:flex;gap:8px;margin-top:auto;padding-top:12px}
.dossier-botones a.boton{flex:1 1 0;justify-content:center}
.dossier-tarjeta.no-subido .dossier-portada{opacity:.5}
@media (max-width:900px){ .dossiers-grid{grid-template-columns:minmax(0,1fr)} }
/* Móvil: portada a la izquierda y datos a la derecha, para que las tres
   tarjetas no empujen los gráficos tres pantallas más abajo. */
@media (max-width:560px){
  .dossier-tarjeta{flex-direction:row}
  .dossier-portada{width:38%;flex:none;aspect-ratio:auto;padding:10px;border-bottom:0;border-right:1px solid var(--l)}
  .dossier-pie{padding:12px}
  .dossier-botones{flex-direction:column}
  .dossier-botones a.boton{flex:none;height:38px}
}
/* Jugadores */
.fila-jug{cursor:pointer}
#vista-jugadores td{vertical-align:top}
#vista-jugadores .cifra{text-align:right;font-variant-numeric:tabular-nums}
@media (min-width:769px){ #vista-jugadores td.equipos-jug{white-space:normal;min-width:160px} }
dialog#jug-dlg{border:0;border-radius:16px;padding:0;width:min(94vw,820px);max-height:92vh;color:var(--t);box-shadow:0 24px 64px rgba(0,0,0,.28)}
dialog#jug-dlg::backdrop{background:rgba(20,22,26,.45)}
#jug-dlg .caja{padding:24px}
#jug-dlg h2{margin:2px 0 10px;font-size:1.15rem}
.jug-cabecera{display:flex;gap:18px;align-items:flex-start;margin-bottom:16px}
#jug-foto{flex:0 0 auto;width:84px;height:84px;border-radius:12px;object-fit:cover;background:var(--bg2)}
#jug-datos{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:4px 14px;margin:0;font-size:.88rem}
#jug-datos dt{font-weight:800;color:var(--t3)}
#jug-datos dd{margin:0;overflow-wrap:anywhere}
.jug-tabla{overflow-x:auto;margin-bottom:16px;border:1px solid var(--l);border-radius:10px}
#jug-temporadas{width:100%;border-collapse:collapse;font-size:.86rem}
#jug-temporadas th,#jug-temporadas td{padding:8px 10px;border-bottom:1px solid var(--l);text-align:left;vertical-align:top}
#jug-temporadas tbody tr:last-child td{border-bottom:0}
#jug-temporadas th{font-size:.74rem;text-transform:uppercase;letter-spacing:.04em;color:var(--t3);background:var(--bg2)}
#jug-temporadas .cifra{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
#jug-temporadas details{margin-top:4px;font-size:.8rem;color:var(--t3)}
#jug-temporadas summary{cursor:pointer}
#jug-temporadas ul{margin:4px 0 0;padding-left:18px}
#jug-dlg .acciones{justify-content:flex-end}
/* En el móvil cada temporada de la ficha es un bloque: temporada y equipo
   arriba y los números en tres columnas, con su nombre encima. */
@media (max-width:768px){
  #jug-temporadas tbody tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px 12px;margin:0;padding:12px;border:0;border-bottom:1px solid var(--l);border-radius:0}
  #jug-temporadas tbody tr:last-child{border-bottom:0}
  #jug-temporadas tbody td{display:block;order:0;padding:0;border:0;text-align:left}
  #jug-temporadas tbody td:nth-child(-n+2){grid-column:1/-1}
  #jug-temporadas tbody td.cifra{text-align:left}
  #jug-temporadas tbody td::before{content:attr(data-k);display:block;font-size:.62rem;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--t3)}
  #jug-temporadas tbody td:nth-child(-n+2)::before{content:none}
}
@media (max-width:560px){ .jug-cabecera{flex-direction:column} #jug-datos{grid-template-columns:minmax(0,1fr)} #jug-datos dd{margin-bottom:4px} }
/* Equipos: misma tabla que Jugadores y una ficha con plantilla y partidos. */
.fila-eq{cursor:pointer}
#vista-equipos td{vertical-align:top}
#vista-equipos .cifra{text-align:right;font-variant-numeric:tabular-nums}
@media (min-width:769px){ #vista-equipos td.nom,#vista-equipos td.comp{white-space:normal;min-width:170px} }
.eq-tabla tr.eq-grupo td{background:var(--bg2);font-size:.78rem;font-weight:800;color:var(--t2);padding-top:7px;padding-bottom:7px}
.eq-balance{float:right;font-weight:700;color:var(--t3);margin-left:12px}
.eq-sin-escudo{flex:0 0 auto;width:22px}
dialog#eq-dlg{border:0;border-radius:16px;padding:0;width:min(94vw,820px);max-height:92vh;color:var(--t);box-shadow:0 24px 64px rgba(0,0,0,.28)}
dialog#eq-dlg::backdrop{background:rgba(20,22,26,.45)}
#eq-dlg .caja{padding:24px;max-height:92vh;overflow-y:auto;box-sizing:border-box}
#eq-dlg h2{margin:2px 0 10px;font-size:1.15rem}
#eq-datos{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:4px 14px;margin:0 0 14px;font-size:.88rem}
#eq-datos dt{font-weight:800;color:var(--t3)}
#eq-datos dd{margin:0;overflow-wrap:anywhere}
.eq-otras{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 14px}
.eq-etiqueta{font-size:.74rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--t3);margin-right:4px}
.chip-temp{font:inherit;font-size:.8rem;font-weight:700;padding:4px 10px;border-radius:999px;border:1px solid var(--l2);background:#fff;color:var(--t2);cursor:pointer}
.chip-temp:hover{border-color:var(--t3)}
.chip-temp[aria-pressed="true"]{background:var(--t);border-color:var(--t);color:#fff}
.eq-sub{margin:4px 0 8px;font-size:.78rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--t3)}
.eq-tabla{width:100%;border-collapse:collapse;font-size:.86rem}
.eq-tabla th,.eq-tabla td{padding:8px 10px;border-bottom:1px solid var(--l);text-align:left;vertical-align:top}
.eq-tabla tbody tr:last-child td{border-bottom:0}
.eq-tabla th{font-size:.74rem;text-transform:uppercase;letter-spacing:.04em;color:var(--t3);background:var(--bg2)}
.eq-tabla .cifra{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.eq-tabla tr.fila-jug:hover td{background:var(--bg2)}
.eq-inv{font-size:.72rem;font-weight:700;color:var(--t3);border:1px solid var(--l2);border-radius:999px;padding:1px 7px;margin-left:4px;white-space:nowrap}
.eq-rival{display:flex;align-items:flex-start;gap:8px}
.eq-rival img{flex:0 0 auto;width:22px;height:22px;object-fit:contain;margin-top:1px}
.eq-r{display:inline-block;min-width:1.5em;margin-left:6px;padding:1px 0;border-radius:6px;text-align:center;font-size:.72rem;font-weight:800;color:#fff}
.eq-r-G{background:var(--ok)}
.eq-r-E{background:var(--t3)}
.eq-r-P{background:var(--err)}
#eq-dlg .acciones{justify-content:flex-end}
@media (max-width:768px){
  .eq-tabla thead{display:none}
  .eq-tabla tbody tr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;margin:0;padding:10px 12px;border:0;border-bottom:1px solid var(--l);border-radius:0}
  .eq-tabla tbody tr:last-child{border-bottom:0}
  .eq-tabla tbody td{display:block;order:0;padding:0;border:0;text-align:left}
  .eq-tabla tbody td::before{content:none}
  .eq-tabla tbody td.cifra{text-align:right}
  #eq-plantilla tbody tr{grid-template-columns:repeat(3,minmax(0,1fr))}
  #eq-plantilla tbody td:nth-child(1){grid-column:1/-1}
  #eq-plantilla tbody td.cifra{text-align:left}
  #eq-plantilla tbody td:not(:first-child)::before{content:attr(data-k);display:block;font-size:.62rem;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--t3)}
  #eq-partidos tbody td:nth-child(1){grid-column:1/-1}
  .eq-tabla tbody tr.eq-grupo{display:block;padding:7px 12px;background:var(--bg2)}
  .eq-tabla,.eq-tabla tbody{display:block;width:100%}
  .eq-balance{display:block;float:none;margin:2px 0 0}
  /* La lista de equipos: los números en tres columnas bajo el nombre. */
  #vista-equipos tbody tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));column-gap:16px}
  #vista-equipos tbody td{grid-column:1/-1}
  #vista-equipos tbody td.cifra{grid-column:auto}
  #vista-equipos tbody td.cifra.ancha{grid-column:1/-1}
  #vista-equipos tbody td.cifra{white-space:nowrap}
  #vista-equipos tbody td.ancha .sector{display:inline;margin-left:8px}
  #vista-equipos tbody td.comp{display:block;text-align:left}
  #vista-equipos tbody td.comp::before{display:block;margin-bottom:2px}
}
@media (max-width:560px){ #eq-datos{grid-template-columns:minmax(0,1fr)} #eq-datos dd{margin-bottom:4px} }
#posible .acciones .izq{margin-right:auto}
@media (max-width:640px){ .rejilla{grid-template-columns:minmax(0,1fr)} }
/* Resultados */
/* Selector de semana, en la misma fila que el resto de controles: flechas a
   los lados y, en medio, la semana; pulsarla vuelve a la semana en curso. */
.semana-sel{display:inline-flex;border:1.5px solid var(--l2);border-radius:9px;overflow:hidden}
.semana-sel button{border:0;border-radius:0;padding:8px 12px;font-size:.85rem}
.semana-sel button+button{border-left:1.5px solid var(--l2)}
#res-ant,#res-sig{font-size:1.05rem;line-height:1;padding:7px 12px}
#res-hoy{min-width:112px;font-weight:700}
#resultados-msg:empty{display:none}
.semana-sel button:hover{background:#eceef2}
/* Imagen para redes, debajo del selector de semana: una barra con los
   controles y, debajo, un «escenario» oscuro con la imagen centrada. */
.resultados-grid{display:block}
.grafica{margin-top:6px}
.grafica-cabecera{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.grafica-cabecera h3{margin:0 auto 0 0;font-size:1.05rem}
.grafica-escenario{display:flex;justify-content:center;align-items:center;background:#1b1d22;border-radius:14px;padding:30px}
#graf-lienzo{display:block;height:min(1000px,86vh);width:auto;max-width:100%;border-radius:8px;box-shadow:0 14px 36px rgba(0,0,0,.5);background:#111}
.boton-archivo{display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border-radius:9px;border:1.5px solid var(--l2);background:var(--bg);padding:9px 15px;font-weight:600}
.boton-archivo:hover{background:#eceef2}
.boton-archivo input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
/* MVP: lista de jugadores a la izquierda y la vista previa a la derecha. */
/* El hueco que empuja Descargar a la derecha, igual en las tres páginas de
   Redes sociales. */
.grafica-cabecera .sp{flex:1}
.mvp-jornada{display:inline-flex;align-items:center;gap:8px;font-weight:600}
.mvp-jornada input,.mvp-campos input,.mvp-nuevo input:not([type=file]){padding:8px 10px;border:1.5px solid var(--l2);border-radius:9px;font:inherit;background:#fff}
.mvp-jornada input{width:58px;text-align:center}
.mvp-grid{display:grid;grid-template-columns:minmax(260px,340px) 1fr;gap:24px;align-items:start}
.mvp-controles h3{margin:0 0 10px;font-size:1rem}
.mvp-jugadores{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
.mvp-chip{position:relative;padding:8px 12px;border-radius:999px;font-weight:600}
.mvp-chip small{color:var(--t2);font-weight:500}
.mvp-chip.on,.mvp-chip.on:hover{background:var(--marino);color:#fff;border-color:var(--marino)}
.mvp-chip.on small{color:#ffe500}
.mvp-num{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;margin-right:6px;border-radius:50%;background:#ffe500;color:#111;font-size:.78rem}
.mvp-campos,.mvp-nuevo{margin-top:18px;display:grid;gap:8px}
.mvp-campos label,.mvp-nuevo label:not(.boton-archivo){display:grid;gap:4px;font-size:.85rem;font-weight:600;color:var(--t2)}
.mvp-nuevo summary{cursor:pointer;font-weight:600}
.mvp-nuevo[open]{padding:12px;border:1px solid var(--l);border-radius:10px}
#mvp-lienzo{display:block;height:min(1000px,86vh);width:auto;max-width:100%;border-radius:8px;box-shadow:0 14px 36px rgba(0,0,0,.5);background:#111;cursor:grab;touch-action:pan-y}
#mvp-lienzo.arrastrando{cursor:grabbing}
/* Cartel del partido: los datos a la izquierda y la animación a la derecha. */
.ct-campos{margin-top:0}
.ct-campos select{padding:8px 10px;border:1.5px solid var(--l2);border-radius:9px;font:inherit;background:#fff}
.ct-campos input,.ct-campos select{width:100%;min-width:0}
.ct-bloque{display:grid;gap:8px}
.ct-par{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
/* Mientras se genera el vídeo no se tocan los datos: cambiarían a mitad. */
.ct-ocupado .mvp-controles,.ct-ocupado .segmento,.ct-ocupado .ct-jornada{pointer-events:none;opacity:.55}
.ct-jornada{padding:8px 10px;border:1.5px solid var(--l2);border-radius:9px;font:inherit;background:#fff;min-width:0;max-width:100%}
@media (max-width:768px){ .ct-jornada{width:100%} }
.ct-campos .segmento{display:flex}
.ct-campos .segmento button{flex:1 1 0}
#ct-lienzo{display:block;height:min(900px,76vh);width:auto;max-width:100%;border-radius:8px;box-shadow:0 14px 36px rgba(0,0,0,.5);background:#02071e}
.ct-barra{display:flex;align-items:center;gap:12px;margin-top:12px}
.ct-barra button{min-width:112px}
.ct-barra input{flex:1;min-width:0;accent-color:var(--t)}
@media (max-width:900px){
  .mvp-grid{grid-template-columns:1fr}
  #mvp-lienzo,#ct-lienzo{height:auto;width:100%}
}
@media (max-width:768px){
  .grafica-cabecera h3{flex-basis:100%}
  .grafica-cabecera .boton-archivo,.grafica-cabecera #graf-quitar{flex:1 1 0}
  .grafica-cabecera .pri{flex:1 1 100%}
  .grafica-cabecera .sp{display:none}
  .semana-sel{width:100%}
  #res-hoy{flex:1 1 auto}
  .grafica-escenario{padding:14px}
  #graf-lienzo{height:auto;width:100%}
}
@media (max-width:768px){
}
/* Campañas */
.barra-campanas{display:flex;justify-content:flex-end;align-items:center;gap:16px;margin-bottom:16px}
.fila-campana{cursor:pointer}
.fila-campana:hover td{background:var(--bg2)}
.chip.prog{background:#fff8d6;border-color:#eadb85;color:#6b5a00}
.chip.borr{background:var(--bg2);color:var(--t2)}
.editor{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:26px;align-items:start}
.editor-previa{position:sticky;top:18px;background:var(--bg2);border:1px solid var(--l);border-radius:12px;padding:14px}
.previa-asunto{margin:0 0 10px;font-weight:700;font-size:.92rem}
.previa{border-radius:10px;overflow:hidden}
.campo{display:block;margin:0 0 18px;border:0;padding:0;min-width:0}
.campo>span,.campo legend{display:block;font-size:.72rem;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--t3);margin-bottom:6px;padding:0}
.campo input[type=text],.campo textarea,.programar input{width:100%;padding:10px 12px;border:1.5px solid var(--l2);border-radius:9px;font:inherit;background:var(--bg)}
.campo input:focus,.campo textarea:focus,.programar input:focus{outline:none;border-color:var(--marino);box-shadow:0 0 0 3px var(--anillo)}
.campo textarea{resize:vertical;min-height:220px;line-height:1.5}
.campo input:disabled,.campo textarea:disabled{background:var(--bg2);color:var(--t2)}
.segmentos{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 14px;align-items:center}
.segmentos label{font-weight:600}
.segmentos select{width:100%;padding:9px 10px;border:1.5px solid var(--l2);border-radius:9px;font:inherit;background:var(--bg)}
.segmentos select:focus{outline:none;border-color:var(--marino);box-shadow:0 0 0 3px var(--anillo)}
.segmentos select:disabled{background:var(--bg2);color:var(--t2)}
@container (max-width:520px){ .segmentos{grid-template-columns:minmax(0,1fr);gap:4px} .segmentos select{margin-bottom:8px} }
.total{margin:6px 0 0;font-size:.85rem;color:var(--t2)}
.herramientas{display:flex;gap:6px;margin-bottom:6px}
.herramientas button{padding:5px 11px;font-size:.85rem}
.fila2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);gap:8px}
.acciones{display:flex;flex-wrap:wrap;gap:8px}
/* En el editor de campañas, los botones se quedan pegados al pie de la
   pantalla: el texto es largo y antes había que bajar para guardar. */
#vista-editor .acciones{position:sticky;bottom:0;z-index:2;background:var(--bg);padding:12px 0;margin-bottom:-12px;border-top:1px solid var(--l)}
#vista-editor .acciones button{padding:9px 12px;font-size:.88rem}
.programar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}
.programar input{width:auto}
.nota{font-size:.8rem;color:var(--t3)}
.aviso{background:#fff8d6;border:1px solid #eadb85;border-radius:10px;padding:10px 14px;font-size:.9rem;margin:0 0 18px}
.imagen-caja{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.imagen-caja img{height:56px;border-radius:8px;border:1px solid var(--l)}
.imagen-caja select{flex:1 1 220px;min-width:0;padding:9px 10px;border:1.5px solid var(--l2);border-radius:9px;font:inherit;background:var(--bg)}
.adjunto-nota{margin:6px 0 0}.adjunto-nota:empty{display:none}
.previa-adjunto{margin:-4px 0 10px;font-size:.85rem;font-weight:600;color:var(--t2)}
/* Formulario y vista previa, uno al lado del otro sólo si caben los dos. */
@container (max-width:900px){ .editor{grid-template-columns:minmax(0,1fr)} .editor-previa{position:static} }
dialog#descarga{border:0;border-radius:16px;padding:0;width:min(92vw,420px);color:var(--t);box-shadow:0 24px 64px rgba(0,0,0,.28)}
dialog#descarga::backdrop{background:rgba(20,22,26,.45)}
#descarga .caja{padding:24px}
#descarga h2{margin:0 0 4px;font-size:1.15rem}
.descarga-que{margin:0 0 18px;color:var(--t3);font-size:.88rem}
.formatos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:12px}
.formatos button{padding:14px 8px;border-radius:12px;font-size:1rem;font-weight:700}
.formatos button:hover{border-color:var(--marino);background:var(--marino-s)}
#descarga .cancelar{width:100%;border:0;background:none;color:var(--t3)}
#descarga .cancelar:hover{color:var(--t)}
@container (min-width:576px){ .kpis.cuatro{grid-template-columns:repeat(4,minmax(0,1fr))} }
@media (max-width: 768px){
  /* En el móvil la barra es un cajón que sale por la izquierda con el botón
     ☰ de la cabecera, sobre un velo oscuro. Cerrado queda fuera de la
     pantalla y con visibility:hidden, para que el tabulador no entre en él. */
  .cuerpo{display:block;min-height:0}
  .lateral{position:fixed;z-index:50;left:0;top:0;bottom:0;height:auto;width:min(300px,86vw);transform:translateX(-100%);visibility:hidden;transition:transform .22s ease,visibility 0s linear .22s;box-shadow:none}
  .menu-abierto .lateral{transform:none;visibility:visible;transition:transform .22s ease;box-shadow:0 0 40px rgba(0,0,0,.25)}
  .velo{display:block;position:fixed;inset:0;z-index:40;background:rgba(20,22,26,.45);opacity:0;pointer-events:none;transition:opacity .22s}
  .menu-abierto .velo{opacity:1;pointer-events:auto}
  .marca{height:64px;padding:0 16px}
  .marca .escudo{width:44px;height:44px}
  /* Dedo, no ratón: objetivos más altos. */
  .lateral .seccion{padding:10px}
  .lateral .sub{padding:10px 12px;font-size:.95rem}
  .lateral .sub[aria-current="page"]::before{top:10px;bottom:10px}
  header #menu{display:grid;place-items:center;flex:0 0 auto;width:40px;height:40px;padding:0;margin-left:-6px;border:0;background:none;color:var(--t)}
  header #menu:hover{background:#eceef2}
  header h1{flex:1 1 0;min-width:0}
  body.sin-scroll{overflow:hidden}
  @media (prefers-reduced-motion:reduce){ .lateral,.velo{transition:none} }
  .segmento{width:100%}
  .segmento button{flex:1 1 0;padding:9px 4px;font-size:.8rem}
}
</style>
</head>
<body>
<div id="panel" hidden>
  <div class="cuerpo">
  <aside class="lateral" id="lateral">
    <a class="marca" id="tab-inicio" href="./" title="Inicio">
      <img class="escudo" src="${ESCUDO}" alt="Balonmano Vetusta" width="54" height="54">
      <span>Área privada</span>
    </a>
    <nav aria-label="Secciones">
      <!-- Sólo tras Access: la mayoría de los jugadores son menores. -->
      <div class="grupo">
      <button class="seccion" id="tab-jugadores" data-ir="jugadores" aria-controls="vista-jugadores">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.4 6.6 16 3a4 4 0 0 1-8 0L3.6 6.6a1 1 0 0 0-.2 1.3l1.6 2.6a1 1 0 0 0 1.3.4L8 10v10a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V10l1.7.9a1 1 0 0 0 1.3-.4l1.6-2.6a1 1 0 0 0-.2-1.3z"/></svg>
        Jugadores
      </button>
      </div>
      <div class="grupo">
      <button class="seccion" id="tab-equipos" data-ir="equipos" aria-controls="vista-equipos">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        Equipos
      </button>
      </div>
      <div class="grupo">
      <button class="seccion" id="tab-abonados" data-ir="actual" aria-controls="vista-actual">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        Abonados
      </button>
      </div>
      <div class="grupo" id="sec-campanas">
      <button class="seccion" data-ir="campanas">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 11 18-5v12L3 13v-2z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>
        Campañas
      </button>
      <div class="subs">
        <button class="sub" id="tab-editor" data-vista="editor" aria-controls="vista-editor">Nueva campaña</button>
        <button class="sub" id="tab-campanas" data-vista="campanas" aria-controls="vista-campanas">Historial</button>
      </div>
      </div>
      <div class="grupo">
      <button class="seccion" data-ir="patro2627">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="6"/><path d="M15.5 13.5 17 22l-5-3-5 3 1.5-8.5"/></svg>
        Patrocinadores
      </button>
      <div class="subs">
        <button class="sub" id="tab-patrocinadores" data-vista="patro2627" aria-controls="vista-patro2627">Patrocinadores</button>
        <button class="sub" id="tab-posibles" data-vista="posibles" aria-controls="vista-posibles">Candidatos</button>
      </div>
      </div>
      <!-- Sólo tras Access, como Campañas. Oculta de momento: para que vuelva
           a salir en la barra basta con quitar «hidden». La página sigue
           existiendo y se abre con la dirección #torneo-clubes. -->
      <div class="grupo" hidden>
      <button class="seccion" id="tab-clubes" data-ir="clubes" aria-controls="vista-clubes">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>
        Torneo
      </button>
      </div>
      <div class="grupo" id="sec-resultados">
      <button class="seccion" data-ir="resultados">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>
        Redes sociales
      </button>
      <div class="subs">
        <button class="sub" id="tab-resultados" data-vista="resultados" aria-controls="vista-resultados">Partidos</button>
        <button class="sub" id="tab-cartel" data-vista="cartel" aria-controls="vista-cartel">Primer equipo</button>
        <button class="sub" id="tab-mvp" data-vista="mvp" aria-controls="vista-mvp">MVP</button>
      </div>
      </div>
    </nav>
    <div class="cuenta">
      <span class="avatar" id="avatar" aria-hidden="true">·</span>
      <span class="quien" id="quien">Sesión iniciada</span>
      <button id="recargar" class="icono" title="Recargar los datos" aria-label="Recargar los datos">
        <svg class="i-recargar" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>
        <svg class="i-ok" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>
        <svg class="i-error" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
      <button id="salir" class="icono" title="Salir" aria-label="Salir">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></svg>
      </button>
    </div>
  </aside>
  <div class="velo" id="velo"></div>
  <div class="columna">
  <header>
    <button id="menu" aria-label="Abrir el menú" aria-controls="lateral" aria-expanded="false">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
    </button>
    <h1 id="titulo">Inicio</h1>
  </header>
  <main>
  <!-- Inicio: los dossiers del club y la evolución por temporada de
       jugadores, equipos y abonados. -->
  <section id="vista-inicio" aria-label="Inicio">
    <!-- Dossiers: los PDF que se mandan a empresas, instituciones y colegios,
         con la portada como vista previa. Los sirve el propio panel
         (/admin/dossier/<id>), no la web pública. -->
    <section class="ini-dossiers" id="ini-dossiers" aria-labelledby="ini-dossiers-t" hidden>
      <h2 id="ini-dossiers-t">Dossiers</h2>
      <div class="dossiers-grid" id="dossiers-grid"></div>
    </section>
    <div class="inicio-grid">
      <section class="ini-tarjeta" id="ini-jugadores" aria-labelledby="ini-jugadores-t">
        <h2 id="ini-jugadores-t">Jugadores federados</h2>
        <div class="ini-cifra"><b class="cifra-grande">—</b><span class="delta"></span></div>
        <svg class="ini-graf" role="img" aria-label="Jugadores federados por temporada"></svg>
      </section>
      <section class="ini-tarjeta" id="ini-equipos" aria-labelledby="ini-equipos-t">
        <h2 id="ini-equipos-t">Equipos federados</h2>
        <div class="ini-cifra"><b class="cifra-grande">—</b><span class="delta"></span></div>
        <svg class="ini-graf" role="img" aria-label="Equipos federados por temporada"></svg>
      </section>
      <section class="ini-tarjeta" id="ini-abonados" aria-labelledby="ini-abonados-t">
        <h2 id="ini-abonados-t">Abonados</h2>
        <div class="ini-cifra"><b class="cifra-grande">—</b><span class="delta"></span></div>
        <svg class="ini-graf" role="img" aria-label="Abonados por temporada"></svg>
      </section>
      <section class="ini-tarjeta" id="ini-ingresos" aria-labelledby="ini-ingresos-t">
        <h2 id="ini-ingresos-t">Ingresos por abonados</h2>
        <div class="ini-cifra"><b class="cifra-grande">—</b><span class="delta"></span></div>
        <svg class="ini-graf" role="img" aria-label="Ingresos por abonados por temporada"></svg>
      </section>
    </div>
    <div class="ini-tip" id="ini-tip" role="presentation" hidden></div>
  </section>

  <section id="vista-actual" aria-label="Abonados 2026/2027" hidden>
    <div class="resumen">
      <div class="arboles">
        <div class="arbol tres">
          <div class="kpi raiz"><b id="raiz-abonados">0</b><span>Abonados</span></div>
          <div class="tronco"></div>
          <div class="ramas"><i></i><i></i><i></i></div>
          <div class="mods" id="tipos"></div>
        </div>
        <div class="arbol">
          <div class="kpi raiz"><b id="raiz-compras">0</b><span>Compras</span></div>
          <div class="tronco"></div>
          <div class="ramas"><i></i><i></i><i></i><i></i><i></i></div>
          <div class="mods" id="mods"></div>
        </div>
        <div class="arbol dos">
          <div class="kpi raiz"><b id="raiz-ingresos">0</b><span>Ingresos</span></div>
          <div class="tronco"></div>
          <div class="ramas"><i></i><i></i></div>
          <div class="mods" id="ingresos"></div>
        </div>
      </div>
      <div class="fila-mods">
        <div class="filtros izq">
          <select class="sel-temporada" aria-label="Temporada">
            <option value="actual" selected>Temporada 2026/2027</option>
            <option value="anterior">Temporada 2025/2026</option>
          </select>
        </div>
        <div class="segmento" role="group" aria-label="Filtrar por pago">
          <button data-filtro-pago="todos" class="on">Todos</button><button data-filtro-pago="si">Han pagado</button><button data-filtro-pago="no">No han pagado</button>
        </div>
        <div class="filtros con-descarga">
          <input type="search" id="buscar" placeholder="Buscar nombre, DNI, correo…">
          <button class="descargar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>Descargar</button>
        </div>
      </div>
    </div>
    <div class="tabla-wrap"><table>
      <thead><tr>
        <th>Nº socio</th><th>Pagado</th><th>Nombre</th><th>Vínculo</th><th>Alta</th>
        <th>Modalidad</th><th class="solo-movil">Pago</th><th>Importe</th><th class="solo-movil">DNI/NIE</th><th class="solo-movil">Nacimiento</th>
        <th>Contacto</th><th class="solo-movil">Correo</th><th>Localidad</th><th>Imagen</th><th>Comunic.</th><th title="Madre, padre o tutor/a legal. El formulario sólo lo pide cuando quien titula el abono es menor de edad.">Tutor/a legal</th>
      </tr></thead>
      <tbody id="cuerpo"></tbody>
    </table></div>
    <p class="msg" id="panel-msg"></p>
  </section>
  <!-- Abonados de la temporada pasada, importados de Cluber. Sólo lectura: la
       columna que importa es si han renovado este año. -->
  <section id="vista-anterior" aria-label="Abonados 2025/2026" hidden>
    <div class="resumen">
      <div class="arboles">
        <div class="arbol tres">
          <div class="kpi raiz"><b id="raiz-abonados-ant">0</b><span>Abonados</span></div>
          <div class="tronco"></div>
          <div class="ramas"><i></i><i></i><i></i></div>
          <div class="mods" id="tipos-ant"></div>
        </div>
        <div class="arbol">
          <div class="kpi raiz"><b id="raiz-compras-ant">0</b><span>Compras</span></div>
          <div class="tronco"></div>
          <div class="ramas"><i></i><i></i><i></i><i></i><i></i></div>
          <div class="mods" id="mods-ant"></div>
        </div>
        <div class="arbol dos">
          <div class="kpi raiz"><b id="raiz-ingresos-ant">0</b><span>Ingresos</span></div>
          <div class="tronco"></div>
          <div class="ramas"><i></i><i></i></div>
          <div class="mods" id="ingresos-ant"></div>
        </div>
      </div>
      <div class="fila-mods">
        <div class="filtros izq">
          <select class="sel-temporada" aria-label="Temporada">
            <option value="actual">Temporada 2026/2027</option>
            <option value="anterior" selected>Temporada 2025/2026</option>
          </select>
        </div>
        <div class="segmento" role="group" aria-label="Filtrar por renovación">
          <button data-filtro="todos" class="on">Todos</button><button data-filtro="si">Han renovado</button><button data-filtro="no">No han renovado</button>
        </div>
        <div class="filtros con-descarga">
          <input type="search" id="buscar-anterior" placeholder="Buscar nombre, DNI, correo…">
          <button class="descargar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>Descargar</button>
        </div>
      </div>
    </div>
    <div class="tabla-wrap"><table>
      <thead><tr>
        <th title="Número de socio que tenía en Cluber">Nº socio</th><th>Pagado</th><th>Nombre</th><th>Vínculo</th><th>Alta</th>
        <th>Modalidad</th><th class="solo-movil">Pago</th><th>Importe</th><th class="solo-movil">DNI/NIE</th><th class="solo-movil">Nacimiento</th>
        <th>Contacto</th><th class="solo-movil">Correo</th><th>Localidad</th><th>Imagen</th><th>Comunic.</th><th>Tutor/a legal</th>
      </tr></thead>
      <tbody id="cuerpo-anterior"></tbody>
    </table></div>
    <p class="msg" id="anterior-msg"></p>
  </section>

  <!-- Patrocinadores e instituciones de cada temporada. -->
  <section id="vista-patro2627" aria-label="Patrocinadores 2026/2027" hidden>
    <div class="resumen">
      <div class="fila-mods">
        <div class="filtros izq">
          <select class="sel-temporada" aria-label="Temporada">
            <option value="patro2627" selected>Temporada 2026/2027</option>
            <option value="patro2526">Temporada 2025/2026</option>
          </select>
        </div>
        <!-- Dossier de patrocinio (también en el Inicio, con los otros dos):
             lo sirve el propio panel, no la web pública. Sólo se enseña si
             hay uno subido. -->
        <div class="filtros dossier" id="dossier-caja" hidden>
          <span class="dossier-info" id="dossier-info"></span>
          <a class="boton" href="/admin/dossier/patrocinio" target="_blank" rel="noopener"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>Ver dossier</a>
          <a class="boton pri" href="/admin/dossier/patrocinio?descargar=1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>Descargar</a>
        </div>
      </div>
    </div>
    <div class="tabla-wrap"><table>
      <thead><tr><th>Logo</th><th>Nombre</th><th>Correo</th><th>Teléfono</th><th>Web</th></tr></thead>
      <tbody id="cuerpo-patro2627"></tbody>
    </table></div>
  </section>
  <section id="vista-patro2526" aria-label="Patrocinadores 2025/2026" hidden>
    <div class="resumen">
      <div class="fila-mods">
        <div class="filtros izq">
          <select class="sel-temporada" aria-label="Temporada">
            <option value="patro2627">Temporada 2026/2027</option>
            <option value="patro2526" selected>Temporada 2025/2026</option>
          </select>
        </div>
      </div>
    </div>
    <div class="tabla-wrap"><table>
      <thead><tr><th>Logo</th><th>Nombre</th><th>Correo</th><th>Teléfono</th><th>Web</th></tr></thead>
      <tbody id="cuerpo-patro2526"></tbody>
    </table></div>
    <p class="msg" id="patro-msg"></p>
  </section>
  <!-- Empresas a las que dirigirse. Sólo tras Access. -->
  <section id="vista-posibles" aria-label="Candidatos" hidden>
    <div class="resumen">
      <div class="fila-mods">
        <div class="filtros izq">
          <input type="search" id="buscar-posibles" placeholder="Buscar empresa, sector, zona…">
        </div>
        <span class="cuenta-tabla" id="posibles-cuenta"></span>
        <button class="pri" id="nuevo-posible">Añadir</button>
      </div>
    </div>
    <div class="tabla-wrap"><table>
      <thead><tr><th>Empresa</th><th>Zona</th><th>Contacto</th><th>Fuente</th></tr></thead>
      <tbody id="cuerpo-posibles"></tbody>
    </table></div>
    <p class="msg" id="posibles-msg"></p>
  </section>

  <!-- Clubes a los que invitar al Torneo. Sólo tras Access: muchos correos y
       teléfonos son de personas y no están en el repositorio. -->
  <section id="vista-clubes" aria-label="Clubes para el Torneo" hidden>
    <div class="resumen">
      <div class="fila-mods">
        <div class="filtros izq">
          <input type="search" id="buscar-clubes" placeholder="Buscar club, provincia, correo…">
          <select id="clubes-fed" aria-label="Federación"><option value="">Todas las federaciones</option></select>
          <select id="clubes-estado" aria-label="Estado">
            <option value="todos">Todos los estados</option>
            <option value="">Sin contactar</option>
            <option value="contactado">Contactado</option>
            <option value="interesado">Interesado</option>
            <option value="inscrito">Inscrito</option>
            <option value="descartado">Descartado</option>
          </select>
          <select id="clubes-correo" aria-label="Correo">
            <option value="todos">Con y sin correo</option>
            <option value="si">Con correo</option>
            <option value="no">Sin correo</option>
          </select>
        </div>
        <span class="cuenta-tabla" id="clubes-cuenta"></span>
      </div>
    </div>
    <div class="tabla-wrap"><table>
      <thead><tr><th>Club</th><th>Federación</th><th>Contacto</th><th>Equipos</th><th>Estado</th></tr></thead>
      <tbody id="cuerpo-clubes"></tbody>
    </table></div>
    <p class="aviso-clubes">Escribe a cada club por separado, desde el correo del club. Muchos correos y teléfonos son de personas: no los uses para envíos masivos ni en Campañas.</p>
    <p class="msg" id="clubes-msg"></p>
  </section>

  <!-- Jugadores de los equipos del club, de la API de la RFEBM. Sólo tras
       Access: la mayoría son menores y los datos no están en el repositorio. -->
  <section id="vista-jugadores" aria-label="Jugadores" hidden>
    <div class="resumen">
      <div class="fila-mods">
        <div class="filtros izq">
          <input type="search" id="buscar-jugadores" placeholder="Buscar jugador, equipo…">
          <select id="jug-temporada" aria-label="Temporada"></select>
          <select id="jug-equipo" aria-label="Equipo"><option value="">Todos los equipos</option></select>
        </div>
        <span class="cuenta-tabla" id="jugadores-cuenta"></span>
      </div>
    </div>
    <div class="tabla-wrap"><table>
      <thead id="cabeza-jugadores"></thead>
      <tbody id="cuerpo-jugadores"></tbody>
    </table></div>
    <p class="aviso-clubes">Datos de la federación (RFEBM). La mayoría son menores: no los compartas fuera del club.</p>
    <p class="msg" id="jugadores-msg"></p>
  </section>

  <!-- Equipos del club por temporada: plantilla (de los jugadores) y
       competición, clasificación y partidos (tabla equipos). Sólo tras Access. -->
  <section id="vista-equipos" aria-label="Equipos" hidden>
    <div class="resumen">
      <div class="fila-mods">
        <div class="filtros izq">
          <input type="search" id="buscar-equipos" placeholder="Buscar equipo, competición, jugador…">
          <select id="eq-temporada" aria-label="Temporada"></select>
          <select id="eq-categoria" aria-label="Categoría"><option value="">Todas las categorías</option></select>
        </div>
        <span class="cuenta-tabla" id="equipos-cuenta"></span>
      </div>
    </div>
    <div class="tabla-wrap"><table>
      <thead id="cabeza-equipos"></thead>
      <tbody id="cuerpo-equipos"></tbody>
    </table></div>
    <p class="aviso-clubes">Datos de la federación (RFEBM). PJ, G, E, P y puesto son los de la liga de cada equipo; los amistosos y torneos están en su ficha.</p>
    <p class="aviso-clubes" id="equipos-nota" hidden>Falta cargar la tabla de equipos: por ahora sólo salen los equipos y sus plantillas, sin competición ni partidos.</p>
    <p class="msg" id="equipos-msg"></p>
  </section>

  <!-- Partidos de todos los equipos del club en una semana. Sólo tras Access. -->
  <!-- Imagen para redes con los partidos de una semana: el selector elige la
       semana y la imagen se dibuja en el navegador y se descarga en JPG. -->
  <section id="vista-resultados" aria-label="Partidos" hidden>
    <div class="resultados-grid">
      <section class="grafica" aria-label="Imagen para redes sociales">
        <div class="grafica-cabecera">
          <div class="semana-sel" role="group" aria-label="Semana">
            <button id="res-ant" aria-label="Semana anterior">‹</button><button id="res-hoy" title="Volver a esta semana"><span id="res-titulo">Esta semana</span></button><button id="res-sig" aria-label="Semana siguiente">›</button>
          </div>
          <div class="segmento" role="group" aria-label="Qué mostrar">
            <button data-tipo-graf="partidos" class="on">Partidos</button><button data-tipo-graf="resultados">Resultados</button>
          </div>
          <div class="segmento" role="group" aria-label="Formato">
            <button data-formato-graf="post" class="on">Post 4:5</button><button data-formato-graf="historia">Historia 9:16</button>
          </div>
          <div class="segmento" role="group" aria-label="Página">
            <button data-pagina-graf="club" class="on">Senior y cantera</button><button data-pagina-graf="escuelas">Escuelas</button>
          </div>
          <label class="boton-archivo">Elegir fondo<input type="file" id="graf-fondo" accept="image/*"></label>
          <button id="graf-quitar" hidden>Quitar fondo</button>
          <span class="sp"></span>
          <button class="pri" id="graf-descargar">Descargar JPG</button>
        </div>
        <div class="grafica-escenario"><canvas id="graf-lienzo" width="1080" height="1350"></canvas></div>
        <p class="msg" id="resultados-msg"></p>
        <p class="nota" id="graf-nota"></p>
      </section>
    </div>
  </section>

  <!-- Carteles animados del primer equipo: la previa y el resultado, con los
       datos de la federación de la jornada que se elija. -->
  <section id="vista-cartel" aria-label="Primer equipo" hidden>
    <div class="grafica-cabecera mvp-cabecera">
      <div class="segmento" role="group" aria-label="Pieza">
        <button data-ct-tipo="previa" class="on">Previa</button><button data-ct-tipo="resultado">Resultado</button>
      </div>
      <select id="ct-jornada" class="ct-jornada" aria-label="Jornada"><option value="">Cargando…</option></select>
      <span class="sp"></span>
      <button class="pri" id="ct-video">Descargar vídeo</button>
    </div>
    <div class="grafica-escenario"><canvas id="ct-lienzo" width="1080" height="1350"></canvas></div>
    <div class="ct-barra">
      <button id="ct-play">Pausa</button>
      <input type="range" id="ct-tiempo" min="0" max="6" step="0.01" value="0" aria-label="Momento de la animación">
    </div>
    <p class="nota" id="ct-nota"></p>
  </section>

  <!-- MVP del partido del senior: votación (historia) y ganador (post). -->
  <section id="vista-mvp" aria-label="MVP del partido" hidden>
    <div class="grafica-cabecera mvp-cabecera">
      <div class="segmento" role="group" aria-label="Pieza">
        <button data-mvp-pieza="votacion" class="on">Votación · historia</button><button data-mvp-pieza="ganador">Ganador · post</button>
      </div>
      <label class="mvp-jornada" id="mvp-jornada-caja" hidden>Jornada <input id="mvp-jornada" inputmode="numeric" maxlength="2" autocomplete="off"></label>
      <div class="segmento" role="group" aria-label="Color del apellido" id="mvp-acentos" hidden>
        <button data-mvp-acento="amarillo" class="on">Amarillo</button><button data-mvp-acento="blanco">Blanco</button><button data-mvp-acento="naranja">Naranja</button>
      </div>
      <span class="sp"></span>
      <button class="pri" id="mvp-descargar">Descargar JPG</button>
    </div>
    <div class="mvp-grid">
      <div class="mvp-controles">
        <h3>Jugadores</h3>
        <div class="mvp-jugadores" id="mvp-jugadores"></div>
        <button id="mvp-limpiar" hidden>Quitar candidatos</button>
        <div class="mvp-campos" id="mvp-campos" hidden>
          <h3>Textos</h3>
          <label>Nombre <input id="mvp-nombre" autocomplete="off"></label>
          <label>Apellido <input id="mvp-apellido" autocomplete="off"></label>
          <label>Dorsal <input id="mvp-dorsal" inputmode="numeric" maxlength="3" autocomplete="off"></label>
          <label>Posición <input id="mvp-pos" autocomplete="off"></label>
        </div>
        <details class="mvp-nuevo" id="mvp-nuevo">
          <summary>Jugador que no está en la lista</summary>
          <p class="nota">Su recorte en PNG con el fondo transparente. Se usa sólo en este navegador.</p>
          <label>Nombre <input id="mvp-nuevo-nombre" autocomplete="off"></label>
          <label>Apellido <input id="mvp-nuevo-apellido" autocomplete="off"></label>
          <label>Dorsal <input id="mvp-nuevo-dorsal" inputmode="numeric" maxlength="3" autocomplete="off"></label>
          <label>Posición <input id="mvp-nuevo-pos" autocomplete="off"></label>
          <label class="boton-archivo">Elegir recorte<input type="file" id="mvp-recorte" accept="image/png,image/webp"></label>
        </details>
      </div>
      <div>
        <div class="grafica-escenario"><canvas id="mvp-lienzo" class="historia" width="1080" height="1920"></canvas></div>
        <p class="nota" id="mvp-nota"></p>
      </div>
    </div>
  </section>

  <section id="vista-campanas" aria-label="Campañas" hidden>
    <div class="barra-campanas">
      <button class="pri" id="nueva-campana">Nueva campaña</button>
    </div>
    <div class="tabla-wrap"><table>
      <thead><tr>
        <th>Fecha</th><th>Asunto</th><th>Destinatarios</th><th>Estado</th><th>Enviados</th><th>Fallidos</th><th>Bajas</th>
      </tr></thead>
      <tbody id="cuerpo-campanas"></tbody>
    </table></div>
    <p class="msg" id="campanas-msg"></p>
  </section>

  <section id="vista-editor" aria-label="Campaña" hidden>
    <div class="editor">
      <div class="editor-form">
        <p class="aviso" id="editor-aviso" hidden></p>
        <label class="campo"><span>Asunto</span><input type="text" id="c-asunto" maxlength="150"></label>
        <fieldset class="campo">
          <legend>Destinatarios</legend>
          <!-- Un segmento por lista. Los nombres de las temporadas y el número
               de personas de cada opción los pone el script. -->
          <div class="segmentos">
            <label for="c-seg-actuales">Abonados 2026/2027</label>
            <select id="c-seg-actuales">
              <option value="">No incluir</option>
              <option value="actuales">Todos</option>
              <option value="actuales_pagados">Pagados</option>
              <option value="actuales_pendientes">Pendientes de pago</option>
            </select>
            <label for="c-seg-anteriores">Abonados 2025/2026</label>
            <select id="c-seg-anteriores">
              <option value="">No incluir</option>
              <option value="anteriores">Todos</option>
              <option value="anteriores_renovados">Han renovado</option>
              <option value="anteriores_no_renovados">No han renovado</option>
            </select>
            <label for="c-seg-otros">Otros</label>
            <select id="c-seg-otros">
              <option value="">No incluir</option>
              <option value="otros">Incluir</option>
            </select>
            <!-- Empresas que no han pedido recibir correos: nunca va marcada por defecto. -->
            <label for="c-seg-candidatos">Candidatos a patrocinador</label>
            <select id="c-seg-candidatos">
              <option value="">No incluir</option>
              <option value="candidatos">Incluir</option>
            </select>
            <!-- Clubes que no han pedido recibir correos: nunca va marcada por defecto. -->
            <label for="c-seg-clubes">Clubes candidatos al Torneo</label>
            <select id="c-seg-clubes">
              <option value="">No incluir</option>
              <option value="clubes">Todos, menos los descartados</option>
              <option value="clubes_sin">Sin contactar</option>
              <option value="clubes_interesados">Contactados o interesados</option>
              <option value="clubes_inscritos">Inscritos</option>
            </select>
          </div>
          <p class="total" id="c-total"></p>
        </fieldset>
        <div class="campo">
          <span>Imagen</span>
          <div class="imagen-caja">
            <img id="c-imagen-min" alt="" hidden>
            <button type="button" id="c-imagen-subir">Subir imagen</button>
            <button type="button" id="c-imagen-quitar" hidden>Quitar</button>
            <input type="file" id="c-imagen-archivo" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
            <span class="nota" id="c-imagen-nota"></span>
          </div>
        </div>
        <div class="campo">
          <span>Adjunto (opcional)</span>
          <!-- Las opciones de la web del club las pone el script. -->
          <div class="imagen-caja">
            <select id="c-adjunto"><option value="">Sin adjunto</option></select>
            <button type="button" id="c-adjunto-subir">Subir archivo</button>
            <input type="file" id="c-adjunto-archivo" accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx,.pptx" hidden>
          </div>
          <p class="nota adjunto-nota" id="c-adjunto-nota"></p>
        </div>
        <div class="campo">
          <span>Texto</span>
          <div class="herramientas">
            <button type="button" data-formato-texto="negrita" title="Negrita"><b>B</b></button>
            <button type="button" data-formato-texto="enlace">Enlace</button>
            <button type="button" data-formato-texto="nombre" title="Se cambia por el nombre de cada destinatario">Nombre</button>
          </div>
          <textarea id="c-texto" rows="12"></textarea>
        </div>
        <div class="campo">
          <span>Botón (opcional)</span>
          <div class="fila2">
            <input type="text" id="c-boton-texto" maxlength="40" placeholder="Texto del botón">
            <input type="text" id="c-boton-url" placeholder="https://…">
          </div>
        </div>
        <div class="acciones">
          <button type="button" id="c-guardar">Guardar borrador</button>
          <button type="button" id="c-prueba">Enviarme una prueba</button>
          <button type="button" id="c-programar">Programar…</button>
          <button type="button" class="pri" id="c-enviar">Enviar ahora</button>
          <button type="button" id="c-cancelar" hidden>Cancelar programación</button>
          <button type="button" id="c-duplicar" hidden>Duplicar</button>
          <button type="button" id="c-borrar" hidden>Borrar</button>
        </div>
        <div class="programar" id="c-programar-caja" hidden>
          <input type="datetime-local" id="c-cuando">
          <button type="button" class="pri" id="c-programar-ok">Programar</button>
          <span class="nota">Sale en los 5 minutos siguientes a la hora elegida.</span>
        </div>
        <p class="msg" id="editor-msg"></p>
      </div>
      <div class="editor-previa">
        <p class="previa-asunto" id="c-previa-asunto"></p>
        <p class="previa-adjunto" id="c-previa-adjunto" hidden></p>
        <div class="previa" id="c-previa"></div>
      </div>
    </div>
  </section>
  </main>
  </div>
  </div>
</div>

<!-- Elección de formato. El contenido va en un div interior para que un clic
     en el fondo oscuro (fuera de la caja) se distinga de uno dentro. -->
<dialog id="descarga" aria-labelledby="descarga-titulo">
  <div class="caja">
    <h2 id="descarga-titulo">Descargar listado</h2>
    <p class="descarga-que" id="descarga-que"></p>
    <div class="formatos">
      <button data-formato="csv">CSV</button>
      <button data-formato="excel">Excel</button>
      <button data-formato="pdf">PDF</button>
    </div>
    <button class="cancelar" id="descarga-cancelar">Cancelar</button>
  </div>
</dialog>

<dialog id="posible" aria-labelledby="posible-titulo">
  <div class="caja">
    <h2 id="posible-titulo">Candidato</h2>
    <div class="rejilla">
      <label class="campo"><span>Empresa</span><input type="text" id="pp-empresa" maxlength="160"></label>
      <label class="campo"><span>Sector</span><input type="text" id="pp-sector" maxlength="120"></label>
      <label class="campo"><span>Zona</span><input type="text" id="pp-zona" maxlength="120"></label>
      <label class="campo"><span>Lote</span><input type="text" id="pp-lote" maxlength="60"></label>
      <label class="campo"><span>Correo (si hay varios, separados con «;»)</span><input type="text" id="pp-email" maxlength="600"></label>
      <label class="campo"><span>Teléfono</span><input type="text" id="pp-telefono" maxlength="120"></label>
      <label class="campo"><span>Web</span><input type="text" id="pp-web" maxlength="500" placeholder="https://"></label>
      <label class="campo"><span>Departamento de contacto</span><input type="text" id="pp-contacto" maxlength="200"></label>
      <label class="campo"><span>Fuente</span><input type="text" id="pp-fuente" maxlength="300"></label>
      <label class="campo"><span>Enlace de la fuente</span><input type="text" id="pp-fuente_url" maxlength="500" placeholder="https://"></label>
      <label class="campo ancho"><span>Por qué encaja</span><textarea id="pp-motivo" maxlength="1000"></textarea></label>
      <label class="campo ancho"><span>Notas</span><textarea id="pp-notas" maxlength="4000"></textarea></label>
      <label class="campo ancho"><span>Aviso (si se rellena, la empresa sale en rojo en la lista)</span><input type="text" id="pp-aviso" maxlength="200" placeholder="No contactar, muy similar a patrocinador actual"></label>
    </div>
    <p class="nota" id="posible-quien"></p>
    <p class="msg" id="posible-msg"></p>
    <div class="acciones">
      <button id="posible-cancelar">Cancelar</button>
      <button class="pri" id="posible-guardar">Guardar</button>
    </div>
  </div>
</dialog>

<dialog id="club-dlg" aria-labelledby="club-titulo">
  <div class="caja">
    <h2 id="club-titulo">Club</h2>
    <dl id="club-datos"></dl>
    <div class="rejilla">
      <label class="campo"><span>Estado</span>
        <select id="club-estado">
          <option value="">Sin contactar</option>
          <option value="contactado">Contactado</option>
          <option value="interesado">Interesado</option>
          <option value="inscrito">Inscrito</option>
          <option value="descartado">Descartado</option>
        </select>
      </label>
      <label class="campo ancho"><span>Notas</span><textarea id="club-notas" maxlength="4000"></textarea></label>
    </div>
    <p class="nota" id="club-quien"></p>
    <p class="msg" id="club-msg"></p>
    <div class="acciones">
      <button id="club-cancelar">Cancelar</button>
      <button class="pri" id="club-guardar">Guardar</button>
    </div>
  </div>
</dialog>

<dialog id="eq-dlg" aria-labelledby="eq-titulo">
  <div class="caja">
    <h2 id="eq-titulo">Equipo</h2>
    <dl id="eq-datos"></dl>
    <div class="eq-otras" id="eq-otras" hidden></div>
    <h3 class="eq-sub" id="eq-plantilla-t">Plantilla</h3>
    <div class="jug-tabla"><table id="eq-plantilla" class="eq-tabla"></table></div>
    <h3 class="eq-sub" id="eq-partidos-t">Partidos</h3>
    <div class="jug-tabla"><table id="eq-partidos" class="eq-tabla"></table></div>
    <div class="acciones">
      <button class="pri" id="eq-cerrar">Cerrar</button>
    </div>
  </div>
</dialog>

<dialog id="jug-dlg" aria-labelledby="jug-titulo">
  <div class="caja">
    <div class="jug-cabecera">
      <img id="jug-foto" alt="" width="84" height="84" hidden>
      <div><h2 id="jug-titulo">Jugador</h2><dl id="jug-datos"></dl></div>
    </div>
    <div class="jug-tabla"><table id="jug-temporadas"></table></div>
    <div class="acciones">
      <button class="pri" id="jug-cerrar">Cerrar</button>
    </div>
  </div>
</dialog>

<script>
(function(){
  'use strict';
  var datos = [];
  var anteriores = [];
  var filtroAnterior = 'todos';
  var filtroPago = 'todos';

  // Lo rellena el servidor al servir la página: el correo con el que Access
  // ha identificado a quien entra.
  var CORREO = __CORREO__;

  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

  // La autorización viaja en la cookie de Access, que el navegador manda
  // sola. Un 401 es que esa sesión ya no vale: al recargar, Access vuelve a
  // pedir la identidad.
  function api(ruta, opts){
    return fetch(ruta, opts || {}).then(function(r){
      if (r.status === 401) { location.reload(); throw new Error('401'); }
      return r;
    });
  }

  function abrirPanel(){
    document.getElementById('panel').hidden = false;
    cargar();
  }

  // Pide las dos temporadas y devuelve si ambas han llegado bien, para que
  // el botón Recargar pueda decirlo.
  function cargar(){
    var m = document.getElementById('panel-msg');
    m.className='msg'; m.textContent='Cargando…';
    var actual = api('/admin/datos').then(function(r){ return r.json(); }).then(function(j){
      datos = j.abonados || [];
      m.textContent = '';
      pintar();
      return true;
    }).catch(function(){ m.className='msg bad'; m.textContent='No se han podido cargar los datos.'; return false; });
    return Promise.all([actual, cargarAnteriores(), cargarPatrocinadores(), cargarDossiers(),
      cargarCampanas(), cargarProspectos(), cargarClubes(), cargarJugadores(), cargarEquipos(),
      resultadosCargados && !document.getElementById('vista-resultados').hidden ? cargarResultados() : true])
      // El inicio se dibuja cuando ha llegado todo lo que cuenta.
      .then(function(r){ pintarInicio(); pintarEquipos(); return r.every(Boolean); });
  }

  function cargarAnteriores(){
    var m = document.getElementById('anterior-msg');
    m.className='msg'; m.textContent='Cargando…';
    return api('/admin/anteriores').then(function(r){ return r.json(); }).then(function(j){
      anteriores = j.socios || [];
      m.textContent = '';
      pintarAnteriores();
      return true;
    }).catch(function(){ m.className='msg bad'; m.textContent='No se han podido cargar los abonados de la temporada 2025/2026.'; return false; });
  }

  // ── Patrocinadores ──
  var patrocinadores = [];
  var TEMPORADA_PATRO = { patro2627: '2026/2027', patro2526: '2025/2026' };

  function cargarPatrocinadores(){
    var m = document.getElementById('patro-msg');
    return api('/admin/patrocinadores').then(function(r){ return r.json(); }).then(function(j){
      patrocinadores = j.patrocinadores || [];
      m.textContent = '';
      Object.keys(TEMPORADA_PATRO).forEach(pintarPatrocinadores);
      return true;
    }).catch(function(){ m.className='msg bad'; m.textContent='No se han podido cargar los patrocinadores.'; return false; });
  }

  // Dossiers: las tarjetas del Inicio y, el de patrocinio, también los botones
  // de Patrocinadores. Si no hay ninguno subido (o la consulta falla), no
  // salen; no es un error de carga del panel.
  function cargarDossiers(){
    var caja = document.getElementById('dossier-caja');
    return api('/admin/dossiers').then(function(r){ return r.json(); }).then(function(j){
      var lista = j.dossiers || [];
      pintarDossiers(lista);
      var d = lista.filter(function(x){ return x.id === 'patrocinio' && x.archivo; })[0];
      caja.hidden = !d;
      if (d) document.getElementById('dossier-info').textContent =
        'Dossier del ' + fecha(d.fecha) + ' · ' + megas(d.bytes);
      return true;
    }).catch(function(){ caja.hidden = true; pintarDossiers([]); return true; });
  }

  function pintarPatrocinadores(vista){
    var temporada = TEMPORADA_PATRO[vista];
    var lista = patrocinadores.filter(function(p){ return p.temporada === temporada; });
    document.getElementById('cuerpo-'+vista).innerHTML = lista.map(function(p){
      // Los logos están en la web del club (la CSP del panel sólo deja
      // cargar imágenes de allí).
      var logo = p.logo
        ? '<img class="logo-patro" src="https://balonmanovetusta.com/'+esc(encodeURI(p.logo))+'" alt="" loading="lazy">'
        : '<span class="vacio">—</span>';
      var enlace = String(p.web || '');
      var web = enlace.indexOf('http://') === 0 || enlace.indexOf('https://') === 0
        ? '<a href="'+esc(enlace)+'" target="_blank" rel="noopener noreferrer">'+esc(enlace.split('//')[1].replace('www.', '').split('/')[0])+'</a>'
        : '<span class="vacio">—</span>';
      var correo = p.email
        ? '<a href="mailto:'+esc(p.email)+'">'+esc(p.email)+'</a>'
        : '<span class="vacio">—</span>';
      // Puede haber varios teléfonos separados por «·»; cada uno lleva su
      // enlace para llamar desde el móvil, con sólo las cifras.
      var telefono = p.telefono
        ? String(p.telefono).split(' · ').map(function(parte){
            var cifras = parte.replace(/[^0-9]/g, '').slice(0, 9);
            return cifras.length === 9 ? '<a href="tel:+34'+cifras+'">'+esc(parte)+'</a>' : esc(parte);
          }).join('<br>')
        : '<span class="vacio">—</span>';
      return '<tr>'+
        '<td class="logo" data-k="Logo">'+logo+'</td>'+
        '<td class="nom" data-k="Nombre">'+esc(p.nombre)+'</td>'+
        '<td class="web" data-k="Correo">'+correo+'</td>'+
        '<td class="web tel" data-k="Teléfono">'+telefono+'</td>'+
        '<td class="web" data-k="Web">'+web+'</td>'+
        '</tr>';
    }).join('') || '<tr><td colspan="5" style="padding:22px;color:#7b828b">Todavía no hay patrocinadores de la temporada '+temporada+'.</td></tr>';
    encajarTabla();
  }

  // Abonados de 2025/26. El servidor ya trae resuelto si han renovado: el nº
  // de abonado que tienen este año, o null.
  function pintarAnteriores(){
    // Mismos indicadores y columnas que 2026/27. El verde marca a quien pagó
    // (lo dice el informe de cargos de Cluber). Nacimiento y tutor no los
    // guardaba Cluber: salen vacíos.
    pintarResumen('-ant', anteriores, function(s){ return !s.titular; });
    var lista = listaAnterior();

    document.getElementById('cuerpo-anterior').innerHTML = lista.map(function(s){
      var asociado = !!s.titular;
      var vinculo = asociado
        ? '<span class="chip aso" title="En el abono de '+esc(s.titular)+'">Asociado</span>'+
          '<span class="vinc-tactil">En el abono de '+esc(s.titular)+'</span>'
        : '<span class="chip tit">Titular</span>';
      return '<tr class="'+(s.pagado?'pagado ':'')+(asociado?'asoc':'')+'">'+
        '<td class="num" data-k="Nº socio">'+(s.numero ? esc(s.numero) : '<span class="vacio">—</span>')+'</td>'+
        '<td data-k="Pagado"><span class="chip '+(s.pagado?'si':'no')+'"'+(s.fecha_pago ? ' title="Pagado el '+fechaSuelta(s.fecha_pago)+'"' : '')+'>'+(s.pagado?'Sí':'No')+'</span></td>'+
        '<td class="nom" data-k="Nombre">'+esc(s.nombre)+segunda([s.dni ? esc(s.dni) : ''])+'</td>'+
        '<td data-k="Vínculo">'+vinculo+'</td>'+
        '<td data-k="Alta">'+(s.alta ? fechaSuelta(s.alta) : '<span class="vacio">—</span>')+'</td>'+
        '<td data-k="Modalidad">'+dato(s.modalidad)+segunda([s.pago ? esc(s.pago) : ''])+'</td>'+
        '<td class="solo-movil" data-k="Pago">'+dato(s.pago)+'</td>'+
        '<td data-k="Importe">'+(s.importe ? esc(s.importe)+' €' : '<span class="vacio">—</span>')+'</td>'+
        '<td class="solo-movil" data-k="DNI/NIE">'+dato(s.dni)+'</td>'+
        '<td class="solo-movil" data-k="Nacimiento"><span class="vacio">—</span></td>'+
        '<td data-k="Móvil">'+dato(s.telefono)+segunda([s.email ? esc(s.email) : ''])+'</td>'+
        '<td class="solo-movil" data-k="Correo">'+dato(s.email)+'</td>'+
        '<td data-k="Localidad">'+dato(s.localidad)+'</td>'+
        '<td data-k="Imagen">'+dato(s.imagen)+'</td>'+
        '<td data-k="Comunic.">'+dato(s.comunicaciones)+'</td>'+
        '<td class="detalle" data-k="Tutor/a legal"><span class="vacio">—</span></td>'+
        '</tr>';
    }).join('') || '<tr><td colspan="16" style="padding:22px;color:#7b828b">'+
      (anteriores.length ? 'Nadie coincide con la búsqueda.' : 'No hay abonados de la temporada 2025/2026.')+'</td></tr>';

    encajarTabla();
  }

  // Subpestañas de la barra lateral. La activa se apunta en la dirección
  // (#2025-26) para que al recargar la página se vuelva a la misma.
  var VISTAS = {
    inicio:   { tab: 'tab-inicio',   titulo: 'Inicio',             hash: '' },
    // Las dos temporadas de abonados son una sola pestaña: se elige con el
    // selector de temporada de la propia vista.
    actual:   { tab: 'tab-abonados', titulo: 'Abonados 2026/2027', hash: '#abonados' },
    anterior: { tab: 'tab-abonados', titulo: 'Abonados 2025/2026', hash: '#2025-26' },
    campanas: { tab: 'tab-campanas', titulo: 'Campañas',           hash: '#campanas' },
    editor:   { tab: 'tab-editor',   titulo: 'Nueva campaña',      hash: '#nueva' },
    // Como en Abonados, las dos temporadas son una pestaña con selector.
    patro2627: { tab: 'tab-patrocinadores', titulo: 'Patrocinadores 2026/2027', hash: '#patrocinadores-2026-27' },
    patro2526: { tab: 'tab-patrocinadores', titulo: 'Patrocinadores 2025/2026', hash: '#patrocinadores-2025-26' },
    posibles:  { tab: 'tab-posibles',  titulo: 'Candidatos',  hash: '#patrocinadores-candidatos' },
    clubes:    { tab: 'tab-clubes',    titulo: 'Clubes para el Torneo', hash: '#torneo-clubes' },
    jugadores: { tab: 'tab-jugadores', titulo: 'Jugadores', hash: '#jugadores' },
    equipos: { tab: 'tab-equipos', titulo: 'Equipos', hash: '#equipos' },
    resultados: { tab: 'tab-resultados', titulo: 'Partidos', hash: '#resultados' },
    cartel: { tab: 'tab-cartel', titulo: 'Primer equipo', hash: '#primer-equipo' },
    mvp: { tab: 'tab-mvp', titulo: 'MVP del partido', hash: '#mvp' }
  };

  function mostrar(vista){
    // Una campaña ya guardada se abre desde el historial: se marca esa
    // subpestaña, no la de «Nueva campaña».
    var existente = vista === 'editor' && typeof editando !== 'undefined' && editando && editando.id;
    Object.keys(VISTAS).forEach(function(v){
      document.getElementById('vista-'+v).hidden = v !== vista;
      document.getElementById(VISTAS[v].tab).removeAttribute('aria-current');
    });
    var pestana = document.getElementById(existente ? 'tab-campanas' : VISTAS[vista].tab);
    pestana.setAttribute('aria-current', 'page');
    document.querySelectorAll('.lateral .grupo').forEach(function(g){ g.classList.toggle('activa', g.contains(pestana)); });
    cerrarMenu();
    document.getElementById('titulo').textContent = existente ? 'Campaña' : VISTAS[vista].titulo;
    try { history.replaceState(null, '', existente ? '#campanas' : (VISTAS[vista].hash || location.pathname + location.search)); } catch(e){}
    // Los resultados se piden a la federación al abrir la sección, no al
    // entrar en el panel: son nueve consultas que casi nunca hacen falta.
    if (vista === 'resultados' && !resultadosCargados) cargarResultados();
    if (vista === 'cartel') ctCargar();
    if (vista === 'mvp') mvpCargar();
    if (vista === 'inicio') redibujarInicio();
    encajarTabla();
  }

  // Lo que se ve en cada pestaña con su búsqueda y su filtro. Lo usan la
  // tabla y las descargas, que así bajan exactamente lo que hay en pantalla.
  function listaActual(){
    var q = document.getElementById('buscar').value.toLowerCase().trim();
    return datos.filter(function(a){
      if (filtroPago === 'si' && !a.pagado) return false;
      if (filtroPago === 'no' && a.pagado) return false;
      if (!q) return true;
      return [a.nombre,a.dni,a.email,a.telefono,a.localidad,a.modalidad,a.titular_nombre,String(a.id)]
        .join(' ').toLowerCase().indexOf(q) >= 0;
    });
  }

  function listaAnterior(){
    var q = document.getElementById('buscar-anterior').value.toLowerCase().trim();
    return anteriores.filter(function(s){
      if (filtroAnterior === 'si' && !s.renovado) return false;
      if (filtroAnterior === 'no' && s.renovado) return false;
      if (!q) return true;
      return [s.nombre,s.dni,s.email,s.telefono,s.localidad,s.titular,String(s.numero||'')]
        .join(' ').toLowerCase().indexOf(q) >= 0;
    });
  }

  // Los cuatro árboles de indicadores. Sirve para las dos temporadas: sufijo
  // elige los elementos ('' para 2026/27, '-ant' para 2025/26) y esTitular
  // dice quién lleva la cuota en cada una.
  //
  // Personas frente a compras: un abono Familiar es UNA compra y CUATRO
  // abonados. El dinero se cuenta sólo en los titulares, que son quienes
  // llevan el importe; si se sumaran todas las filas saldría multiplicado.
  function pintarResumen(sufijo, filas, esTitular){
    var abonados = filas.length;
    var titulares = filas.filter(esTitular);
    var euros = titulares.reduce(function(s,a){return s+(a.importe||0);},0);
    var cobrado = titulares.filter(function(a){return a.pagado;})
      .reduce(function(s,a){return s+(a.importe||0);},0);
    // Cobrado y Por cobrar no se solapan: son las dos mitades del total, así
    // que sumarlos da el dinero de la campaña sin contar nada dos veces.
    var porCobrar = euros - cobrado;

    // La modalidad es del abono, no de la persona: un Familiar es UNA venta.
    // Se listan las cuatro siempre, aunque estén a cero, para que se vea el
    // reparto de un vistazo y no sólo lo que se ha vendido.
    document.getElementById('mods'+sufijo).innerHTML = MODALIDADES.map(function(m){
      return tarjeta(titulares.filter(function(a){return a.modalidad === m;}).length, m);
    }).join('');

    // Aquí se cuentan personas, no ventas: cuántas compraron el abono, cuántas
    // van incluidas en el de otra persona y cuántas tienen un abono de
    // Compromisos (patrocinadores), que van aparte sean titulares o no. Las
    // tres cifras suman el total de abonados.
    var compromisos = filas.filter(function(a){ return a.modalidad === 'Compromisos'; }).length;
    var titularesPago = titulares.filter(function(a){ return a.modalidad !== 'Compromisos'; }).length;
    document.getElementById('tipos'+sufijo).innerHTML =
      tarjeta(titularesPago, 'Titular') +
      tarjeta(abonados - titularesPago - compromisos, 'Asociado') +
      tarjeta(compromisos, 'Compromisos');

    document.getElementById('ingresos'+sufijo).innerHTML =
      tarjeta(cobrado + ' €', 'Cobrado') +
      tarjeta(porCobrar + ' €', 'Por cobrar');

    document.getElementById('raiz-compras'+sufijo).textContent = titulares.length;
    document.getElementById('raiz-abonados'+sufijo).textContent = abonados;
    document.getElementById('raiz-ingresos'+sufijo).textContent = euros + ' €';
  }

  function pintar(){
    var lista = listaActual();
    pintarResumen('', datos, function(a){ return !a.titular_id; });
    document.getElementById('cuerpo').innerHTML = lista.map(function(a){
      var tu = a.tutor ? esc(a.tutor.nombre)+'<br>'+esc(a.tutor.dni)+'<br>'+esc(a.tutor.telefono) : '<span class="vacio">—</span>';
      var asociado = !!a.titular_id;
      var vinculo = asociado
        ? '<span class="chip aso" title="'+esc(a.parentesco)+' del abonado nº '+a.titular_id+'">Asociado</span>'+
          '<span class="vinc-tactil">'+esc(a.parentesco)+' del abonado nº '+a.titular_id+'</span>'
        : '<span class="chip tit">Titular</span>';
      // Los «Compromisos» (abonos de patrocinadores) se ven como tales también
      // aquí; el asociado sigue indicando, al pasar el ratón, de quién cuelga.
      if (a.modalidad === 'Compromisos') {
        vinculo = '<span class="chip gratis"'+(asociado ? ' title="'+esc(a.parentesco)+' del abonado nº '+a.titular_id+'"' : '')+'>Compromisos</span>'+
          (asociado ? '<span class="vinc-tactil">'+esc(a.parentesco)+' del abonado nº '+a.titular_id+'</span>' : '');
      }
      // data-k lleva el nombre de la columna. En pantalla ancha no se usa; en
      // móvil, donde la tabla se deshace en fichas y la cabecera desaparece,
      // es lo que pone la etiqueta delante de cada dato.
      // Los «Compromisos» no pagan: «Gratis» en azul y sin botón, porque no
      // hay pago que marcar.
      var gratis = a.modalidad === 'Compromisos';
      var celdaPago = gratis
        ? '<span class="chip gratis">Gratis</span>'
        : '<button data-pagar="'+a.id+'" class="chip '+(a.pagado?'si':'no')+'">'+(a.pagado?'Sí':'No')+'</button>';
      return '<tr class="'+(gratis?'gratis ':a.pagado?'pagado ':'')+(asociado?'asoc':'')+'">'+
        '<td class="num" data-k="Nº socio">'+a.id+'</td>'+
        '<td data-k="Pagado">'+celdaPago+'</td>'+
        '<td class="nom" data-k="Nombre">'+esc(a.nombre)+segunda([esc(a.dni), fechaSuelta(a.nacimiento)])+'</td>'+
        '<td data-k="Vínculo">'+vinculo+'</td>'+
        '<td data-k="Alta">'+fecha(a.creado)+'</td>'+
        '<td data-k="Modalidad">'+esc(a.modalidad)+segunda([a.pago ? esc(a.pago) : ''])+'</td>'+
        '<td class="solo-movil" data-k="Pago">'+dato(a.pago)+'</td>'+
        '<td data-k="Importe">'+(a.importe ? esc(a.importe)+' €' : '<span class="vacio">—</span>')+'</td>'+
        '<td class="solo-movil" data-k="DNI/NIE">'+esc(a.dni)+'</td>'+
        '<td class="solo-movil" data-k="Nacimiento">'+fechaSuelta(a.nacimiento)+'</td>'+
        '<td data-k="Móvil">'+dato(a.telefono)+segunda([a.email ? esc(a.email) : ''])+'</td>'+
        '<td class="solo-movil" data-k="Correo">'+dato(a.email)+'</td>'+
        '<td data-k="Localidad">'+esc(a.localidad)+'</td>'+
        '<td data-k="Imagen">'+esc(a.imagen)+'</td>'+
        '<td data-k="Comunic.">'+esc(a.comunicaciones)+'</td>'+
        '<td class="detalle" data-k="Tutor/a legal">'+tu+'</td>'+
        '</tr>';
    }).join('') || '<tr><td colspan="16" style="padding:22px;color:#7b828b">Todavía no hay altas.</td></tr>';

    document.querySelectorAll('[data-pagar]').forEach(function(b){
      b.addEventListener('click', function(){ alternarPago(parseInt(b.dataset.pagar,10), b); });
    });

    encajarTabla();
  }

  // Sólo el titular facilita móvil y correo, así que las filas de las personas
  // incluidas en su abono los tienen vacíos a propósito.
  function dato(v){ return v ? esc(v) : '<span class="vacio">—</span>'; }

  // Segunda línea, en gris, de una celda agrupada. Sólo en pantalla ancha:
  // en el móvil cada dato tiene ya su propia línea en la ficha.
  function segunda(trozos){
    var t = trozos.filter(Boolean).join(' · ');
    return t ? '<span class="sector solo-ancho">'+t+'</span>' : '';
  }

  // «Compromisos»: abonos sin cargo (0 €) que el club registra a mano.
  var MODALIDADES = ['Sub 18', 'Adulto', 'Matrimonio', 'Familiar', 'Compromisos'];

  // La fecha se guarda en UTC. Se pasa por Date para mostrarla en la hora de
  // quien mira el panel: si no, un alta hecha a las 00:30 en España aparecería
  // con la fecha del día anterior, que es cuando era en UTC.
  // La fecha de nacimiento es un día suelto, sin hora: se le da la vuelta a
  // los trozos y ya está. Pasarla por Date sería un error, porque la
  // interpretaría como medianoche UTC y en husos por detrás de Greenwich
  // mostraría el día anterior.
  function fechaSuelta(s){
    var p = String(s || '').slice(0, 10).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : esc(s || '');
  }

  function fecha(iso){
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return esc(String(iso).slice(0, 10));
    var dd = String(d.getDate()).padStart(2, '0');
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    return dd + '/' + mm + '/' + d.getFullYear();
  }


  // La tabla tiene dieciséis columnas y rara vez cabe. En vez de dejar que se
  // arrastre de lado —que obliga a perder de vista el nombre para ver el
  // correo—, se reduce lo justo para que entre entera, como un zoom del
  // navegador pero sólo sobre la tabla.
  //
  // Se usa zoom y no transform:scale porque zoom recalcula la maquetación:
  // con scale, el hueco que ocupaba la tabla sin escalar se quedaría vacío
  // debajo y habría que compensarlo a mano.
  var MINIMO = 0.62;   // por debajo de esto ya no se lee: mejor arrastrarla

  // Hay una tabla por pestaña; la oculta mide cero y se deja como está, y se
  // encaja al mostrarla.
  function encajarTabla(){
    document.querySelectorAll('.tabla-wrap').forEach(function(env){
      var tabla = env.querySelector('table');
      if (!tabla || !env.offsetParent) return;
      tabla.style.zoom = '';
      // En móvil la tabla se deshace en fichas: no hay nada que encoger.
      if (window.innerWidth <= 768) return;
      var natural = env.scrollWidth, hueco = env.clientWidth;
      if (!natural || !hueco) return;
      var k = hueco / natural;
      tabla.style.zoom = k >= 1 ? '' : Math.max(k, MINIMO);
    });
  }

  function tarjeta(n,t){ return '<div class="mod"><b>'+esc(n)+'</b><span>'+esc(t)+'</span></div>'; }

  function kpi(v,t){ return '<div class="kpi"><b>'+esc(v)+'</b><span>'+esc(t)+'</span></div>'; }

  function alternarPago(id, btn){
    var a = datos.filter(function(x){return x.id===id;})[0];
    if (!a) return;
    var nuevo = a.pagado ? 0 : 1;
    btn.disabled = true;
    api('/admin/pagado', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ id: id, pagado: nuevo })
    }).then(function(r){
      if (!r.ok) throw new Error();
      return r.json();
    }).then(function(j){
      // El pago es del abono: se refleja en el titular y en sus asociados.
      var grupo = j.grupo || id;
      datos.forEach(function(x){
        if (x.id === grupo || x.titular_id === grupo) x.pagado = !!nuevo;
      });
      pintar();
    }).catch(function(){
      btn.disabled = false;
      var m = document.getElementById('panel-msg');
      m.className='msg bad'; m.textContent='No se ha podido guardar el cambio.';
    });
  }

  // Al cambiar el ancho de la ventana hay que volver a medir. Se espera a que
  // el arrastre del ratón pare, o se recalcularía en cada píxel.
  var temporizador;
  window.addEventListener('resize', function(){
    clearTimeout(temporizador);
    temporizador = setTimeout(encajarTabla, 120);
  });

  // Recargar vuelve a pedir los datos al servidor. Si nada ha cambiado, la
  // pantalla queda igual, así que el propio botón dice que lo ha hecho.
  document.getElementById('recargar').addEventListener('click', function(){
    var b = this;
    function estado(e, texto){ b.dataset.estado = e; b.title = texto; b.setAttribute('aria-label', texto); }
    b.disabled = true; estado('cargando', 'Recargando…');
    cargar().then(function(ok){
      estado(ok ? 'ok' : 'error', ok ? 'Datos actualizados' : 'Error al recargar');
      setTimeout(function(){ estado('', 'Recargar los datos'); b.disabled = false; }, ok ? 1500 : 2500);
    });
  });
  document.getElementById('buscar').addEventListener('input', pintar);
  document.getElementById('buscar-anterior').addEventListener('input', pintarAnteriores);
  document.querySelectorAll('.lateral [data-vista]').forEach(function(b){
    b.addEventListener('click', function(){
      if (b.dataset.vista === 'editor') nuevaCampana(); else mostrar(b.dataset.vista);
    });
  });
  // La sección lleva a su primera subpestaña, la temporada en curso.
  // Selector de temporada de Abonados y Patrocinadores: cada temporada es su
  // propia vista y el selector salta a la otra; el de la vista que se deja
  // vuelve a su temporada.
  document.querySelectorAll('.sel-temporada').forEach(function(sel){
    sel.addEventListener('change', function(){
      var v = sel.value;
      sel.value = sel.closest('section[id^="vista-"]').id.slice(6);
      mostrar(v);
      var otro = document.querySelector('#vista-' + v + ' .sel-temporada');
      if (otro) otro.focus();
    });
  });

  // El escudo y «Área privada» llevan al inicio.
  document.getElementById('tab-inicio').addEventListener('click', function(ev){
    ev.preventDefault();
    mostrar('inicio');
  });
  document.querySelectorAll('.lateral [data-ir]').forEach(function(b){
    b.addEventListener('click', function(){ mostrar(b.dataset.ir); });
  });
  document.querySelectorAll('.segmento [data-filtro]').forEach(function(b){
    b.addEventListener('click', function(){
      filtroAnterior = b.dataset.filtro;
      document.querySelectorAll('.segmento [data-filtro]').forEach(function(x){
        x.classList.toggle('on', x === b);
      });
      pintarAnteriores();
    });
  });
  // Filtro de pago de 2026/27. Va con su propio atributo para que sus botones
  // y los de renovación de 2025/26 no se marquen unos a otros.
  document.querySelectorAll('.segmento [data-filtro-pago]').forEach(function(b){
    b.addEventListener('click', function(){
      filtroPago = b.dataset.filtroPago;
      document.querySelectorAll('.segmento [data-filtro-pago]').forEach(function(x){
        x.classList.toggle('on', x === b);
      });
      pintar();
    });
  });
  // Cajón del móvil: se abre con ☰ y se cierra al elegir pestaña, al tocar
  // el velo o con Escape. Al cerrarse, el foco vuelve al botón.
  var MOVIL = window.matchMedia('(max-width: 768px)');
  function menuAbierto(){ return document.querySelector('.cuerpo').classList.contains('menu-abierto'); }
  function abrirMenu(){
    document.querySelector('.cuerpo').classList.add('menu-abierto');
    document.body.classList.add('sin-scroll');
    document.getElementById('menu').setAttribute('aria-expanded', 'true');
    var actual = document.querySelector('.lateral [aria-current="page"]');
    setTimeout(function(){ (actual || document.querySelector('.lateral button')).focus(); }, 50);
  }
  function cerrarMenu(){
    if (!menuAbierto()) return;
    document.querySelector('.cuerpo').classList.remove('menu-abierto');
    document.body.classList.remove('sin-scroll');
    var b = document.getElementById('menu');
    b.setAttribute('aria-expanded', 'false');
    if (MOVIL.matches && document.getElementById('lateral').contains(document.activeElement)) b.focus();
  }
  document.getElementById('menu').addEventListener('click', function(){ menuAbierto() ? cerrarMenu() : abrirMenu(); });
  document.getElementById('velo').addEventListener('click', cerrarMenu);
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && menuAbierto()) cerrarMenu(); });
  // Si la ventana pasa a escritorio con el cajón abierto, se cierra.
  if (MOVIL.addEventListener) MOVIL.addEventListener('change', function(){ if (!MOVIL.matches) cerrarMenu(); });

  document.getElementById('salir').addEventListener('click', function(){
    location.href = '/cdn-cgi/access/logout';
  });

${DESCARGAS_JS}
${CAMPANAS_JS}
${PROSPECTOS_JS}
${CLUBES_JS}
${JUGADORES_JS}
${EQUIPOS_JS}
${INICIO_JS}
${RESULTADOS_JS}
${GRAFICA_JS}
${MVP_JS}
${CARTEL_JS}
  if (location.hash === '#2025-26') mostrar('anterior');
  else if (location.hash === '#campanas') mostrar('campanas');
  else if (location.hash === '#nueva') nuevaCampana();
  else if (location.hash === '#patrocinadores-2026-27') mostrar('patro2627');
  else if (location.hash === '#patrocinadores-2025-26') mostrar('patro2526');
  else if (location.hash === '#patrocinadores-candidatos' || location.hash === '#patrocinadores-posibles') mostrar('posibles');
  else if (location.hash === '#torneo-clubes') mostrar('clubes');
  else if (location.hash === '#jugadores') mostrar('jugadores');
  else if (location.hash === '#equipos') mostrar('equipos');
  else if (location.hash === '#resultados') mostrar('resultados');
  else if (location.hash === '#primer-equipo' || location.hash === '#partido') mostrar('cartel');
  else if (location.hash === '#mvp') mostrar('mvp');
  else if (location.hash === '#abonados') mostrar('actual');
  else mostrar('inicio');

  if (CORREO) {
    var q = document.getElementById('quien');
    q.textContent = CORREO;
    q.title = CORREO;
    document.getElementById('avatar').textContent = CORREO.charAt(0);
  }

  abrirPanel();
})();
</script>
</body>
</html>`;
