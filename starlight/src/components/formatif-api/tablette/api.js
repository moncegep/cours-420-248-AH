/* Faux serveur du Café Belle-Rive.
   Ce module imite l'API du café : chaque fonction est asynchrone, répond après un court délai
   et renvoie une copie des données, comme le ferait un vrai serveur appelé avec Axios.
   Les données vivent en mémoire : elles reviennent à leur état de départ quand la page est rechargée.

   Utilisation :
     import { getOrders, updateOrderStatus } from './api.js';
     const orders = await getOrders();
     await updateOrderStatus(42, 'preparing', 'Karim');

   En cas de demande invalide, la promesse est rejetée avec une ApiError (status, message). */

const DELAY = 350; // millisecondes

export const EMPLOYEES = ['Karim', 'Lucie', 'Amira'];
export const STATUSES = ['received', 'preparing', 'ready', 'picked_up'];

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const SEED_MENU = [
  { id: 1, name: 'Café filtre', kind: 'drink', price: 2.25, onTodayMenu: true, available: true },
  { id: 2, name: 'Latte', kind: 'drink', price: 4.25, onTodayMenu: true, available: true },
  { id: 3, name: 'Cappuccino', kind: 'drink', price: 4, onTodayMenu: true, available: true },
  { id: 4, name: 'Thé', kind: 'drink', price: 2.5, onTodayMenu: true, available: true },
  { id: 5, name: 'Croissant', kind: 'food', price: 2.75, onTodayMenu: true, available: false },
  { id: 6, name: 'Muffin', kind: 'food', price: 3, onTodayMenu: true, available: true },
  { id: 7, name: 'Sandwich jambon-fromage', kind: 'food', price: 7.5, onTodayMenu: true, available: true },
  { id: 8, name: 'Soupe du jour', kind: 'food', price: 4.5, onTodayMenu: false, available: true },
];
const SEED_ORDERS = [
  { id: 40, customer: 'Hugo', items: [{ name: 'Café filtre', quantity: 2 }], status: 'picked_up', preparedBy: 'Amira', pickupTime: null, pickupCode: 'D4XV' },
  { id: 41, customer: 'Maya', items: [{ name: 'Latte', quantity: 1 }, { name: 'Muffin', quantity: 1 }], status: 'ready', preparedBy: 'Karim', pickupTime: null, pickupCode: 'K7M2' },
  { id: 42, customer: 'Jade', items: [{ name: 'Cappuccino', quantity: 1 }], status: 'received', preparedBy: null, pickupTime: '11 h 50', pickupCode: 'P3WX' },
  { id: 43, customer: 'Noah', items: [{ name: 'Café filtre', quantity: 1 }], status: 'preparing', preparedBy: 'Lucie', pickupTime: null, pickupCode: 'H9DA' },
  { id: 44, customer: 'Inès', items: [{ name: 'Thé', quantity: 1 }, { name: 'Sandwich jambon-fromage', quantity: 1 }], status: 'received', preparedBy: null, pickupTime: null, pickupCode: 'T4LE' },
];
/* commandes ajoutées, à tour de rôle, par simulateCustomerOrder() */
const SAMPLE_ORDERS = [
  { customer: 'Félix', items: [{ name: 'Latte', quantity: 1 }, { name: 'Muffin', quantity: 1 }], pickupTime: null, pickupCode: 'R8QY' },
  { customer: 'Léa', items: [{ name: 'Thé', quantity: 1 }], pickupTime: null, pickupCode: 'M2CF' },
  { customer: 'Samuel', items: [{ name: 'Cappuccino', quantity: 2 }], pickupTime: '12 h 15', pickupCode: 'W5JK' },
  { customer: 'Thomas', items: [{ name: 'Sandwich jambon-fromage', quantity: 1 }, { name: 'Café filtre', quantity: 1 }], pickupTime: null, pickupCode: 'B6ZN' },
];

