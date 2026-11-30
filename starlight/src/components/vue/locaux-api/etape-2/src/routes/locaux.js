import { Router } from 'express';
import { locaux, trouverLocal } from '../donnees/locaux.js';

const router = Router();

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

export default router;
