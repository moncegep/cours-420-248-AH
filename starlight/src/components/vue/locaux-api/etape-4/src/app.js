import express from 'express';
import locaux from './routes/locaux.js';
import reservations from './routes/reservations.js';
import comptes from './routes/comptes.js';
import auth from './routes/auth.js';

const app = express();

// Permet de lire un corps JSON dans req.body
app.use(express.json());

// Chaque ressource a son routeur
app.use('/api/locaux', locaux);
app.use('/api/reservations', reservations);
app.use('/api/comptes', comptes);
app.use('/api', auth);              // /api/connexion, /api/deconnexion, /api/moi

// Aucune route n'a répondu : 404 en JSON
app.use((req, res) => {
  res.status(404).json({ erreur: 'Ressource introuvable.' });
});

// Corps JSON illisible (400) ou erreur imprévue (500)
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erreur: "Le corps de la requête n'est pas du JSON valide." });
  }
  console.error(err);
  res.status(500).json({ erreur: 'Erreur interne du serveur.' });
});

export default app;
