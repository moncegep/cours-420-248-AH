// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import react from '@astrojs/react';
import mermaid from 'astro-mermaid';

import vue from '@astrojs/vue';

// https://astro.build/config
export default defineConfig({
    integrations: [mermaid(), starlight({
        title: "Programmation web 2",
        defaultLocale: "root",
        locales: {
            root: {
                label: 'Français',
                lang: 'fr',
            }
        },
        customCss: [
            './src/styles/custom.css',
            './src/styles/global.css',
        ],
        lastUpdated: true,
        sidebar: [
            {
                label: 'Notes de cours',
                items: [
                    { 
                        label: 'Développement côté serveur', 
                        items: [
                            { label: 'Introduction', slug: 'cours/01-introduction' },
                            { label: 'Programmation en PHP', slug: 'cours/02-prog-base-php' },
                            { label: 'Notions avancées de PHP', slug: 'cours/03-prog-avancee-php' },
                            { label: 'Page dynamique', slug: 'cours/03-page-dynamique' },
                            { label: 'Traitement de formulaire', slug: 'cours/04-formulaire' },
                            // { label: 'Superglobales', slug: 'cours/05-superglobals' },
                            { label: 'Session et base de données', slug: 'cours/05-preservation' },
                            { label: 'Programmation orienté objet en PHP ', slug: 'cours/06-poo-1' },
                            { label: 'POO avancée en PHP ', slug: 'cours/06-poo-2' },
                            { label: "Conception d'API", slug: 'cours/07-api' }
                        ] 
                    },
                    { 
                        label: 'Développement côté client', 
                        items: [
                            { label: "Développement coté client", slug: 'cours/08-dev-frontend' },
                            { label: "Introduction à Vue.js", slug: 'cours/10-vue-intro' },
                            { label: "Structurer une application Vue.js", slug: 'cours/11-vue-composant' },
                            { label: "Navigation et formulaires avec Vue.js", slug: 'cours/12-vue-nav-form' },
                            // { label: "Révision", slug: 'cours/09-revision' },
                            // { label: 'MVC', slug: 'cours/10-mvc' },
                            // { label: 'MVC', slug: 'cours/10-mvc' },
                        ] 
                    },
                    { 
                        label: 'Authentification & Autorisation', 
                        items: [
                            { label: "Authentification", slug: 'cours/13-authentification' },
                            // { label: "Autorisation", slug: 'cours/14-autorisation' },
                            // { label: "Révision", slug: 'cours/09-revision' },
                            // { label: 'MVC', slug: 'cours/10-mvc' },
                            // { label: 'MVC', slug: 'cours/10-mvc' },
                        ] 
                    },
                ]
            },
            {
                label: 'Exercices',
                items: [
                    { label: 'Premiers pas avec PHP', slug: 'exercices/01-introduction' },
                    { label: 'Les fonctions en PHP', slug: 'exercices/02-fonctions' },
                    { label: 'Création de site web en PHP', slug: 'exercices/03-navigation' },
                    { label: 'Utilisation de formulaires', slug: 'exercices/04-formulaires' },
                    { label: 'Session et accès BD en PHP ', slug: 'exercices/05-donnees' },
                    // { label: 'Construire avec Vue.js ', slug: 'exercices/07-vue' },
                ]
            },
            {
                label: 'Travaux',
                items: [
                    { label: "TP1 - Outil Dex", slug: 'tps/01-outil-dex' },
                    { label: "TP2 - Application Dex", slug: 'tps/02-app-dex' },
                    { label: "Projet intégrateur", slug: 'tps/projet-integrateur' },
                ]
            },
            {
                label: 'Examens',
                items: [
                    { label: "Formatif - Examen final", slug: 'exams/formatif-final' },
                ]
            },
            {
                label: 'Guides',
                items: [{
                    autogenerate: { directory: 'guides' },
                }]
            },
            {
                label: 'Reference',
                items: [{
                    autogenerate: { directory: 'reference' },
                }]
            },
        ],
		}), react(), vue()]
});