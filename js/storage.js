/* Mission Finder — sauvegarde de la progression (localStorage)
   - Une seule clé versionnée : « missionFinder.v1 ».
   - Toute lecture/écriture est protégée (try/catch) : si le stockage est
     indisponible (navigation privée, stockage bloqué), le site fonctionne
     en mémoire et un bandeau prévient l'élève.
   - Rien n'est jamais envoyé sur Internet. */

(function () {
  'use strict';
  var MF = window.MF = window.MF || {};

  var CLE = 'missionFinder.v1';
  var VERSION = 1;
  var PREFIXE_CODE = 'MF1-';

  var disponible = false;
  var etat = null;
  var ecouteurs = [];

  function maintenant() { return new Date().toISOString(); }

  function etatInitial() {
    return {
      app: 'missionFinder',
      version: VERSION,
      creeLe: maintenant(),
      modifieLe: maintenant(),
      pseudo: '',
      points: 0,
      objectifs: {},   // code -> [1,0,1…] : 10 dernières réponses (1 = juste du premier coup)
      questions: {},   // id -> { vues, justes1, boite, derniere }
      activites: {},   // activité -> { parties, etoilesMax, records: { mode: points } }
      jours: [],       // dates « AAAA-MM-JJ » des jours de révision
      badges: {}       // id du badge -> date d'obtention « AAAA-MM-JJ » (phase 7 ; facultatif dans les anciens états)
    };
  }

  function estObjet(o) { return o !== null && typeof o === 'object' && !Array.isArray(o); }
  function entierPositif(n) { return typeof n === 'number' && isFinite(n) && n >= 0 && Math.floor(n) === n; }

  /* Garde-fous contre un état forgé (code de transfert fabriqué, ou autre page de la même adresse
     makkura9.github.io qui écrirait dans le stockage) : rien de cela n'est atteignable en jouant. */
  var MAX_POINTS = 10000000;   // 10 millions de points
  var MAX_COMPTEUR = 1000000;  // réponses vues, parties, records
  var MAX_CLES = 500;          // par catégorie (aujourd'hui : 90 questions + 20 raccourcis + 13 éléments du Bureau)
  var RE_CLE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;   // identifiants des données : BUR1, fin-10, clav-cmd-c, m1, melange…
  var RE_JOUR = /^\d{4}-\d{2}-\d{2}$/;
  var RE_HORODATAGE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

  /* Clés acceptées d'un objet lu : identifiants simples, jamais un nom hérité d'Object
     (« __proto__ », « constructor »…), en nombre limité. */
  function cles(o) {
    return Object.keys(o).filter(function (k) { return RE_CLE.test(k) && !(k in Object.prototype); }).slice(0, MAX_CLES);
  }

  /* Prénom ou pseudo : normalisé (NFC), sans caractères invisibles ni de contrôle (dont ceux qui inversent
     le sens d'écriture), limité aux lettres, chiffres, espaces, ponctuation et symboles (émojis compris),
     sans « " » ni « & », 20 caractères au plus. L'affichage reste de toute façon échappé (MF.ui.esc). */
  var RE_PSEUDO_INTERDIT = (function () {
    try { return new RegExp('[^\\p{L}\\p{M}\\p{N}\\p{P}\\p{Zs}\\p{So}]|["&]', 'gu'); }
    catch (e) { return /[^A-Za-z0-9\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u017F '\u2019.,!?_-]/g; }   // très anciens navigateurs
  })();
  function nettoyerPseudo(s) {
    var t = String(s === undefined || s === null ? '' : s);
    if (t.normalize) t = t.normalize('NFC');
    t = t.replace(RE_PSEUDO_INTERDIT, '').replace(/\s+/g, ' ').trim();
    return Array.from(t).slice(0, 20).join('').trim();
  }

  /* Vérifie et nettoie un état (lu dans le stockage ou importé).
     Renvoie l'état nettoyé, ou null s'il est invalide. */
  function valider(o) {
    if (!estObjet(o) || o.app !== 'missionFinder') return null;
    if (!entierPositif(o.version) || o.version < 1 || o.version > VERSION) return null;
    if (!entierPositif(o.points)) return null;
    if (!estObjet(o.objectifs) || !estObjet(o.questions) || !estObjet(o.activites) || !Array.isArray(o.jours)) return null;

    var propre = etatInitial();
    propre.creeLe = typeof o.creeLe === 'string' && RE_HORODATAGE.test(o.creeLe) ? o.creeLe : propre.creeLe;
    propre.modifieLe = typeof o.modifieLe === 'string' && RE_HORODATAGE.test(o.modifieLe) ? o.modifieLe : propre.modifieLe;
    propre.pseudo = typeof o.pseudo === 'string' ? nettoyerPseudo(o.pseudo) : '';
    propre.points = Math.min(o.points, MAX_POINTS);

    cles(o.objectifs).forEach(function (code) {
      var h = o.objectifs[code];
      if (Array.isArray(h)) propre.objectifs[code] = h.filter(function (x) { return x === 0 || x === 1; }).slice(-10);
    });
    cles(o.questions).forEach(function (id) {
      var q = o.questions[id];
      if (estObjet(q) && entierPositif(q.vues) && entierPositif(q.justes1) && entierPositif(q.boite)) {
        propre.questions[id] = { vues: Math.min(q.vues, MAX_COMPTEUR), justes1: Math.min(q.justes1, MAX_COMPTEUR), boite: Math.min(5, Math.max(1, q.boite)),
          derniere: typeof q.derniere === 'string' && RE_JOUR.test(q.derniere) ? q.derniere : '' };
      }
    });
    cles(o.activites).forEach(function (nom) {
      var a = o.activites[nom];
      if (!estObjet(a)) return;
      var records = {};
      if (estObjet(a.records)) cles(a.records).forEach(function (m) { if (entierPositif(a.records[m])) records[m] = Math.min(a.records[m], MAX_COMPTEUR); });
      propre.activites[nom] = {
        parties: entierPositif(a.parties) ? Math.min(a.parties, MAX_COMPTEUR) : 0,
        etoilesMax: entierPositif(a.etoilesMax) ? Math.min(3, a.etoilesMax) : 0,
        records: records
      };
    });
    propre.jours = o.jours.filter(function (j) { return typeof j === 'string' && RE_JOUR.test(j); }).slice(-120);
    if (estObjet(o.badges)) cles(o.badges).forEach(function (id) {
      if (typeof o.badges[id] === 'string' && RE_JOUR.test(o.badges[id])) propre.badges[id] = o.badges[id];
    });
    return migrer(propre, o.version);
  }

  /* Migrations futures : transformer un état d'une version antérieure. */
  function migrer(e, versionLue) {
    // Version 1 : rien à migrer.
    e.version = VERSION;
    return e;
  }

  function testerStockage() {
    try {
      var cle = '__missionFinder_test__';
      window.localStorage.setItem(cle, '1');
      window.localStorage.removeItem(cle);
      return true;
    } catch (e) {
      return false;
    }
  }

  function charger() {
    disponible = testerStockage();
    var lu = null;
    if (disponible) {
      try {
        var brut = window.localStorage.getItem(CLE);
        if (brut) {
          try { lu = valider(JSON.parse(brut)); } catch (e) { lu = null; }
          if (!lu) {
            // Données illisibles : on les met de côté au lieu de les écraser.
            try { window.localStorage.setItem(CLE + '.illisible', brut); } catch (e2) { /* rien */ }
          }
        }
      } catch (e) {
        disponible = false;
      }
    }
    etat = lu || etatInitial();
    return etat;
  }

  function enregistrer() {
    etat.modifieLe = maintenant();
    if (!disponible) { signaler(); return false; }
    try {
      window.localStorage.setItem(CLE, JSON.stringify(etat));
      return true;
    } catch (e) {
      disponible = false;
      signaler();
      return false;
    }
  }

  function signaler() { ecouteurs.forEach(function (f) { try { f(disponible); } catch (e) { /* rien */ } }); }

  /* ---- Code de transfert (export / import) ---- */
  function versBase64(texte) {
    var octets = new TextEncoder().encode(texte);
    var binaire = '';
    for (var i = 0; i < octets.length; i++) binaire += String.fromCharCode(octets[i]);
    return btoa(binaire);
  }
  function depuisBase64(b64) {
    var binaire = atob(b64);
    var octets = new Uint8Array(binaire.length);
    for (var i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: true }).decode(octets);
  }

  function exporter() {
    return PREFIXE_CODE + versBase64(JSON.stringify(etat));
  }

  /* Analyse un code collé par l'élève. Ne modifie rien.
     Renvoie { ok: true, etat } ou { ok: false, message }. */
  function analyserCode(code) {
    var texte = String(code || '').replace(/\s+/g, '');
    if (!texte) return { ok: false, message: "Le champ est vide : collez d'abord votre code." };
    if (texte.indexOf(PREFIXE_CODE) !== 0) return { ok: false, message: "Ce code n'est pas un code Mission Finder : il doit commencer par « MF1- »." };
    var obj;
    try {
      obj = JSON.parse(depuisBase64(texte.slice(PREFIXE_CODE.length)));
    } catch (e) {
      return { ok: false, message: "Ce code est incomplet ou abîmé. Copiez-le à nouveau en entier, puis réessayez." };
    }
    var propre = valider(obj);
    if (!propre) return { ok: false, message: "Ce code ne contient pas une progression valide. Générez un nouveau code sur l'autre appareil." };
    return { ok: true, etat: propre };
  }

  function remplacer(nouvelEtat) {
    etat = nouvelEtat;
    return enregistrer();
  }

  function reinitialiser() {
    etat = etatInitial();
    return enregistrer();
  }

  MF.stockage = {
    CLE: CLE,
    charger: charger,
    etat: function () { return etat; },
    enregistrer: enregistrer,
    estDisponible: function () { return disponible; },
    surChangementDisponibilite: function (f) { ecouteurs.push(f); },
    exporter: exporter,
    analyserCode: analyserCode,
    nettoyerPseudo: nettoyerPseudo,
    remplacer: remplacer,
    reinitialiser: reinitialiser
  };
})();
