// Les règles qui dépendent à la fois de la personne et de la ressource visée.
// Les réunir ici permet de les lire, et de les changer, à un seul endroit.

/** Un étudiant ne réserve que les salles d'étude ; les autres rôles réservent tout local. */
export function peutReserver(utilisateur, local) {
  return utilisateur.role !== 'etudiant' || local.type === 'etude';
}

/** On annule sa propre réservation ; un gestionnaire peut annuler celle de n'importe qui. */
export function peutAnnuler(utilisateur, reservation) {
  return utilisateur.role === 'gestionnaire' || reservation.matricule === utilisateur.matricule;
}

/** Un gestionnaire voit toutes les réservations ; les autres, seulement les leurs. */
export function peutVoir(utilisateur, reservation) {
  return utilisateur.role === 'gestionnaire' || reservation.matricule === utilisateur.matricule;
}
