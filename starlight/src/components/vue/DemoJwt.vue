<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import './demo.css'

// Le secret du serveur de démonstration. Un vrai secret ne quitte jamais le serveur.
const SECRET = 'secret-de-demonstration-du-serveur'

const entete = { alg: 'HS256', typ: 'JWT' }
const contenuEmis = { sub: '2254871', nom: 'Ana Tremblay', role: 'etudiant', exp: 1795000000 }

const role = ref('etudiant')          // le rôle écrit dans le jeton présenté
const resigner = ref(false)           // seul le serveur, qui connaît le secret, peut signer de nouveau
const signatureEmise = ref('')
const signatureAttendue = ref('')
const disponible = ref(true)

// base64url : du base64 sans +, / ni =, utilisable dans une adresse
function versBase64Url(octets) {
  let binaire = ''
  for (const o of octets) binaire += String.fromCharCode(o)
  return btoa(binaire).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function encoder(objet) {
  return versBase64Url(new TextEncoder().encode(JSON.stringify(objet)))
}

// HMAC-SHA256 du texte avec le secret, comme le fait le serveur
async function signer(texte) {
  const cle = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  )
  const signature = await crypto.subtle.sign('HMAC', cle, new TextEncoder().encode(texte))
  return versBase64Url(new Uint8Array(signature))
}

const partieEntete = encoder(entete)
const contenu = computed(() => ({ ...contenuEmis, role: role.value }))
const partieContenu = computed(() => encoder(contenu.value))

// La signature présentée : celle d'origine, ou une nouvelle si le serveur signe de nouveau
const signaturePresentee = computed(() => (resigner.value ? signatureAttendue.value : signatureEmise.value))
const valide = computed(() => signaturePresentee.value !== '' && signaturePresentee.value === signatureAttendue.value)

async function recalculer() {
  signatureAttendue.value = await signer(`${partieEntete}.${partieContenu.value}`)
}

onMounted(async () => {
  if (!globalThis.crypto?.subtle) {
    disponible.value = false      // page servie sans HTTPS : le navigateur n'offre pas ces fonctions
    return
  }
  signatureEmise.value = await signer(`${partieEntete}.${encoder(contenuEmis)}`)
  await recalculer()
})

watch(partieContenu, () => { if (disponible.value) recalculer() })
</script>

<template>
  <div class="demo not-content">
    <p v-if="!disponible" class="note">Cette démonstration demande une page servie en HTTPS, ou sur localhost.</p>
    <template v-else>
      <p class="jeton" aria-label="Le jeton">
        <span class="p1">{{ partieEntete }}</span>.<span class="p2">{{ partieContenu }}</span>.<span class="p3">{{ signaturePresentee }}</span>
      </p>
      <div class="parties">
        <div>
          <p class="p1"><strong>En-tête</strong></p>
          <pre>{{ JSON.stringify(entete, null, 2) }}</pre>
        </div>
        <div>
          <p class="p2"><strong>Contenu</strong></p>
          <pre>{{ JSON.stringify(contenu, null, 2) }}</pre>
        </div>
        <div>
          <p class="p3"><strong>Signature</strong></p>
          <pre>HMAC-SHA256(
  en-tête.contenu,
  secret
)</pre>
        </div>
      </div>
      <div class="ligne">
        <label>
          Rôle écrit dans le jeton
          <select v-model="role">
            <option value="etudiant">etudiant</option>
            <option value="enseignant">enseignant</option>
            <option value="gestionnaire">gestionnaire</option>
          </select>
        </label>
        <label><input v-model="resigner" type="checkbox" /> Signer de nouveau avec le secret</label>
      </div>
      <p v-if="valide" class="verdict valide">✔ Signature valide : le serveur accepte ce jeton, et croit son contenu.</p>
      <p v-else class="verdict invalide">✘ Signature invalide : le contenu ne correspond plus à la signature. Le serveur répond 401.</p>
    </template>
  </div>
</template>

<style scoped>
.jeton { font-family: var(--sl-font-mono, ui-monospace, monospace); font-size: .8rem; overflow-wrap: anywhere; line-height: 1.6; }
.p1 { color: #ea580c; }
.p2 { color: #8b5cf6; }
.p3 { color: #0891b2; }
.parties { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; width: 100%; }
@media (max-width: 640px) { .parties { grid-template-columns: 1fr; } }
pre { margin: 4px 0 0; font-size: .8rem; padding: 6px 10px; border-radius: 7px; background: var(--sl-color-gray-6, #f5f6f8); overflow-x: auto; }
.verdict { font-weight: 600; }
.valide { color: #2f9e5b; }
.invalide { color: #d9483b; }
</style>
