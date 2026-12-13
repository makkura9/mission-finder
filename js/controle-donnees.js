/* Mission Finder — contrôle des fichiers de données (chargé en dernier, après js/app.js).
   Si un fichier de données contient une erreur, le site affiche un message clair au lieu d'une page vide.
   Ce code était écrit directement dans index.html ; il est dans ce fichier à cause de la politique
   de sécurité du site (Content-Security-Policy, dans index.html). */

document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var donnees = { OBJECTIFS: 'objectifs', NIVEAUX: 'niveaux', TEXTES: 'textes', QUESTIONS: 'questions', RACCOURCIS: 'raccourcis',
    BUREAU: 'bureau', ATELIER: 'missions-finder', RECHERCHE: 'fichiers-virtuels', BADGES: 'badges', LIBELLES_MACOS: 'libelles-macos' };
  var casses = Object.keys(donnees).filter(function (g) { return !window[g]; }).map(function (g) { return 'data/' + donnees[g] + '.js'; });
  if (!casses.length) return;
  var lignes = casses.map(function (f) {
    var err = window.MF_ERREURS.filter(function (e) { return e.fichier.slice(-f.length) === f && e.ligne; })[0];
    return '<li><b>' + f + '</b>' + (err ? ' (vers la ligne ' + Number(err.ligne) + ')' : '') + '</li>';
  }).join('');
  document.getElementById('app').innerHTML = '<div class="page"><h1>Site momentanément indisponible</h1>' +
    '<div class="carte"><p>Un fichier du site contient une erreur. Prévenez votre enseignant.</p>' +
    '<p class="petit">Pour l\'enseignant : vérifiez ce fichier (virgule oubliée, guillemet non fermé, guillemets typographiques) :</p><ul class="liste-puces">' + lignes + '</ul></div></div>';
});
