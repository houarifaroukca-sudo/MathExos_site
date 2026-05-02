/**
 * MATHEXOS — script.js
 * Plateforme éducative de mathématiques pour le secondaire
 * --------------------------------------------------------
 * Organisation :
 *  1. Navigation entre sections
 *  2. Ouverture des exercices
 *  3. Vérification / correction générique
 *  4. Réinitialisation d'un exercice
 *  5. Gestion des scores (localStorage)
 *  6. Section Résultats
 *  7. Toast (notification légère)
 *  8. Init au chargement
 */

// ============================================================
// 0. IDENTIFICATION ÉLÈVE
// ============================================================

const ELEVE_KEY = 'mathexos_eleve';

/**
 * Récupère l'élève courant depuis le localStorage.
 * @returns {{prenom:string, nom:string, classe:string}|null}
 */
function getEleve() {
  try { return JSON.parse(localStorage.getItem(ELEVE_KEY)); }
  catch { return null; }
}

/**
 * Valide le formulaire d'identification et ferme la modale.
 * @param {Event} e
 */
function validerEleve(e) {
  e.preventDefault();
  const prenom = document.getElementById('input-prenom').value.trim();
  const nom    = document.getElementById('input-nom').value.trim();
  const classe = document.getElementById('input-classe').value.trim();

  if (!prenom || !nom || !classe) return;

  const eleve = { prenom, nom, classe };
  localStorage.setItem(ELEVE_KEY, JSON.stringify(eleve));
  fermerModale();
  afficherBadgeEleve(eleve);
  showToast(`Bienvenue ${prenom} ! Bonne chance 🌟`);
}

/**
 * Affiche le badge élève dans le header.
 * @param {{prenom:string, nom:string, classe:string}} eleve
 */
function afficherBadgeEleve(eleve) {
  const badge = document.getElementById('eleve-badge');
  const span  = document.getElementById('eleve-nom-header');
  if (span) span.textContent = `👤 ${eleve.prenom} ${eleve.nom} — ${eleve.classe}`;
  if (badge) badge.style.display = 'flex';
}

/**
 * Réinitialise l'identité (utile si plusieurs élèves sur le même PC).
 */
function changerEleve() {
  if (!confirm('Changer d\'élève ? Les scores actuels seront conservés.')) return;
  localStorage.removeItem(ELEVE_KEY);
  // Vider les champs
  ['input-prenom','input-nom','input-classe'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  ouvrirModale();
}

function ouvrirModale() {
  const m = document.getElementById('modale-eleve');
  if (m) m.classList.remove('hidden');
}

function fermerModale() {
  const m = document.getElementById('modale-eleve');
  if (m) m.classList.add('hidden');
}

// ============================================================
// 1. NAVIGATION
// ============================================================

/**
 * Affiche une section et masque les autres.
 * @param {string} id - identifiant de la section cible
 */
function showSection(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) target.classList.add('active');

  // Met à jour le lien de nav actif
  document.querySelectorAll('.nav-link').forEach(l => {
    l.classList.toggle('active', l.dataset.section === id);
  });

  // Si on affiche les résultats, on les régénère
  if (id === 'resultats') afficherResultats();
}

// Branchement des liens de navigation
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    showSection(link.dataset.section);
  });
});

// ============================================================
// 2. OUVERTURE D'UN EXERCICE
// ============================================================

/**
 * Ouvre un exercice spécifique dans la section exercices.
 * @param {number} num - numéro de l'exercice (1 à 6)
 */
