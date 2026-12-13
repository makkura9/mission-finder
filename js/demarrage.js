/* Mission Finder — démarrage (chargé dans <head>, avant tous les autres scripts).
   Ce code était écrit directement dans index.html ; il est dans ce fichier parce que la politique
   de sécurité du site (Content-Security-Policy, dans index.html) n'autorise que les scripts du site. */

(function () {
  'use strict';
  /* Le manifeste (ajout à l'écran d'accueil) n'est déclaré qu'en ligne :
     ouvert par double-clic (file://), le navigateur refuserait de le lire. */
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    var lienManifeste = document.createElement('link');
    lienManifeste.rel = 'manifest';
    lienManifeste.href = 'manifest.webmanifest';
    document.head.appendChild(lienManifeste);
  }
})();

/* Note les erreurs de chargement (ex. virgule oubliée dans data/questions.js) pour les afficher
   (voir js/controle-donnees.js). */
window.MF_ERREURS = [];
window.addEventListener('error', function (e) { window.MF_ERREURS.push({ fichier: e.filename || '', ligne: e.lineno || 0 }); });
