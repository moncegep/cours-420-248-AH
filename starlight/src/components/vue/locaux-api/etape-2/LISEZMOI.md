# API des locaux : étape 2, des tentatives limitées

Cinq essais ratés bloquent un matricule pendant 15 minutes (429), et un matricule désactivé n'est plus accepté. Nouveau fichier : `src/tentatives.js`.

Les données sont gardées en mémoire : elles reviennent à leur état de départ à chaque redémarrage.

## Démarrer

    npm install
    npm run dev        # http://localhost:3000/api/locaux

## Membres de démonstration

| Matricule | Nom | Date de naissance | Rôle |
| --- | --- | --- | --- |
| 2254871 | Ana Tremblay | 2006-03-14 | etudiant |
| 2261390 | Karim Haddad | 2005-11-02 | etudiant |
| 2198456 | Léo Gagnon | 2004-07-29 | etudiant (inactif) |
| 0045120 | Sophie Nguyen | 1984-01-20 | enseignant |
| 0012877 | Marc Bouchard | 1979-09-05 | gestionnaire |