let menu, orders, nextItemId, nextOrderId, sampleIndex;
function seed() {
  menu = structuredClone(SEED_MENU);
  orders = structuredClone(SEED_ORDERS);
  nextItemId = 9;
  nextOrderId = 45;
  sampleIndex = 0;
}
seed();

const respond = (value) => new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), DELAY));
const refuse = (status, message) => new Promise((resolve, reject) => setTimeout(() => reject(new ApiError(status, message)), DELAY));

/* ---------- menu ---------- */

/** Tous les articles, y compris ceux qui ne sont pas au menu aujourd'hui. */
export function getMenu() {
  return respond(menu);
}

/** Ajoute un article. item : { name, kind, price }, où kind vaut 'drink' ou 'food'. Renvoie l'article créé. */
export function addMenuItem(item) {
  const name = String(item?.name ?? '').trim();
  const price = Number(item?.price);
  if (!name) return refuse(400, "Le nom de l'article est requis.");
  if (item.kind !== 'drink' && item.kind !== 'food') return refuse(400, "Le type doit être 'drink' ou 'food'.");
  if (!Number.isFinite(price) || price <= 0) return refuse(400, 'Le prix doit être un nombre positif.');
  if (menu.some((m) => m.name.toLowerCase() === name.toLowerCase())) return refuse(409, 'Cet article existe déjà.');
  const created = { id: nextItemId++, name, kind: item.kind, price, onTodayMenu: true, available: true };
  menu.push(created);
  return respond(created);
}

/** Modifie un article. changes : { available } ou { onTodayMenu }, ou les deux. Renvoie l'article mis à jour. */
export function updateMenuItem(id, changes) {
  const found = menu.find((m) => m.id === id);
  if (!found) return refuse(404, 'Article introuvable.');
  for (const field of ['available', 'onTodayMenu']) {
    if (field in (changes ?? {})) {
      if (typeof changes[field] !== 'boolean') return refuse(400, `Le champ ${field} doit être un booléen.`);
      found[field] = changes[field];
    }
  }
  return respond(found);
}

/* ---------- commandes ---------- */

/** Toutes les commandes du jour, quel que soit leur statut : received, preparing, ready ou picked_up. */
export function getOrders() {
  return respond(orders);
}

/** Fait avancer une commande : de received à preparing, puis de preparing à ready.
    employee : le prénom de l'employé qui agit. Renvoie la commande mise à jour. */
export function updateOrderStatus(id, status, employee) {
  const found = orders.find((o) => o.id === id);
  if (!found) return refuse(404, 'Commande introuvable.');
  if (!EMPLOYEES.includes(employee)) return refuse(400, 'Employé inconnu.');
  const allowed = (found.status === 'received' && status === 'preparing') || (found.status === 'preparing' && status === 'ready');
  if (!allowed) return refuse(409, `La commande ${id} ne peut pas passer de ${found.status} à ${status}.`);
  found.status = status;
  if (status === 'preparing') found.preparedBy = employee;
  return respond(found);
}

/** Remet une commande prête à son client : elle passe au statut picked_up. Renvoie la commande mise à jour. */
export function pickupOrder(id) {
  const found = orders.find((o) => o.id === id);
  if (!found) return refuse(404, 'Commande introuvable.');
  if (found.status !== 'ready') return refuse(409, `La commande ${id} n'est pas prête.`);
  found.status = 'picked_up';
  return respond(found);
}

/* ---------- banc d'essai : ces deux fonctions ne font pas partie de l'API du café ---------- */

/** Simule un client qui passe une commande avec l'application. Renvoie la commande créée. */
export function simulateCustomerOrder() {
  const sample = SAMPLE_ORDERS[sampleIndex++ % SAMPLE_ORDERS.length];
  const created = { id: nextOrderId++, ...structuredClone(sample), status: 'received', preparedBy: null };
  orders.push(created);
  return respond(created);
}

/** Remet le menu et les commandes dans leur état de départ. */
export function resetData() {
  seed();
  return respond(true);
}
