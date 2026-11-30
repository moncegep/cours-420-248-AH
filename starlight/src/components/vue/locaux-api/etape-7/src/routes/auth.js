import { Router } from 'express';
import { authentifier } from '../middleware/authentifier.js';
import { verifierIdentifiants } from '../motsDePasse.js';
import { creerJeton } from '../jetons.js';
import { secondesDeBlocage, noterEchec, noterSucces } from '../tentatives.js';

const router = Router();

// POST /api/connexion : échanger un matricule et un mot de passe contre un jeton
router.post('/connexion', async (req, res) => {
  const { matricule, motDePasse } = req.body ?? {};

  // Trop d'essais ratés : on ne vérifie même plus.
  const cle = String(matricule ?? '');
  const attente = secondesDeBlocage(cle);
  if (attente > 0) {
    return res.status(429).set('Retry-After', String(attente))
      .json({ erreur: 'Trop de tentatives. Réessayez plus tard.' });
  }

  const membre = await verifierIdentifiants(matricule, motDePasse);
  if (!membre) {
    noterEchec(cle);
    return res.status(401).json({ erreur: 'Matricule ou mot de passe invalide.' });
  }
  noterSucces(cle);

  const jeton = creerJeton(membre);
  res.json({ jeton, utilisateur: { matricule: membre.matricule, nom: membre.nom, role: membre.role } });
});

// GET /api/moi : qui suis-je, d'après mon jeton ?
router.get('/moi', authentifier, (req, res) => {
  const { matricule, nom, role } = req.utilisateur;
  res.json({ matricule, nom, role });
});

export default router;
