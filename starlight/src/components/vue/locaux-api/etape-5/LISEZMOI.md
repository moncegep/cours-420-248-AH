# API des locaux : étape 5, des JWT

Le jeton opaque devient un JWT signé, valide une heure ; le serveur ne garde plus de sessions. Nouveaux fichiers : `src/config.js`, `src/jetons.js`, `.env.exemple` ; `src/sessions.js` disparaît.

Les données sont gardées en mémoire : elles reviennent à leur état de départ à chaque redémarrage.

## Démarrer

    npm install
    cp .env.exemple .env      # puis y mettre un secret (voir le fichier)
    npm run dev               # http://localhost:3000/api/locaux

## Membres de démonstration

| Matricule | Nom | Date de naissance | Rôle | Mot de passe |
| --- | --- | --- | --- | --- |
| 2254871 | Ana Tremblay | 2006-03-14 | etudiant | quatre-pommes-vertes |
| 2261390 | Karim Haddad | 2005-11-02 | etudiant | aucun compte : à créer avec `POST /api/comptes` |
| 2198456 | Léo Gagnon | 2004-07-29 | etudiant (inactif) | aucun compte |
| 0045120 | Sophie Nguyen | 1984-01-20 | enseignant | tableau-blanc-craie |
| 0012877 | Marc Bouchard | 1979-09-05 | gestionnaire | trousseau-de-cles |

Ces mots de passe ne servent qu'à la démonstration.
