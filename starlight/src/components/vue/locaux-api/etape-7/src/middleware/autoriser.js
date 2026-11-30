/**
 * Fabrique un middleware qui ne laisse passer que certains rôles.
 * Il se place après authentifier, qui remplit req.utilisateur.
 *
 *   router.post('/', authentifier, autoriser('gestionnaire'), (req, res) => { … })
 */
export function autoriser(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.utilisateur.role)) {
      return res.status(403).json({ erreur: "Vous n'avez pas la permission de faire cette action." });
    }
    next();
  };
}
