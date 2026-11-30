import { Router } from 'express';
import { trouverLocal } from '../donnees/locaux.js';
import { trouverMembre } from '../donnees/membres.js';
import { BLOCS, reservations, nouvelId } from '../donnees/reservations.js';
import { secondesDeBlocage, noterEchec, noterSucces } from '../tentatives.js';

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

// Qui fait la demande ? Rend le membre, ou null si on ne le reconnaît pas.
function identifier(corps) {
  const membre = trouverMembre(corps.matricule);
  // Un matricule désactivé par le collège n'ouvre plus rien.
  if (!membre || !membre.actif || membre.dateNaissance !== corps.dateNaissance) {
    return null;
  }
  return membre;
}

// POST /api/reservations : réserver un local
router.post('/', (req, res) => {
  const corps = req.body ?? {};

  // 1. Qui fait la demande ? Trop d'essais ratés : on ne vérifie même plus.
  const cle = String(corps.matricule ?? '');
  const attente = secondesDeBlocage(cle);
  if (attente > 0) {
    return res.status(429).set('Retry-After', String(attente))
      .json({ erreur: 'Trop de tentatives. Réessayez plus tard.' });
  }

  const membre = identifier(corps);
  if (!membre) {
    noterEchec(cle);
    return res.status(401).json({ erreur: 'Matricule ou date de naissance invalide.' });
  }
  noterSucces(cle);

  // 2. La demande est-elle correcte ?
  const erreurs = valider(corps);
  if (Object.keys(erreurs).length > 0) {
    return res.status(422).json({ erreurs });
  }

  // 3. Le local est-il libre ?
  const { local, date, bloc } = corps;
  const occupe = reservations.some((r) => r.local === local && r.date === date && r.bloc === bloc);
  if (occupe) {
    return res.status(409).json({ erreur: 'Ce local est déjà réservé pour ce bloc.' });
  }

  const reservation = { id: nouvelId(), local, date, bloc, matricule: membre.matricule };
  reservations.push(reservation);

  res.status(201).location(`/api/reservations/${reservation.id}`).json(reservation);
});

export default router;
