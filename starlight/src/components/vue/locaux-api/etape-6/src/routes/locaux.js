import { Router } from 'express';
import { TYPES, locaux, trouverLocal } from '../donnees/locaux.js';
import { reservations } from '../donnees/reservations.js';
import { authentifier } from '../middleware/authentifier.js';
import { autoriser } from '../middleware/autoriser.js';

const router = Router();

// Vérifie un local reçu ; rend les anomalies par champ, vide si tout va bien.
function valider(donnees) {
  const erreurs = {};

  if (!/^[A-Z]-\d{4}$/.test(donnees.id ?? '')) {
    erreurs.id = "L'identifiant a la forme d'une lettre, d'un trait d'union et de quatre chiffres : B-1205.";
  }
  if (String(donnees.nom ?? '').trim() === '') {
    erreurs.nom = 'Le nom est obligatoire.';
  }
  if (!TYPES.includes(donnees.type)) {
    erreurs.type = `Le type doit être l'un de : ${TYPES.join(', ')}.`;
  }
  if (!Number.isInteger(donnees.capacite) || donnees.capacite < 1) {
    erreurs.capacite = "La capacité doit être un entier d'au moins 1.";
  }

  return erreurs;
}

// GET /api/locaux : la liste des locaux, ouverte à tous
router.get('/', (req, res) => {
  res.json(locaux);
});

// GET /api/locaux/:id : un local
router.get('/:id', (req, res) => {
  const local = trouverLocal(req.params.id);
  if (!local) {
    return res.status(404).json({ erreur: 'Local introuvable.' });
  }
  res.json(local);
});

// POST /api/locaux : ajouter un local (gestionnaire seulement)
router.post('/', authentifier, autoriser('gestionnaire'), (req, res) => {
  const corps = req.body ?? {};

  const erreurs = valider(corps);
  if (Object.keys(erreurs).length > 0) {
    return res.status(422).json({ erreurs });
  }
  if (trouverLocal(corps.id)) {
    return res.status(409).json({ erreur: 'Un local porte déjà cet identifiant.' });
  }

  const local = { id: corps.id, nom: corps.nom.trim(), type: corps.type, capacite: corps.capacite };
  locaux.push(local);

  res.status(201).location(`/api/locaux/${local.id}`).json(local);
});

// DELETE /api/locaux/:id : retirer un local, et ses réservations (gestionnaire seulement)
router.delete('/:id', authentifier, autoriser('gestionnaire'), (req, res) => {
  const position = locaux.findIndex((l) => l.id === req.params.id);
  if (position === -1) {
    return res.status(404).json({ erreur: 'Local introuvable.' });
  }
  const [local] = locaux.splice(position, 1);

  // On retire ses réservations, en partant de la fin pour ne pas sauter d'élément
  for (let i = reservations.length - 1; i >= 0; i--) {
    if (reservations[i].local === local.id) reservations.splice(i, 1);
  }
  res.sendStatus(204);
});

export default router;
