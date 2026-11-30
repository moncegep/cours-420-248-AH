# API des locaux : les sept étapes

Chaque dossier est un projet complet, qui correspond à une étape de la page « Authentification et autorisation ».

| Dossier | Ce que le client présente |
| --- | --- |
| etape-1 | un matricule et une date de naissance |
| etape-2 | les mêmes, avec des tentatives limitées |
| etape-3 | un matricule et un mot de passe (haché sur le serveur) |
| etape-4 | un jeton opaque, obtenu à la connexion |
| etape-5 | un JWT |
| etape-6 | un JWT ; rôles et permissions |
| etape-7 | un JWT qui porte le rôle : l'API complète |

Dans un dossier : `npm install`, puis `npm run dev`. À partir de l'étape 5, copier d'abord `.env.exemple` en `.env` et y mettre un secret.
