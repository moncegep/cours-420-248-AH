import { Router } from 'express';
import { trouverLocal } from '../donnees/locaux.js';
import { BLOCS, reservations, nouvelId } from '../donnees/reservations.js';
import { authentifier } from '../middleware/authentifier.js';
import { peutReserver, peutAnnuler, peutVoir } from '../permissions.js';

const router = Router();

// Vérifie une demande de réservation ; rend les anomalies par champ, vide si tout va bien.
function valider(donnees) {
  const erreurs = {};

  if (!trouverLocal(donnees.local)) {
    erreurs.local = "Ce local n'existe pas.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(donnees.date ?? '') || Number.isNaN(Date.parse(donnees.date))) {
    erreurs.date = 'La date doit avoir la forme AAAA-MM-JJ.';
  }
  if (!BLOCS.includes(donnees.bloc)) {
    erreurs.bloc = `Le bloc doit être l'un de : ${BLOCS.join(', ')}.`;
  }

  return erreurs;
}

// Toutes les routes des réservations exigent d'être connecté.
router.use(authentifier);

// GET /api/reservations : mes réservations, ou toutes pour un gestionnaire
router.get('/', (req, res) => {
  res.json(reservations.filter((r) => peutVoir(req.utilisateur, r)));
});

// POST /api/reservations : réserver un local
router.post('/', (req, res) => {
  const corps = req.body ?? {};

  // 1. La demande est-elle correcte ?
  const erreurs = valider(corps);
  if (Object.keys(erreurs).length > 0) {
    return res.status(422).json({ erreurs });
  }

  // 2. Cette personne a-t-elle le droit de réserver ce local ?
  const { local, date, bloc } = corps;
  if (!peutReserver(req.utilisateur, trouverLocal(local))) {
    return res.status(403).json({ erreur: "Les étudiants ne peuvent réserver que les salles d'étude." });
  }

  // 3. Le local est-il libre ?
  const occupe = reservations.some((r) => r.local === local && r.date === date && r.bloc === bloc);
  if (occupe) {
    return res.status(409).json({ erreur: 'Ce local est déjà réservé pour ce bloc.' });
  }

  const reservation = { id: nouvelId(), local, date, bloc, matricule: req.utilisateur.matricule };
  reservations.push(reservation);

  res.status(201).location(`/api/reservations/${reservation.id}`).json(reservation);
});

// DELETE /api/reservations/:id : annuler une réservation
router.delete('/:id', (req, res) => {
  const position = reservations.findIndex((r) => r.id === Number(req.params.id));
  if (position === -1) {
    return res.status(404).json({ erreur: 'Réservation introuvable.' });
  }
  if (!peutAnnuler(req.utilisateur, reservations[position])) {
    return res.status(403).json({ erreur: "Cette réservation n'est pas la vôtre." });
  }

  reservations.splice(position, 1);
  res.sendStatus(204);
});

export default router;
