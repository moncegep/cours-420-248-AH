<script setup>
import { ref, computed } from 'vue'
import './demo.css'

const alphabets = [
  { taille: 10, libelle: 'chiffres (10 symboles)' },
  { taille: 16, libelle: 'hexadécimal (16 symboles)' },
  { taille: 36, libelle: 'lettres minuscules et chiffres (36)' },
  { taille: 62, libelle: 'lettres et chiffres (62)' },
]

const rythmes = [
  { parSeconde: 1000, libelle: 'aucune limite : 1000 essais par seconde' },
  { parSeconde: 5 / 900, libelle: 'limite : 5 essais par 15 minutes' },
]

const taille = ref(10)
const longueur = ref(7)
const rythme = ref(1000)

function choisir(t, l) {
  taille.value = t
  longueur.value = l
}

// Les nombres deviennent vite énormes : on calcule avec leur logarithme en base 10.
const logPossibilites = computed(() => longueur.value * Math.log10(taille.value))

// En moyenne, on trouve après avoir essayé la moitié des possibilités.
const logSecondes = computed(() => logPossibilites.value - Math.log10(2) - Math.log10(rythme.value))

function ecrireNombre(log) {
  if (log < 15) return Math.round(10 ** log).toLocaleString('fr-CA')
  return `environ 10 puissance ${Math.round(log)}`
}

const unites = [
  { secondes: 1, nom: 'seconde' },
  { secondes: 60, nom: 'minute' },
  { secondes: 3600, nom: 'heure' },
  { secondes: 86400, nom: 'jour' },
  { secondes: 31557600, nom: 'an' },
]

function ecrireDuree(log) {
  const AGE_UNIVERS = Math.log10(13.8e9 * 31557600)
  if (log > AGE_UNIVERS) return "plus que l'âge de l'Univers"
  const secondes = 10 ** log
  if (secondes < 1) return "moins d'une seconde"
  let unite = unites[0]
  for (const u of unites) {
    if (secondes >= u.secondes) unite = u
  }
  const valeur = secondes / unite.secondes
  const arrondi = valeur >= 100 ? Math.round(valeur) : Math.round(valeur * 10) / 10
  const pluriel = arrondi >= 2 ? 's' : ''
  return `environ ${arrondi.toLocaleString('fr-CA')} ${unite.nom}${pluriel}`
}
</script>

<template>
  <div class="demo not-content">
    <div class="ligne">
      <span class="note">Exemples :</span>
      <button :class="{ actif: taille === 10 && longueur === 4 }" @click="choisir(10, 4)">NIP de 4 chiffres</button>
      <button :class="{ actif: taille === 10 && longueur === 7 }" @click="choisir(10, 7)">Matricule de 7 chiffres</button>
      <button :class="{ actif: taille === 36 && longueur === 8 }" @click="choisir(36, 8)">Code de 8 caractères</button>
      <button :class="{ actif: taille === 16 && longueur === 64 }" @click="choisir(16, 64)">Jeton de 64 caractères</button>
    </div>
    <div class="ligne">
      <label>
        Symboles
        <select v-model.number="taille">
          <option v-for="a in alphabets" :key="a.taille" :value="a.taille">{{ a.libelle }}</option>
        </select>
      </label>
      <label>
        Longueur
        <input v-model.number="longueur" type="range" min="1" max="64" />
        <strong class="valeur">{{ longueur }}</strong>
      </label>
    </div>
    <div class="ligne">
      <label>
        Rythme des essais
        <select v-model.number="rythme">
          <option v-for="r in rythmes" :key="r.parSeconde" :value="r.parSeconde">{{ r.libelle }}</option>
        </select>
      </label>
    </div>
    <div class="resultat">
      <p>Valeurs possibles : <strong>{{ ecrireNombre(logPossibilites) }}</strong></p>
      <p>Temps moyen pour tomber sur la bonne : <strong>{{ ecrireDuree(logSecondes) }}</strong></p>
    </div>
  </div>
</template>

<style scoped>
.valeur { min-width: 2ch; text-align: right; }
.resultat { width: 100%; border-top: 1px dashed var(--sl-color-gray-5, #c9ced8); padding-top: 8px; display: grid; gap: 2px; }
</style>
