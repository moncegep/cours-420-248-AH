import { Router } from 'express';
import { trouverMembre } from '../donnees/membres.js';
import { comptes, trouverCompte } from '../donnees/comptes.js';
import { hacher } from '../motsDePasse.js';
import { secondesDeBlocage, noterEchec, noterSucces } from '../tentatives.js';

const router = Router();

// Vérifie un mot de passe choisi ; rend un message d'erreur, ou null.
function validerMotDePasse(motDePasse) {
  if (typeof motDePasse !== 'string' || motDePasse.length < 8) {
    return 'Le mot de passe doit compter au moins 8 caractères.';
  }
  // bcrypt ne tient compte que des 72 premiers octets.
  if (Buffer.byteLength(motDePasse) > 72) {
    return 'Le mot de passe est trop long.';
  }
  return null;
}

// POST /api/comptes : créer son compte, c'est-à-dire choisir son mot de passe
router.post('/', async (req, res) => {
  const { matricule, dateNaissance, motDePasse } = req.body ?? {};

  // 1. Seul un membre actif du collège peut créer un compte, et il le prouve avec sa date de naissance.
  const cle = String(matricule ?? '');
  const attente = secondesDeBlocage(cle);
  if (attente > 0) {
    return res.status(429).set('Retry-After', String(attente))
      .json({ erreur: 'Trop de tentatives. Réessayez plus tard.' });
  }

  const membre = trouverMembre(matricule);
  if (!membre || !membre.actif || membre.dateNaissance !== dateNaissance) {
    noterEchec(cle);
    return res.status(401).json({ erreur: 'Matricule ou date de naissance invalide.' });
  }
  noterSucces(cle);

  // 2. Un seul compte par membre
  if (trouverCompte(matricule)) {
    return res.status(409).json({ erreur: 'Ce membre a déjà un compte.' });
  }

  // 3. Le mot de passe choisi est-il acceptable ?
  const probleme = validerMotDePasse(motDePasse);
  if (probleme) {
    return res.status(422).json({ erreurs: { motDePasse: probleme } });
  }

  // 4. On ne conserve que l'empreinte du mot de passe.
  comptes.push({ matricule, motDePasseHache: await hacher(motDePasse) });

  res.status(201).json({ matricule: membre.matricule, nom: membre.nom });
});

export default router;
