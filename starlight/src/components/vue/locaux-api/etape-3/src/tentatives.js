// Limite le nombre d'essais ratés pour un même matricule.
// Après MAX_ECHECS échecs, le matricule est bloqué pendant DUREE_BLOCAGE.

const MAX_ECHECS = 5;
const DUREE_BLOCAGE = 15 * 60 * 1000;   // 15 minutes, en millisecondes

// matricule → { echecs, bloqueJusqua }
const suivi = new Map();

/** Le nombre de secondes de blocage restantes pour ce matricule, ou 0 s'il n'est pas bloqué. */
export function secondesDeBlocage(matricule) {
  const etat = suivi.get(matricule);
  if (!etat || !etat.bloqueJusqua) return 0;

  const restant = etat.bloqueJusqua - Date.now();
  if (restant <= 0) {
    suivi.delete(matricule);          // le blocage est terminé : on repart de zéro
    return 0;
  }
  return Math.ceil(restant / 1000);
}

/** Note un essai raté ; bloque le matricule au dernier essai permis. */
export function noterEchec(matricule) {
  const etat = suivi.get(matricule) ?? { echecs: 0, bloqueJusqua: null };
  etat.echecs++;
  if (etat.echecs >= MAX_ECHECS) {
    etat.bloqueJusqua = Date.now() + DUREE_BLOCAGE;
  }
  suivi.set(matricule, etat);
}

/** Un essai réussi efface les échecs précédents. */
export function noterSucces(matricule) {
  suivi.delete(matricule);
}
