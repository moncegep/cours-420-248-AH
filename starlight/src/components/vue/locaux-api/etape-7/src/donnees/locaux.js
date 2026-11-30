// Les locaux du collège qu'on peut réserver, gardés en mémoire.

export const TYPES = ['etude', 'classe', 'laboratoire'];

export const locaux = [
  { id: 'B-1205', nom: "Salle d'étude B-1205",            type: 'etude',       capacite: 6 },
  { id: 'B-1207', nom: "Salle d'étude B-1207",            type: 'etude',       capacite: 4 },
  { id: 'A-2410', nom: 'Classe A-2410',                   type: 'classe',      capacite: 36 },
  { id: 'C-3120', nom: 'Laboratoire informatique C-3120', type: 'laboratoire', capacite: 28 },
];

/** Retrouve un local par son identifiant, ou undefined. */
export function trouverLocal(id) {
  return locaux.find((l) => l.id === id);
}
