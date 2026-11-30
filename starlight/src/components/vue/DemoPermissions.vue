<script setup>
import { ref, computed } from 'vue'
import './demo.css'

const personnes = [
  { cle: 'anonyme', nom: 'Sans jeton', role: null },
  { cle: 'ana', nom: 'Ana', role: 'etudiant' },
  { cle: 'sophie', nom: 'Sophie', role: 'enseignant' },
  { cle: 'marc', nom: 'Marc', role: 'gestionnaire' },
]

// Chaque action dit si elle exige une connexion, puis qui a la permission.
const actions = [
  { cle: 'voir', libelle: 'Voir les locaux', route: 'GET /api/locaux', connexion: false, succes: 200,
    permis: () => true },
  { cle: 'etude', libelle: "Réserver une salle d'étude", route: 'POST /api/reservations', connexion: true, succes: 201,
    permis: () => true },
  { cle: 'labo', libelle: 'Réserver un laboratoire', route: 'POST /api/reservations', connexion: true, succes: 201,
    permis: (role) => role !== 'etudiant',
    refus: "peutReserver : un étudiant ne réserve que les salles d'étude." },
  { cle: 'annulerAna', libelle: "Annuler la réservation d'Ana", route: 'DELETE /api/reservations/1', connexion: true, succes: 204,
    permis: (role, cle) => role === 'gestionnaire' || cle === 'ana',
    refus: "peutAnnuler : cette réservation n'est pas la sienne." },
  { cle: 'ajouter', libelle: 'Ajouter un local', route: 'POST /api/locaux', connexion: true, succes: 201,
    permis: (role) => role === 'gestionnaire',
    refus: "autoriser('gestionnaire') : ce rôle n'a pas la permission." },
]

function statut(action, personne) {
  if (!action.connexion) return action.succes
  if (!personne.role) return 401
  return action.permis(personne.role, personne.cle) ? action.succes : 403
}

// La case choisie, désignée par les clés de son action et de sa personne
const choix = ref({ action: 'labo', personne: 'ana' })

const actionChoisie = computed(() => actions.find((a) => a.cle === choix.value.action))
const personneChoisie = computed(() => personnes.find((p) => p.cle === choix.value.personne))

const explication = computed(() => {
  const action = actionChoisie.value
  const personne = personneChoisie.value
  const code = statut(action, personne)
  if (code === 401) return 'authentifier arrête la requête : aucun jeton valide. Le serveur ne sait pas qui demande.'
  if (code === 403) return `Le serveur sait qui demande (${personne.nom}, ${personne.role}), mais refuse. ${action.refus}`
  if (!action.connexion) return 'Route publique : aucune vérification.'
  return `authentifier reconnaît ${personne.nom} (${personne.role}), et la permission est accordée.`
})
</script>

<template>
  <div class="demo not-content">
    <table>
      <thead>
        <tr>
          <th scope="col">Action</th>
          <th v-for="p in personnes" :key="p.cle" scope="col">
            {{ p.nom }}<br /><small>{{ p.role ?? 'non connecté' }}</small>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="a in actions" :key="a.cle">
          <th scope="row">{{ a.libelle }}<br /><small><code>{{ a.route }}</code></small></th>
          <td v-for="p in personnes" :key="p.cle">
            <button
              :class="[`s${statut(a, p)}`, { actif: choix.action === a.cle && choix.personne === p.cle }]"
              :aria-label="`${a.libelle}, ${p.nom} : ${statut(a, p)}`"
              :aria-pressed="choix.action === a.cle && choix.personne === p.cle"
              @click="choix = { action: a.cle, personne: p.cle }"
            >{{ statut(a, p) }}</button>
          </td>
        </tr>
      </tbody>
    </table>
    <p>
      <strong>{{ actionChoisie.libelle }}, {{ personneChoisie.nom }} : {{ statut(actionChoisie, personneChoisie) }}.</strong>
      {{ explication }}
    </p>
  </div>
</template>

<style scoped>
table { border-collapse: collapse; width: 100%; font-size: .9rem; }
th, td { padding: 5px 8px; border-bottom: 1px solid var(--sl-color-gray-5, #d7dce6); text-align: center; vertical-align: middle; }
th[scope='row'], thead th:first-child { text-align: left; font-weight: 600; }
small { font-weight: 400; color: var(--sl-color-gray-3, #667085); }
td button { min-width: 3.2rem; font-variant-numeric: tabular-nums; }
td button.s200, td button.s201, td button.s204 { border-color: #2f9e5b; }
td button.s401 { border-color: #d9a400; border-style: dashed; }
td button.s403 { border-color: #d9483b; border-style: dotted; border-width: 2px; }
td button.actif { outline: 3px solid var(--sl-color-accent, #4f46e5); outline-offset: 2px; background: var(--sl-color-gray-6, #f5f6f8); color: inherit; }
</style>
