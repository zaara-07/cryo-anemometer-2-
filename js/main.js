/* ==========================================================================
   Cryo Anemometer — Application Bootstrap
   ========================================================================== */
(function () {
  "use strict";

  function boot() {
    if (!window.Cryo || !window.Cryo.Game) {
      console.error("Cryo Anemometer modules failed to initialize.");
      return;
    }
    window.Cryo.Game.init();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
