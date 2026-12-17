// Vídeo de presentación del torneo (no tiene sonido). Se pone en marcha al
// entrar en pantalla y se para al salir, para no descargarlo ni moverlo si
// nadie lo está viendo. Sin este archivo se reproduce a mano, con sus controles.
(function () {
  'use strict';

  var video = document.getElementById('torneo-video');
  if (!video || !('IntersectionObserver' in window)) return;

  // Quien pide menos movimiento o ahorrar datos lo arranca cuando quiera.
  var menosMovimiento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ahorraDatos = navigator.connection && navigator.connection.saveData;
  if (menosMovimiento || ahorraDatos) return;

  var aLaVista = false;
  var loParoYo = false;
  var paradoAMano = false;

  // Si alguien lo para mientras lo ve, no se reanuda solo.
  video.addEventListener('pause', function () {
    if (!loParoYo && aLaVista) paradoAMano = true;
    loParoYo = false;
  });
  video.addEventListener('play', function () { paradoAMano = false; });

  new IntersectionObserver(function (entradas) {
    aLaVista = entradas[entradas.length - 1].isIntersecting;
    if (aLaVista) {
      if (video.paused && !paradoAMano) {
        var intento = video.play();
        if (intento && intento.catch) intento.catch(function () {});
      }
    } else if (!video.paused) {
      loParoYo = true;
      video.pause();
    }
  }, { threshold: 0.4 }).observe(video);
})();
