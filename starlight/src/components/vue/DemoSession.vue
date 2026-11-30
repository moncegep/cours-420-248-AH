<script setup>
import { ref, computed } from 'vue'
import './demo.css'

// Les règles de la session, en minutes
const DUREE_MAX = 8 * 60
const INACTIVITE_MAX = 30
const DEBUT = 9 * 60            // la démonstration commence à 9 h

const maintenant = ref(DEBUT)
const session = ref(null)       // { creeLe, dernierAcces } ou null
const journal = ref([])

function heure(minutes) {
  const h = Math.floor(minutes / 60) % 24
  const m = minutes % 60
  return `${h} h ${String(m).padStart(2, '0')}`
}

function noter(texte) {
  journal.value.unshift(`${heure(maintenant.value)} · ${texte}`)
  journal.value = journal.value.slice(0, 5)
}

// Pourquoi la session ne vaut plus rien, ou '' si elle est valide
const raison = computed(() => {
  const s = session.value
  if (!s) return 'aucune session ouverte'
  if (maintenant.value - s.creeLe > DUREE_MAX) return 'durée maximale dépassée'
  if (maintenant.value - s.dernierAcces > INACTIVITE_MAX) return "trop longtemps sans activité"
  return ''
})

const finInactivite = computed(() => session.value && session.value.dernierAcces + INACTIVITE_MAX)
const finAbsolue = computed(() => session.value && session.value.creeLe + DUREE_MAX)

function seConnecter() {
  session.value = { creeLe: maintenant.value, dernierAcces: maintenant.value }
  noter('connexion : une session est ouverte')
}

function requete() {
  if (raison.value) {
    noter(`requête refusée (401) : ${raison.value}`)
    session.value = null
    return
  }
  session.value.dernierAcces = maintenant.value
  noter("requête acceptée : l'inactivité repart de zéro")
}

function seDeconnecter() {
  session.value = null
  noter('déconnexion : la session est fermée')
}

function avancer(minutes) {
  maintenant.value += minutes
}

function recommencer() {
  maintenant.value = DEBUT
  session.value = null
  journal.value = []
}
</script>

<template>
  <div class="demo not-content">
    <p>Il est <strong>{{ heure(maintenant) }}</strong>. Règles : 30 minutes d'inactivité au plus, 8 heures au plus après la connexion.</p>
    <div class="ligne">
      <button @click="seConnecter">Se connecter</button>
      <button @click="requete">Faire une requête</button>
      <button :disabled="!session" @click="seDeconnecter">Se déconnecter</button>
    </div>
    <div class="ligne">
      <span class="note">Laisser passer :</span>
      <button @click="avancer(10)">10 minutes</button>
      <button @click="avancer(25)">25 minutes</button>
      <button @click="avancer(60)">1 heure</button>
      <button @click="recommencer">Recommencer</button>
    </div>
    <div class="etat">
      <p>
        Session :
        <strong v-if="!session">aucune</strong>
        <strong v-else-if="raison" class="expiree">expirée ({{ raison }})</strong>
        <strong v-else class="valide">valide</strong>
      </p>
      <template v-if="session">
        <p>Ouverte à {{ heure(session.creeLe) }}, dernière requête à {{ heure(session.dernierAcces) }}.</p>
        <p>Expire à {{ heure(Math.min(finInactivite, finAbsolue)) }} sans nouvelle requête, et au plus tard à {{ heure(finAbsolue) }}.</p>
      </template>
    </div>
    <ul v-if="journal.length" class="journal">
      <li v-for="(ligne, i) in journal" :key="i">{{ ligne }}</li>
    </ul>
  </div>
</template>

<style scoped>
.etat { width: 100%; border-top: 1px dashed var(--sl-color-gray-5, #c9ced8); padding-top: 8px; display: grid; gap: 2px; }
.valide { color: #2f9e5b; }
.expiree { color: #d9483b; }
.journal { font-size: .85rem; color: var(--sl-color-gray-3, #667085); list-style: none; padding-left: 0 !important; }
</style>
