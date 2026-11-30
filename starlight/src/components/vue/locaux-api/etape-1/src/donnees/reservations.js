// Les réservations, gardées en mémoire.
// Une réservation occupe un local pendant un bloc de deux heures, un jour donné.

export const BLOCS = ['08:00', '10:00', '13:00', '15:00'];

export const reservations = [
  { id: 1, local: 'B-1205', date: '2026-11-23', bloc: '10:00', matricule: '2254871' },
  { id: 2, local: 'C-3120', date: '2026-11-23', bloc: '13:00', matricule: '0045120' },
];

let prochainId = 3;

/** Attribue un identifiant à une nouvelle réservation. */
export function nouvelId() {
  return prochainId++;
}
