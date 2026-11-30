# API des locaux : étape 1, les identifiants

`POST /api/reservations` reconnaît un membre à son matricule et à sa date de naissance, envoyés dans le corps de la requête.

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
