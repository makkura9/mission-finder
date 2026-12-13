/* Mission Finder — application : routeur, accueil, bilan, profil, aide.
   Navigation par ancre (#/accueil, #/qcm…) : pas d'erreur 404 au rechargement,
   bouton « retour » du téléphone fonctionnel. */

(function () {
  'use strict';
  var MF = window.MF = window.MF || {};
  var ui = MF.ui;

  var ACTIVITES = [
    { id: 'qcm', nom: 'Quiz express', sous: 'Questions à choix · 5 thèmes', icone: 'quiz', route: '#/qcm', actif: true },
    { id: 'raccourcis', nom: 'Clavier secret', sous: 'Raccourcis clavier', icone: 'clavier', route: '#/clavier', actif: true, theme: 'RAC' },
    { id: 'bureau', nom: 'Visite du Mac', sous: 'Le Bureau de macOS', icone: 'ecran', route: '#/bureau', actif: true, theme: 'BUR' },
    { id: 'finder', nom: 'Le grand rangement', sous: 'Atelier fichiers et dossiers', icone: 'dossier', route: '#/atelier', actif: true, theme: 'FIN' },
    { id: 'recherche', nom: 'Détective du Finder', sous: 'Spotlight et recherche avancée', icone: 'loupe', route: '#/recherche', actif: true, theme: 'REC' }
  ];

  function etat() { return MF.stockage.etat(); }

  function blocNiveau() {
    var e = etat(), n = MF.progression.niveauPour(e.points);
    var h = '<div class="niveau"><p class="niveau-titre"><span class="puce">Niveau ' + n.niveau + ' · ' + ui.esc(n.nom) + '</span></p>';
    if (n.suivant) {
      var pct = Math.round(100 * (e.points - n.min) / (n.suivant.points - n.min));
      h += '<div class="barre" aria-hidden="true"><div class="barre-remplie" data-largeur="' + pct + '"></div></div>' +
        '<p class="petit">' + ui.points(e.points) + ' · niveau ' + n.suivant.niveau + ' à ' + n.suivant.points + ' points</p>';
    } else {
      h += '<p class="petit">' + ui.points(e.points) + ' · niveau maximal atteint</p>';
    }
    return h + '</div>';
  }

  /* Carte « Révision du jour » (boîtes de Leitner, js/leitner.js). */
  function carteRevision() {
    var r = MF.leitner.resume();
    var texte;
    if (r.aRevoir > 0) texte = '<b>' + r.aRevoir + ' question' + (r.aRevoir > 1 ? 's' : '') + ' à revoir aujourd\'hui.</b> Les questions ratées reviennent en priorité.';
    else if (r.vues > 0) texte = '✓ Rien à revoir aujourd\'hui : les questions réussies reviendront dans quelques jours. Vous pouvez en découvrir de nouvelles.';
    else texte = 'Répondez à quelques questions : celles que vous ratez reviendront ici en priorité.';
    var n = Math.min(10, Math.max(5, r.aRevoir));
    return '<div class="carte carte-revision"><p class="revision-titre">' + ui.icone('revision', 22) + ' Révision du jour</p>' +
      '<p class="petit">' + texte + '</p>' +
      '<button type="button" class="btn btn-bloc" data-action="revision">Commencer · ' + n + ' questions</button></div>';
  }

  /* ---------- Accueil ---------- */
  function carteExamen() {
    var n = MF.examen.activitesJouees(), act = etat().activites.examen;
    var contenu = '<span class="act-icone">' + MF.badges.icone(24) + '</span><span class="act-corps"><span class="act-tete"><b>Examen blanc</b>' +
      (act ? ui.etoiles(act.etoilesMax) : '') + '</span><span class="petit">20 questions et 2 missions, sans chronomètre</span>' +
      (MF.examen.disponible() ? (act && act.records.blanc !== undefined ? '<span class="petit">Meilleur résultat : ' + act.records.blanc + ' %</span>' : '')
        : '<span class="petit">S\'ouvre quand chaque activité a été jouée une fois (' + n + ' sur 5).</span>') + '</span>';
    return MF.examen.disponible()
      ? '<a class="carte carte-activite carte-examen-accueil" href="#/examen">' + contenu + '<span class="chevron" aria-hidden="true">›</span></a>'
      : '<div class="carte carte-activite est-inactive">' + contenu + '</div>';
  }

  function ecranAccueil(el) {
    var e = etat();
    var jours = MF.progression.joursCetteSemaine();
    var nouveaux = MF.badges.nouveaux();
    var h = '<div class="page">' +
      '<p class="marque">Mission Finder</p>' +
      '<h1>Bonjour' + (e.pseudo ? ' ' + ui.esc(e.pseudo) : '') + ' !</h1>' +
      '<p class="intro">Révisez le TE1 : fichiers et dossiers sous macOS.</p>' +
      blocNiveau() +
      (jours > 0 ? '<p class="semaine">✓ ' + jours + ' jour' + (jours > 1 ? 's' : '') + ' de révision cette semaine</p>' : '') +
      nouveaux.map(function (b) { return '<a class="carte carte-badge-nouveau" href="#/badges">' + MF.badges.icone(28) + '<span><b>Nouveau badge : ' + ui.esc(b.nom) + '</b><span class="petit">' + ui.esc(b.description) + '</span></span></a>'; }).join('') +
      carteRevision() +
      '<h2 class="titre-section">Activités</h2><ul class="liste-activites">';
    ACTIVITES.forEach(function (a) {
      var st = e.activites[a.id];
      var info;
      if (!a.actif) info = '<span class="puce puce-bientot">Bientôt disponible</span>';
      else if (!st || !st.parties) info = '<span class="petit">Pas encore joué</span>';
      else {
        var m = a.theme ? MF.progression.maitriseTheme(a.theme) : MF.progression.maitriseGlobale();
        info = m === null ? '<span class="petit">Maîtrise : à découvrir</span>' : ui.barre(m, 'Maîtrise moyenne');
      }
      var contenu = '<span class="act-icone">' + ui.icone(a.icone) + '</span><span class="act-corps"><span class="act-tete"><b>' + ui.esc(a.nom) + '</b>' +
        (a.actif ? ui.etoiles(st ? st.etoilesMax : 0) : '') + '</span><span class="petit">' + ui.esc(a.sous) + '</span>' + info + '</span>';
      h += '<li>' + (a.actif
        ? '<a class="carte carte-activite" href="' + a.route + '">' + contenu + '<span class="chevron" aria-hidden="true">›</span></a>'
        : '<div class="carte carte-activite est-inactive">' + contenu + '</div>') + '</li>';
    });
    h += '</ul>' + carteExamen() +
      '<p class="lien-badges"><a href="#/badges">' + MF.badges.icone(20) + ' Mes badges : ' + MF.badges.compte() + ' sur ' + window.BADGES.length + '</a></p>' +
      '<p class="version">Version : ' + ui.esc(window.TEXTES.version) + '</p></div>';
    el.innerHTML = h;
    el.querySelector('[data-action="revision"]').addEventListener('click', function () { MF.qcm.demarrer('revision'); });
  }

  /* ---------- Mon bilan (conçu pour tenir sur une capture d'écran) ---------- */
  function ecranBilan(el) {
    var e = etat(), n = MF.progression.niveauPour(e.points);
    var h = '<div class="page page-bilan">' +
      '<h1>Mon bilan' + (e.pseudo ? ' · ' + ui.esc(e.pseudo) : '') + '</h1>' +
      '<p class="bilan-entete">' + ui.dateSuisse() + ' · Niveau ' + n.niveau + ' · ' + ui.esc(n.nom) + ' · ' + ui.points(e.points) + '</p>' +
      '<h2 class="titre-section">Étoiles par activité</h2><div class="bilan-activites">';
    ACTIVITES.forEach(function (a) {
      var st = e.activites[a.id];
      h += '<span class="bilan-act">' + ui.esc(a.nom) + ' ' +
        (a.actif ? ui.etoiles(st ? st.etoilesMax : 0, 14) : '<span class="bilan-bientot">bientôt</span>') + '</span>';
    });
    var ex = e.activites.examen;
    h += '<span class="bilan-act">Examen blanc <b>' + (ex && ex.records.blanc !== undefined ? ex.records.blanc + ' %' : '—') + '</b></span>' +
      '<span class="bilan-act">Badges <b>' + MF.badges.compte() + ' / ' + window.BADGES.length + '</b></span>';
    h += '</div><h2 class="titre-section">Maîtrise par objectif</h2>';
    window.OBJECTIFS.themes.forEach(function (t) {
      var mt = MF.progression.maitriseTheme(t.code);
      var objs = window.OBJECTIFS.liste.filter(function (o) { return o.theme === t.code; });
      h += '<div class="bilan-theme"><div class="bilan-ligne"><b>' + ui.esc(t.nom) + '</b><span class="bilan-val">' +
        (mt === null ? '<span class="petit">—</span>' : '<span class="barre" aria-hidden="true"><span class="barre-remplie" data-largeur="' + mt + '"></span></span><b>' + mt + ' %</b>') +
        '</span></div>';
      if (objs.length > 1) {
        h += '<p class="bilan-sous">';
        objs.forEach(function (o) {
          var m = MF.progression.maitriseObjectif(o.code);
          h += '<span class="bilan-obj"><span>' + ui.esc(o.court) + '</span> <b>' + (m.pct === null ? '—' : m.pct + ' %') + '</b></span> ';
        });
        h += '</p>';
      }
      h += '</div>';
    });
    h += '<p class="bilan-note">Maîtrise : justes du 1er coup sur les 10 dernières réponses. « — » : moins de 3 réponses.</p></div>';
    el.innerHTML = h;
  }

  /* ---------- Profil : pseudo, transfert, réinitialisation ---------- */
  function ecranProfil(el) {
    var e = etat();
    var h = '<div class="page">' +
      '<h1>Profil</h1>' +
      '<section class="carte"><h2>Personnaliser l\'accueil</h2>' +
      '<label class="etiquette" for="champ-pseudo">Prénom ou pseudo (facultatif)</label>' +
      '<p class="petit">Il reste uniquement sur ce téléphone.</p>' +
      '<input id="champ-pseudo" class="champ" type="text" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" value="' + ui.esc(e.pseudo) + '">' +
      '<button type="button" class="btn btn-bloc" data-action="pseudo">Enregistrer</button>' +
      '<p class="message" data-message="pseudo" role="status"></p></section>' +

      '<section class="carte"><h2>Changer de téléphone</h2>' +
      '<p class="petit">1. Sur l\'ancien appareil, générez votre code et copiez-le. 2. Sur le nouvel appareil, collez-le ci-dessous.</p>' +
      '<button type="button" class="btn btn-secondaire btn-bloc" data-action="exporter">Générer mon code</button>' +
      '<div data-zone="export" hidden><label class="etiquette" for="champ-export">Votre code</label>' +
      '<textarea id="champ-export" class="champ champ-code" readonly rows="4"></textarea>' +
      '<button type="button" class="btn btn-bloc" data-action="copier">Copier le code</button>' +
      '<p class="message" data-message="export" role="status"></p></div>' +
      '<label class="etiquette" for="champ-import">Coller un code</label>' +
      '<textarea id="champ-import" class="champ champ-code" rows="3" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="MF1-…"></textarea>' +
      '<button type="button" class="btn btn-secondaire btn-bloc" data-action="importer">Importer ce code</button>' +
      '<p class="message" data-message="import" role="status"></p>' +
      '<div data-zone="confirmer-import" class="confirmation" hidden></div></section>' +

      '<section class="carte"><h2>Recommencer à zéro</h2>' +
      '<button type="button" class="btn btn-danger btn-bloc" data-action="reinitialiser">Effacer ma progression…</button>' +
      '<div data-zone="confirmer-reset" class="confirmation" hidden>' +
      '<p><b>Toute votre progression</b> (points, niveau, étoiles, maîtrise) sera effacée de ce téléphone. Cette action est définitive.</p>' +
      '<p class="petit">Conseil : générez d\'abord votre code pour pouvoir la récupérer.</p>' +
      '<button type="button" class="btn btn-danger-plein btn-bloc" data-action="reset-oui">Effacer définitivement</button>' +
      '<button type="button" class="btn btn-secondaire btn-bloc" data-action="reset-non">Annuler</button></div>' +
      '<p class="message" data-message="reset" role="status"></p></section></div>';
    el.innerHTML = h;

    function msg(nom, texte, type) {
      var m = el.querySelector('[data-message="' + nom + '"]');
      m.textContent = texte;
      m.className = 'message' + (type ? ' message-' + type : '');
    }
    function action(nom, f) { el.querySelector('[data-action="' + nom + '"]').addEventListener('click', f); }

    action('pseudo', function () {
      var champ = el.querySelector('#champ-pseudo');
      etat().pseudo = MF.stockage.nettoyerPseudo(champ.value);
      champ.value = etat().pseudo;
      MF.stockage.enregistrer();
      msg('pseudo', '✓ Enregistré.', 'juste');
    });

    action('exporter', function () {
      el.querySelector('[data-zone="export"]').hidden = false;
      el.querySelector('#champ-export').value = MF.stockage.exporter();
      msg('export', '');
    });

    action('copier', function () {
      var zone = el.querySelector('#champ-export');
      function repli() {
        zone.focus(); zone.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        msg('export', ok ? '✓ Code copié.' : 'Sélectionnez le code, puis copiez-le.', ok ? 'juste' : null);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(zone.value).then(function () { msg('export', '✓ Code copié.', 'juste'); }, repli);
      } else {
        repli();
      }
    });

    action('importer', function () {
      var zoneConf = el.querySelector('[data-zone="confirmer-import"]');
      zoneConf.hidden = true;
      var r = MF.stockage.analyserCode(el.querySelector('#champ-import').value);
      if (!r.ok) { msg('import', '✗ ' + r.message, 'faux'); return; }
      msg('import', '');
      var nNouv = MF.progression.niveauPour(r.etat.points), nAct = MF.progression.niveauPour(etat().points);
      zoneConf.innerHTML = '<p>Ce code contient une progression de <b>niveau ' + nNouv.niveau + '</b> (' + ui.points(r.etat.points) + ')' +
        (r.etat.pseudo ? ', au nom de « ' + ui.esc(r.etat.pseudo) + ' »' : '') + '.</p>' +
        '<p>Elle remplacera la progression actuelle de ce téléphone (niveau ' + nAct.niveau + ', ' + ui.points(etat().points) + ').</p>' +
        '<button type="button" class="btn btn-bloc" data-conf="oui">Remplacer ma progression</button>' +
        '<button type="button" class="btn btn-secondaire btn-bloc" data-conf="non">Annuler</button>';
      zoneConf.hidden = false;
      zoneConf.querySelector('[data-conf="oui"]').addEventListener('click', function () {
        MF.stockage.remplacer(r.etat);
        zoneConf.hidden = true;
        el.querySelector('#champ-import').value = '';
        el.querySelector('#champ-pseudo').value = etat().pseudo;
        msg('import', '✓ Progression importée.', 'juste');
      });
      zoneConf.querySelector('[data-conf="non"]').addEventListener('click', function () {
        zoneConf.hidden = true; msg('import', 'Import annulé.');
      });
    });

    action('reinitialiser', function () { el.querySelector('[data-zone="confirmer-reset"]').hidden = false; msg('reset', ''); });
    action('reset-non', function () { el.querySelector('[data-zone="confirmer-reset"]').hidden = true; msg('reset', 'Rien n\'a été effacé.'); });
    action('reset-oui', function () {
      MF.stockage.reinitialiser();
      el.querySelector('[data-zone="confirmer-reset"]').hidden = true;
      el.querySelector('#champ-pseudo').value = '';
      msg('reset', '✓ Progression effacée.', 'juste');
    });
  }

  /* ---------- Mes badges ---------- */
  function ecranBadges(el) {
    MF.badges.nouveaux();
    var liste = MF.badges.liste();
    var h = '<div class="page"><p class="fil"><a href="#/accueil">‹ Accueil</a></p><h1>Mes badges</h1>' +
      '<p class="intro">' + liste.filter(function (x) { return x.obtenu; }).length + ' sur ' + liste.length + '. Chaque badge récompense ce que vous maîtrisez.</p><ul class="liste-badges">';
    liste.forEach(function (x) {
      var d = x.date ? x.date.split('-').reverse().join('.') : '';
      h += '<li class="carte badge' + (x.obtenu ? ' est-obtenu' : '') + '"><span class="badge-icone">' + MF.badges.icone(32) + '</span><span class="badge-corps">' +
        '<b>' + ui.esc(x.badge.nom) + '</b><span class="petit">' + ui.esc(x.badge.description) + '</span>' +
        '<span class="badge-etat">' + (x.obtenu ? '✓ Obtenu' + (d ? ' le ' + d : '') : 'Pas encore : ' + ui.esc(x.progression)) + '</span></span></li>';
    });
    el.innerHTML = h + '</ul></div>';
  }

  /* ---------- Aide ---------- */
  var PARTAGER_IOS = '<svg class="ico-inline" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M8 9H6v11h12V9h-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 3v11M8.5 6.5L12 3l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var MENU_ANDROID = '<svg class="ico-inline" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="19" r="1.8" fill="currentColor"/></svg>';

  function ecranAide(el) {
    var h = '<div class="page">' +
      '<h1>Aide</h1>' +
      '<details class="carte" open><summary>Comment fonctionne le jeu ?</summary>' +
      '<ul class="liste-puces">' +
      '<li>Chaque question juste du premier coup rapporte <b>10 points</b> ; au 2e essai, <b>5 points</b>. Vous ne perdez jamais de points.</li>' +
      '<li>Plusieurs réponses justes du premier coup à la suite : bonus de série (+2 à chaque fois, jusqu\'à +10 par partie).</li>' +
      '<li>Étoiles d\'une partie : ★ dès 50 % des points possibles, ★★ dès 75 %, ★★★ à 100 % (tout juste du premier coup).</li>' +
      '<li>La <b>maîtrise</b> d\'un objectif compte vos réponses justes du premier coup parmi les 10 dernières.</li>' +
      '<li><b>Révision du jour</b> : les questions ratées reviennent en priorité. Une question réussie du premier coup revient plus tard : après 1 jour, puis 3, 7 et 14 jours.</li>' +
      '<li><b>Missions</b> (Le grand rangement, Détective du Finder) : 100 points la première fois qu\'une mission est réussie ; ★★★ sans indice, ★★ avec un indice, ★ avec le dernier indice.</li>' +
      '<li><b>Badges</b> : 8 badges récompensent ce que vous maîtrisez (onglet Accueil, « Mes badges »).</li>' +
      '<li><b>Examen blanc</b> : il s\'ouvre quand chaque activité a été jouée une fois ; il se termine par un bilan et un conseil de révision.</li>' +
      '<li>Pas de chronomètre : prenez le temps de lire les explications.</li></ul></details>' +

      '<details class="carte"><summary>Où est enregistrée ma progression ?</summary>' +
      '<ul class="liste-puces">' +
      '<li>Uniquement <b>sur ce téléphone, dans ce navigateur</b>. Rien n\'est envoyé sur Internet.</li>' +
      '<li>Elle disparaît si vous effacez les données du site ou de l\'historique.</li>' +
      '<li>Sur iPhone, Safari peut effacer les données d\'un site que vous n\'avez pas ouvert pendant 7 jours d\'utilisation de Safari. <b>Ajoutez le site à l\'écran d\'accueil</b> pour éviter ce problème.</li>' +
      '<li>Sur iPhone, l\'icône de l\'écran d\'accueil garde sa propre progression, séparée de Safari : utilisez toujours l\'icône.</li>' +
      '<li>Pour changer de téléphone, utilisez le code de transfert (onglet <a href="#/profil">Profil</a>).</li></ul></details>' +

      '<details class="carte"><summary>Ajouter le site à l\'écran d\'accueil</summary>' +
      '<h3>iPhone (Safari)</h3><ol class="liste-etapes">' +
      '<li>Ouvrez le site dans Safari.</li>' +
      '<li>Touchez le bouton Partager ' + PARTAGER_IOS + ' (selon la version d\'iOS, il se trouve parfois dans le menu « ⋯ »).</li>' +
      '<li>Touchez « Sur l\'écran d\'accueil » (ou « Ajouter à l\'écran d\'accueil »).</li>' +
      '<li>Touchez « Ajouter ». Ouvrez ensuite toujours le site avec cette icône.</li></ol>' +
      '<h3>Android (Chrome)</h3><ol class="liste-etapes">' +
      '<li>Ouvrez le site dans Chrome.</li>' +
      '<li>Touchez le menu ' + MENU_ANDROID + ' en haut à droite.</li>' +
      '<li>Touchez « Ajouter à l\'écran d\'accueil » (ou « Installer l\'application »).</li>' +
      '<li>Confirmez. Ouvrez ensuite le site avec cette icône.</li></ol></details>' +

      '<details class="carte"><summary>Montrer mon bilan à l\'enseignant</summary>' +
      '<p>Ouvrez l\'onglet <a href="#/bilan">Mon bilan</a> et faites une capture d\'écran : tout tient sur un seul écran.</p></details>' +

      '<details class="carte"><summary>Confidentialité</summary>' +
      '<p>Ce site ne collecte aucune donnée : pas de compte, pas de statistiques, pas de publicité. Le prénom ou pseudo est facultatif et reste sur votre téléphone.</p></details>' +
      '<p class="version">Version : ' + ui.esc(window.TEXTES.version) + '</p></div>';
    el.innerHTML = h;
  }

  /* ---------- Routeur ---------- */
  var ROUTES = {
    'accueil': { f: ecranAccueil, titre: 'Accueil', nav: 'accueil' },
    'qcm': { f: function (el) { MF.qcm.ecranChoix(el); }, titre: 'Quiz express', nav: 'accueil' },
    'qcm/partie': { f: function (el) { MF.qcm.ecranPartie(el); }, titre: 'Quiz express', jeu: true },
    'qcm/resultat': { f: function (el) { MF.qcm.ecranResultat(el); }, titre: 'Résultat', nav: 'accueil' },
    'clavier': { f: function (el) { MF.clavier.ecranChoix(el); }, titre: 'Clavier secret', nav: 'accueil' },
    'clavier/partie': { f: function (el) { MF.clavier.ecranPartie(el); }, titre: 'Clavier secret', jeu: true },
    'clavier/resultat': { f: function (el) { MF.clavier.ecranResultat(el); }, titre: 'Résultat', nav: 'accueil' },
    'bureau': { f: function (el) { MF.bureau.ecranChoix(el); }, titre: 'Visite du Mac', nav: 'accueil' },
    'bureau/partie': { f: function (el) { MF.bureau.ecranPartie(el); }, titre: 'Visite du Mac', jeu: true },
    'bureau/resultat': { f: function (el) { MF.bureau.ecranResultat(el); }, titre: 'Résultat', nav: 'accueil' },
    'atelier': { f: function (el) { MF.atelier.ecranChoix(el); }, titre: 'Le grand rangement', nav: 'accueil' },
    'atelier/mission': { f: function (el) { MF.atelier.ecranMission(el); }, titre: 'Le grand rangement', jeu: true },
    'recherche': { f: function (el) { MF.recherche.ecranChoix(el); }, titre: 'Détective du Finder', nav: 'accueil' },
    'recherche/mission': { f: function (el) { MF.recherche.ecranMission(el); }, titre: 'Détective du Finder', jeu: true },
    'bilan': { f: ecranBilan, titre: 'Mon bilan', nav: 'bilan' },
    'profil': { f: ecranProfil, titre: 'Profil', nav: 'profil' },
    'aide': { f: ecranAide, titre: 'Aide', nav: 'aide' },
    'examen': { f: function (el) { MF.examen.ecranAccueil(el); }, titre: 'Examen blanc', nav: 'accueil' },
    'examen/bilan': { f: function (el) { MF.examen.ecranBilan(el); }, titre: 'Bilan de l\'examen blanc', nav: 'accueil' },
    'badges': { f: ecranBadges, titre: 'Mes badges', nav: 'accueil' }
  };

  function router() {
    var cle = location.hash.replace(/^#\/?/, '') || 'accueil';
    // Propriété propre uniquement : une ancre comme #/constructor ou #/__proto__ ne doit pas trouver
    // une propriété héritée d'Object (avant : page blanche et erreur).
    var r = Object.prototype.hasOwnProperty.call(ROUTES, cle) ? ROUTES[cle] : null;
    if (!r) { ui.remplacer('#/accueil'); return; }
    if (cle === 'qcm/partie' && !MF.qcm.aUnePartie()) { ui.remplacer('#/qcm'); return; }
    if (cle === 'qcm/resultat' && !MF.qcm.aUnResultat()) { ui.remplacer('#/qcm'); return; }
    if (cle === 'clavier/partie' && !MF.clavier.aUnePartie()) { ui.remplacer('#/clavier'); return; }
    if (cle === 'clavier/resultat' && !MF.clavier.aUnResultat()) { ui.remplacer('#/clavier'); return; }
    if (cle === 'bureau/partie' && !MF.bureau.aUnePartie()) { ui.remplacer('#/bureau'); return; }
    if (cle === 'bureau/resultat' && !MF.bureau.aUnResultat()) { ui.remplacer('#/bureau'); return; }
    if (cle === 'atelier/mission' && !MF.atelier.aUneMission()) { ui.remplacer('#/atelier'); return; }
    if (cle === 'examen/bilan' && !MF.examen.aUnBilan()) { ui.remplacer('#/examen'); return; }
    if (cle === 'recherche/mission' && !MF.recherche.aUneMission()) { ui.remplacer('#/recherche'); return; }

    var app = document.getElementById('app');
    document.body.classList.toggle('en-jeu', !!r.jeu);
    document.querySelectorAll('#nav a').forEach(function (a) {
      if (a.getAttribute('data-nav') === r.nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = r.titre + ' — Mission Finder';
    app.innerHTML = '';
    try {
      r.f(app);
    } catch (err) {
      // Écran impossible à afficher (donnée inattendue) : message clair plutôt qu'une page vide.
      if (window.console) console.error(err);
      app.innerHTML = '<div class="page"><h1>Écran indisponible</h1><div class="carte">' +
        '<p>Cet écran n\'a pas pu s\'afficher. Si le problème se répète, prévenez votre enseignant.</p>' +
        '<a class="btn btn-bloc" href="#/accueil">Revenir à l\'accueil</a></div></div>';
    }
    window.scrollTo(0, 0);
    var t = app.querySelector('h1');
    if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  }

  function majBandeau() {
    var b = document.getElementById('bandeau-stockage');
    b.textContent = window.TEXTES.stockageIndisponible;
    b.hidden = MF.stockage.estDisponible();
  }

  function demarrer() {
    MF.stockage.charger();
    majBandeau();
    MF.stockage.surChangementDisponibilite(majBandeau);
    window.addEventListener('hashchange', router);
    router();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
