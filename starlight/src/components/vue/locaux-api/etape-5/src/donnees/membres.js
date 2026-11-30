// Le registre des membres du collège, gardé en mémoire.
// C'est le collège qui attribue les matricules : personne ne choisit le sien.

export const membres = [
  { matricule: '2254871', nom: 'Ana Tremblay',   dateNaissance: '2006-03-14', role: 'etudiant',     actif: true },
  { matricule: '2261390', nom: 'Karim Haddad',   dateNaissance: '2005-11-02', role: 'etudiant',     actif: true },
  { matricule: '2198456', nom: 'Léo Gagnon',     dateNaissance: '2004-07-29', role: 'etudiant',     actif: false },
  { matricule: '0045120', nom: 'Sophie Nguyen',  dateNaissance: '1984-01-20', role: 'enseignant',   actif: true },
  { matricule: '0012877', nom: 'Marc Bouchard',  dateNaissance: '1979-09-05', role: 'gestionnaire', actif: true },
];

/** Retrouve un membre par son matricule, ou undefined. */
export function trouverMembre(matricule) {
  return membres.find((m) => m.matricule === matricule);
}