function openExercice(num) {
  // Masquer tous les panneaux d'exercice
  document.querySelectorAll('.exercice-panel').forEach(p => p.style.display = 'none');

  // Afficher le bon
  const panel = document.getElementById(`exo${num}`);
  if (panel) panel.style.display = 'block';

  // Mettre le titre dans la barre de retour
  const titre = panel ? panel.querySelector('h2').textContent : '';
  const titreTop = document.getElementById('exercice-titre-top');
  if (titreTop) titreTop.textContent = titre;

  showSection('exercices');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ============================================================
// 3. VÉRIFICATION / CORRECTION
// ============================================================

/**
 * Normalise une valeur numérique saisie pour comparaison.
 * Remplace la virgule par un point, trimme les espaces.
 * @param {string} val
 * @returns {string}
 */
function normalise(val) {
  return val.replace(',', '.').trim();
}

/**
 * Compare la réponse élève à la bonne réponse.
 * Utilise une tolérance flottante pour les chiffres.
 * @param {string} eleve
 * @param {string} bonne
 * @returns {boolean}
 */
function estCorrect(eleve, bonne) {
  const e = normalise(eleve);
  const b = normalise(bonne);

  // Comparaison textuelle (pour <, >, =)
  if (isNaN(parseFloat(e)) || isNaN(parseFloat(b))) {
    return e === b;
  }

  // Comparaison numérique avec tolérance 0,01 %
  const ne = parseFloat(e);
  const nb = parseFloat(b);
  return Math.abs(ne - nb) <= Math.abs(nb) * 0.0001 + 0.0001;
}

/**
 * Vérifie tous les champs d'un exercice et affiche le score + corrections.
 * @param {number} num - numéro de l'exercice
 */
function verifierExo(num) {
  const form = document.getElementById(`form${num}`);
  if (!form) return;

  const champs = form.querySelectorAll('.answer');
  let score = 0;
  const feedbackLines = [];

  champs.forEach((champ, i) => {
    const bonneReponse = champ.dataset.answer;
    const valEleve = champ.tagName === 'SELECT' ? champ.value : champ.value;

    if (estCorrect(valEleve, bonneReponse)) {
      score++;
      champ.classList.remove('incorrect');
      champ.classList.add('correct');
      feedbackLines.push({ ok: true, msg: `Question ${i + 1} : ✅ Correct !` });
    } else {
      champ.classList.remove('correct');
      champ.classList.add('incorrect');
      // Affiche la bonne réponse si erreur
      const bonneAffich = bonneReponse.replace('.', ',');
      feedbackLines.push({
        ok: false,
        msg: `Question ${i + 1} : ❌ Incorrect — Bonne réponse : ${bonneAffich}`
      });
    }
  });

  const total = champs.length;
  afficherScore(num, score, total);
  afficherFeedback(num, feedbackLines);
  sauvegarderScore(num, score, total);
}

/**
 * Affiche le score d'un exercice avec une classe CSS selon le niveau.
 * @param {number} num
 * @param {number} score
 * @param {number} total
 */
function afficherScore(num, score, total) {
  const el = document.getElementById(`score${num}`);
  if (!el) return;

  const pct = total > 0 ? score / total : 0;
  let classe = 'mauvais';
  let emoji = '😕';

  if (pct === 1)       { classe = 'parfait'; emoji = '🌟'; }
  else if (pct >= 0.7) { classe = 'bien';    emoji = '👍'; }
  else if (pct >= 0.5) { classe = 'moyen';   emoji = '📖'; }

  el.className = `score-display ${classe}`;
  el.textContent = `${emoji} Score : ${score} / ${total}`;

  // Message motivant
  const messages = {
    parfait: ['Excellent travail ! 🎉', 'Parfait ! Tu maîtrises ce chapitre !', 'Bravo, score parfait ! 🌟'],
    bien:    ['Très bien ! Continue comme ça !', 'Bon travail ! Relis les erreurs.', 'C\'est bien ! Tu progresses ! 💪'],
    moyen:   ['Continue tes efforts ! 📚', 'Tu y arrives ! Relis tes formules.', 'Pas mal ! Encore un peu de pratique.'],
    mauvais: ['Ne te décourage pas ! Consulte l\'aide. 💡', 'Reprends les formules et réessaie !', 'L\'entraînement mène à la réussite ! 🚀']
  };
  const pool = messages[classe];
  const msg = pool[Math.floor(Math.random() * pool.length)];
  showToast(msg);
}

/**
 * Affiche les lignes de feedback sous un exercice.
 * @param {number} num
 * @param {Array<{ok:boolean, msg:string}>} lines
 */
function afficherFeedback(num, lines) {
  const el = document.getElementById(`feedback${num}`);
  if (!el) return;
  el.innerHTML = lines.map(l =>
    `<div class="fb-item ${l.ok ? 'ok' : 'err'}">${l.msg}</div>`
  ).join('');
}

// ============================================================
// 4. RÉINITIALISATION
// ============================================================

/**
 * Remet à zéro tous les champs et les affichages d'un exercice.
 * @param {number} num
 */
function resetExo(num) {
  const form = document.getElementById(`form${num}`);
  if (!form) return;

  // Réinitialiser les champs
  form.querySelectorAll('input.answer').forEach(input => {
    input.value = '';
    input.classList.remove('correct', 'incorrect');
  });
  form.querySelectorAll('select.answer').forEach(sel => {
    sel.value = '';
    sel.classList.remove('correct', 'incorrect');
  });

  // Effacer score et feedback
  const scoreEl = document.getElementById(`score${num}`);
  const feedEl  = document.getElementById(`feedback${num}`);
  if (scoreEl) { scoreEl.textContent = ''; scoreEl.className = 'score-display'; }
  if (feedEl)  feedEl.innerHTML = '';
}

// ============================================================
// GOOGLE SHEETS — URL du Web App Apps Script
// ➡️ Remplace cette URL par celle que tu obtiens après déploiement
// ============================================================
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzl0f18UHEOyVm_OxVRe9jVyuplXqfHiQiwcM-iNi9G1j_3a0v7QKSqT0IyyGNeaH0CaQ/exec';

/**
 * Envoie les résultats de l'élève vers Google Sheets.
 */
function envoyerResultats() {
  const eleve = getEleve();
  if (!eleve) {
    showToast('⚠️ Identifie-toi d\'abord !');
    return;
  }

  const scores = chargerScores();

  // Vérifie qu'au moins un exercice a été fait
  if (Object.keys(scores).length === 0) {
    showToast('⚠️ Fais au moins un exercice avant d\'envoyer !');
    return;
  }

  // Vérifie que l'URL est configurée
  if (APPS_SCRIPT_URL === 'COLLE_TON_URL_ICI') {
    afficherStatusEnvoi('config');
    return;
  }

  // Prépare les données
  const now = new Date();
  const date = now.toLocaleDateString('fr-FR') + ' ' + now.toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'});

  const formatScore = (key) => {
    if (scores[key]) return `${scores[key].score}/${scores[key].total}`;
    return 'Non fait';
  };

  // Calcul total global
  let totalScore = 0, totalMax = 0;
  Object.values(scores).forEach(s => { totalScore += s.score; totalMax += s.total; });

  // Prépare les données en paramètres URL (compatible no-cors GET)
  const params = new URLSearchParams({
    date:   date,
    prenom: eleve.prenom,
    nom:    eleve.nom,
    classe: eleve.classe,
    exo1:   formatScore('exo1'),
    exo2:   formatScore('exo2'),
    exo3:   formatScore('exo3'),
    exo4:   formatScore('exo4'),
    exo5:   formatScore('exo5'),
    exo6:   formatScore('exo6'),
    exo7:   formatScore('exo7'),
    exo8:   formatScore('exo8'),
    exo9:   formatScore('exo9'),
    total:  `${totalScore}/${totalMax}`
  });

  // Feedback visuel pendant l'envoi
  afficherStatusEnvoi('loading');

  fetch(APPS_SCRIPT_URL + '?' + params.toString(), {
    method: 'GET',
    mode: 'no-cors'
  })
  .then(() => {
    afficherStatusEnvoi('ok');
    showToast('✅ Résultats envoyés au professeur !', 4000);
  })
  .catch(() => {
    afficherStatusEnvoi('erreur');
    showToast('❌ Erreur d\'envoi. Vérifie ta connexion.');
  });
}

/**
 * Affiche un message de statut sous le bouton d'envoi.
 * @param {'loading'|'ok'|'erreur'|'config'} etat
 */
function afficherStatusEnvoi(etat) {
  const el = document.getElementById('send-status');
  if (!el) return;
  const messages = {
    loading: '⏳ Envoi en cours…',
    ok:      '✅ Résultats envoyés avec succès ! Ton professeur les a reçus.',
    erreur:  '❌ Échec de l\'envoi. Vérifie ta connexion internet.',
    config:  '⚙️ Le professeur doit d\'abord configurer le lien Google Sheets dans le fichier script.js.'
  };
  const classes = { loading: 'status-loading', ok: 'status-ok', erreur: 'status-err', config: 'status-err' };
  el.textContent = messages[etat];
  el.className = `send-status ${classes[etat]}`;
}

// ============================================================
// 5. SCORES — localStorage
// ============================================================

const STORAGE_KEY = 'mathexos_scores';

/**
 * Sauvegarde le score d'un exercice dans le localStorage.
 * @param {number} num
 * @param {number} score
 * @param {number} total
 */
function sauvegarderScore(num, score, total) {
  const scores = chargerScores();
  scores[`exo${num}`] = { score, total, date: new Date().toLocaleDateString('fr-FR') };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
}

/**
 * Charge les scores depuis le localStorage.
 * @returns {object}
 */
function chargerScores() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

/**
 * Efface tous les scores sauvegardés.
 */
function effacerScores() {
  if (confirm('Effacer tous les scores enregistrés ?')) {
    localStorage.removeItem(STORAGE_KEY);
    afficherResultats();
    showToast('Scores effacés.');
  }
}

// ============================================================
// 6. SECTION RÉSULTATS
// ============================================================

const NOMS_EXERCICES = {
  exo1: 'Conversions d\'aire',
  exo2: 'Comparer des aires',
  exo3: 'Aire et périmètre',
  exo4: 'Figure composée',
  exo5: 'Problème potager',
  exo6: 'Triangles & losanges',
  exo7: 'Figures avec conversions',
  exo8: 'Figures composées complexes',
  exo9: 'Problème périmètres égaux'
};

/**
 * Génère dynamiquement les cartes de résultats.
 */
function afficherResultats() {
  const grid = document.getElementById('resultats-grid');
  const globalEl = document.getElementById('score-global');
  const msgEl = document.getElementById('message-motivant');
  if (!grid) return;

  // Afficher l'identité de l'élève en tête
  const eleve = getEleve();
  let eleveHtml = '';
  if (eleve) {
    eleveHtml = `<div class="resultats-eleve">
      <span>👤</span>
      <div>
        <strong>${eleve.prenom} ${eleve.nom}</strong>
        <span class="resultats-classe">— Classe : ${eleve.classe}</span>
      </div>
    </div>`;
  }
  grid.insertAdjacentHTML('beforebegin', '');
  const eleveZone = document.getElementById('resultats-eleve-zone');
  if (eleveZone) eleveZone.innerHTML = eleveHtml;

  const scores = chargerScores();
  let totalScore = 0;
  let totalMax   = 0;
  let nbFait = 0;

  const html = Object.entries(NOMS_EXERCICES).map(([key, nom]) => {
    if (scores[key]) {
      const { score, total, date } = scores[key];
      totalScore += score;
      totalMax   += total;
      nbFait++;
      const pct   = total > 0 ? score / total : 0;
      const classe = pct === 1 ? 'parfait' : pct >= 0.7 ? 'bien' : pct >= 0.5 ? 'moyen' : 'mauvais';
      return `
        <div class="result-card">
          <h4>${nom}</h4>
          <div class="result-score ${classe}">${score}/${total}</div>
          <p style="font-size:.8rem;color:var(--text-muted);margin-top:.4rem">${date}</p>
        </div>`;
    } else {
      return `
        <div class="result-card">
          <h4>${nom}</h4>
          <div class="result-score vide">Non fait</div>
        </div>`;
    }
  }).join('');

  grid.innerHTML = html;

  // Score global
  if (nbFait > 0) {
    const pct = totalScore / totalMax;
    const classe = pct === 1 ? 'parfait' : pct >= 0.7 ? 'bien' : pct >= 0.5 ? 'moyen' : 'mauvais';
    globalEl.textContent = `Score global : ${totalScore} / ${totalMax}`;
    globalEl.className = `score-global`;

    // Message motivant global
    const messages = {
      parfait: '🌟 Excellent travail ! Tu maîtrises les aires !',
      bien:    '👍 Très bien ! Encore quelques révisions et tu seras parfait !',
      moyen:   '📖 Continue tes efforts ! Relis les formules dans la section Aide.',
      mauvais: '💪 Ne te décourage pas ! La pratique mène à la maîtrise !'
    };
    msgEl.textContent = messages[classe];
  } else {
    globalEl.textContent = 'Aucun exercice réalisé pour l\'instant.';
    msgEl.textContent = '👉 Lance-toi ! Commence par l\'exercice 1.';
  }
}

// ============================================================
// 7. TOAST
// ============================================================

let toastTimer = null;

/**
 * Affiche une notification légère en bas de l'écran.
 * @param {string} msg
 * @param {number} duree - durée en ms (défaut 2800)
 */
function showToast(msg, duree = 2800) {
  const toast = document.getElementById('toast');
  if (!toast) return;

  if (toastTimer) clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), duree);
}

// ============================================================
// 8. INIT
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  showSection('accueil');

  // Vérifier si un élève est déjà identifié
  const eleve = getEleve();
  if (eleve) {
    fermerModale();
    afficherBadgeEleve(eleve);
  } else {
    ouvrirModale();
    const badge = document.getElementById('eleve-badge');
    if (badge) badge.style.display = 'none';
  }
});
