// Escritorio ancho (>= 1200px): tríptico que cabe entero en la primera
// pantalla. Animación del carnet | botón + vídeo | cartel, los tres
// alineados arriba y abajo. P es ese alto común: la animación (9:16) y el
// cartel (4:5) lo ocupan entero y el vídeo (16:9), lo que queda bajo el
// botón. P sale del alto de la ventana, salvo que a ese alto no quepan los
// tres en el ancho:
//   9/16·P + 16/9·(P − botón) + 4/5·P + 2 huecos <= ancho disponible
// Se recalcula al redimensionar.
(function () {
    var section = document.querySelector('.abono-section');
    if (!section) return;
    var PROPS = ['--col-anim', '--col-video', '--col-poster'];
    function fit() {
        if (window.innerWidth < 1200) {
            PROPS.forEach(function (p) { section.style.removeProperty(p); });
            return;
        }
        var cs = getComputedStyle(section);
        var padTop = parseFloat(cs.paddingTop) || 0;
        var padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
        var top = section.getBoundingClientRect().top + window.scrollY + padTop;
        var availH = window.innerHeight - top - 56;              // aire hasta el borde
        var availW = document.documentElement.clientWidth - padX;
        var GAP = parseFloat(cs.columnGap) || 20;

        var cta = section.querySelector('.abono-cta');
        var boton = cta
            ? cta.getBoundingClientRect().height + (parseFloat(getComputedStyle(cta).marginBottom) || 0)
            : 76;

        var RA = 9 / 16, RV = 16 / 9, RP = 4 / 5;
        var porAncho = (availW - 2 * GAP + RV * boton) / (RA + RV + RP);
        // En ventanas muy bajas se prefiere algo de scroll a un cartel
        // ilegible (suelo de 420px), pero nunca desbordar en horizontal.
        var P = Math.min(porAncho, Math.max(availH, 420));

        section.style.setProperty('--col-anim', Math.round(P * RA) + 'px');
        section.style.setProperty('--col-video', Math.floor((P - boton) * RV) + 'px');
        section.style.setProperty('--col-poster', Math.round(P * RP) + 'px');
    }
    fit();
    window.addEventListener('load', fit);
    window.addEventListener('resize', fit);
})();
