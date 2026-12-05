/* Scénario du Simulateur Café : une demi-heure de service, écrite à la main.
   Chaque étape est une action faite dans le système de commande. Elle modifie l'état du café
   (menu, commandes, position des personnes) et ce qu'affichent l'application du client et la
   tablette des employés. Le scénario est fixe : tout le groupe voit la même chose. */

export const ROLES = { customer: 'Client', employee: 'Employé' };
export const STATUS = { received: 'reçue', preparing: 'en préparation', ready: 'prête', picked_up: 'remise', cancelled: 'annulée' };
export const money = (v) => v.toFixed(2).replace('.', ',') + '\u00A0$'; // espace insécable avant le symbole
export const clock = (t) => { const m = 690 + Math.floor(t / 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };

/* skin, hair, cloth : indices dans les palettes du plan ; style : coiffure */
export const PEOPLE = {
  karim: { name: 'Karim', kind: 'staff', skin: 3, hair: 5, style: 'cap' },
  lucie: { name: 'Lucie', kind: 'staff', skin: 0, hair: 3, style: 'bun' },
  amira: { name: 'Amira', kind: 'staff', skin: 2, hair: 0, style: 'scarf', scarf: 2 },
  maya: { name: 'Maya', kind: 'client', type: 'table', skin: 2, hair: 0, style: 'long', cloth: 1 },
  jade: { name: 'Jade', kind: 'client', type: 'remote', skin: 1, hair: 5, style: 'tail', cloth: 5, pack: 3 },
  noah: { name: 'Noah', kind: 'client', type: 'counter', skin: 0, hair: 2, style: 'short', cloth: 7 },
  felix: { name: 'Félix', kind: 'client', type: 'table', skin: 0, hair: 6, style: 'short', cloth: 0, pack: 8 },
  ines: { name: 'Inès', kind: 'client', type: 'table', skin: 3, hair: 0, style: 'bun', cloth: 4 },
  thomas: { name: 'Thomas', kind: 'client', type: 'remote', skin: 1, hair: 1, style: 'buzz', cloth: 10 },
  lea: { name: 'Léa', kind: 'client', type: 'table', skin: 0, hair: 4, style: 'long', cloth: 3 },
  samuel: { name: 'Samuel', kind: 'client', type: 'table', skin: 4, hair: 5, style: 'buzz', cloth: 9, pack: 2 },
};

const MENU = [
  { id: 1, key: 'filtre', name: 'Café filtre', kind: 'drink', price: 2.25 },
  { id: 2, key: 'latte', name: 'Latte', kind: 'drink', price: 4.25 },
  { id: 3, key: 'cappuccino', name: 'Cappuccino', kind: 'drink', price: 4 },
  { id: 4, key: 'the', name: 'Thé', kind: 'drink', price: 2.5 },
  { id: 5, key: 'croissant', name: 'Croissant', kind: 'food', price: 2.75, stock: 2 },
  { id: 6, key: 'muffin', name: 'Muffin', kind: 'food', price: 3, stock: 5 },
  { id: 7, key: 'sandwich', name: 'Sandwich jambon-fromage', kind: 'food', price: 7.5, stock: 4 },
];
const CODES = { 41: 'K7M2', 42: 'P3WX', 43: 'H9DA', 44: 'T4LE', 45: 'R8QY', 46: 'B6ZN', 47: 'M2CF', 48: 'W5JK' };

export function buildScenario() {
  const S = {
    menu: MENU.map((m) => ({ onMenu: true, available: true, stock: null, ...m })),
    orders: [],
    loc: Object.fromEntries(Object.keys(PEOPLE).map((k) => [k, 'out'])),
    carry: {},
    phone: {},
    tablet: { user: null, tab: 'orders', focus: null, toast: null, form: null, modal: null },
  };
  Object.assign(S.loc, { karim: 'S:idle1', lucie: 'S:idle2', amira: 'S:pick' });

  const events = [];
  /* time : "mm:ss" après 11 h ; who : clé de PEOPLE ; role : customer ou employee */
  const step = (time, who, role, text, apply, o = {}) => {
    const [m, s] = time.split(':').map(Number);
    events.push({ t: (m - 30) * 60 + s, who, role, text, ok: o.ok !== false, silent: false, apply });
  };
  const move = (time, apply) => {
    const [m, s] = time.split(':').map(Number);
    events.push({ t: (m - 30) * 60 + s, who: null, role: null, text: '', ok: true, silent: true, apply });
  };

  /* ---------- ce que font les clients dans l'application ---------- */
  const item = (key) => S.menu.find((m) => m.key === key);
  const order = (id) => S.orders.find((o) => o.id === id);
  const seen = () => S.menu.filter((m) => m.onMenu).map((m) => ({ key: m.key, name: m.name, kind: m.kind, price: m.price, available: m.available }));
  const cartOf = (lines) => lines.map(([key, qty]) => ({ key, qty, name: item(key).name, unitPrice: item(key).price }));
  const phone = (c, patch) => { S.phone[c] = { logged: false, screen: 'menu', seen: [], seenAt: 0, cart: [], orderId: null, error: null, tap: null, pickup: null, ...S.phone[c], error: null, tap: null, ...patch }; };
  const consult = (c, e, patch = {}) => phone(c, { screen: 'menu', seen: seen(), seenAt: e.t, cart: [], ...patch });
  const place = (c, id, lines, pickup = null, source = 'app') => {
    const cart = cartOf(lines);
    const total = +cart.reduce((s, l) => s + l.unitPrice * l.qty, 0).toFixed(2);
    S.orders.push({ id, who: c, name: PEOPLE[c].name, source, pickup, status: 'received', by: null, code: CODES[id], lines: cart, total });
    for (const l of cart) if (item(l.key).stock != null) item(l.key).stock -= l.qty;
    if (source === 'app') phone(c, { screen: 'track', cart, orderId: id, pickup, tap: 'order' });
  };
  /* ---------- ce que font les employés sur la tablette ---------- */
  const tablet = (user, tab, patch = {}) => { S.tablet = { user: PEOPLE[user].name, tab, focus: null, toast: null, form: null, modal: null, ...patch }; };
  const take = (who, id, at) => { const o = order(id); o.status = 'preparing'; o.by = PEOPLE[who].name; S.loc[who] = at; tablet(who, 'orders', { focus: { order: id, action: 'take' } }); };
  const ready = (who, id, at) => { order(id).status = 'ready'; S.loc[who] = at; tablet(who, 'orders', { focus: { order: id, action: 'ready' } }); };
  const handOver = (who, id, after) => {
    const o = order(id);
    o.status = 'picked_up';
    S.carry[o.who] = true; S.loc[o.who] = after;
    tablet(who, 'orders', { modal: { kind: 'pickup', order: id, name: o.name, typed: o.code, ok: true } });
  };

  /* ================= le service, de 11 h 30 à 12 h 02 ================= */
  step('30:00', 'karim', 'employee', 'Karim, Lucie et Amira ouvrent leur session sur la tablette : chacun a son compte d\'employé.', () => {
    S.loc.karim = 'S:tab';
    tablet('karim', 'orders', { modal: { kind: 'login', names: ['Karim', 'Lucie', 'Amira'] } });
  });
  step('31:00', 'karim', 'employee', 'Karim ajoute le spécial du jour au menu : « Soupe du jour », 4,50 $.', () => {
    S.menu.push({ id: 8, key: 'soupe', name: 'Soupe du jour', kind: 'food', price: 4.5, onMenu: true, available: true, stock: null });
    tablet('karim', 'menu', { focus: { item: 'soupe', action: 'add' }, form: { name: 'Soupe du jour', kind: 'À manger', price: '4,50' } });
  });
  move('31:40', () => { S.loc.karim = 'S:idle1'; S.loc.maya = 'seat3'; });

  step('32:40', 'maya', 'customer', 'Maya ouvre le menu avec le code QR de sa table. Elle n\'est pas encore connectée.', (e) => consult('maya', e));
  step('33:20', 'maya', 'customer', 'Maya se connecte à son compte.', () => phone('maya', { screen: 'login', logged: true, tap: 'login' }));
  step('34:00', 'maya', 'customer', 'Maya commande un latte et un croissant : commande 41, 7,00 $.', () => place('maya', 41, [['latte', 1], ['croissant', 1]]));
  step('34:30', 'karim', 'employee', 'Karim prend la commande 41 en préparation.', () => take('karim', 41, 'S:bar1'));
  step('35:10', 'jade', 'customer', 'Jade, à distance, se connecte et consulte le menu.', (e) => consult('jade', e, { logged: true }));
  step('35:50', 'jade', 'customer', 'Jade commande un cappuccino, à ramasser à 11 h 50 : commande 42, 4,00 $.', () => place('jade', 42, [['cappuccino', 1]], '11 h 50'));
  step('36:20', 'maya', 'customer', 'Maya suit sa commande 41 : elle est en préparation.', () => phone('maya', { tap: 'refresh' }));
  step('36:50', 'karim', 'employee', 'Karim marque la commande 41 prête et la pose sur la tablette de ramassage.', () => ready('karim', 41, 'S:shelf1'));
  step('37:20', 'maya', 'customer', 'Maya voit que sa commande 41 est prête et se rend au ramassage.', () => { phone('maya', { tap: 'refresh' }); S.loc.maya = 'pick'; });
  step('38:10', 'amira', 'employee', 'Amira saisit le code que présente Maya et lui remet la commande 41.', () => handOver('amira', 41, 'seat3'));

  move('38:30', () => { S.loc.noah = 'cash'; S.loc.amira = 'S:cash'; S.loc.karim = 'S:idle1'; });
  step('39:20', 'amira', 'employee', 'Au comptoir, Amira saisit la commande 43 de Noah, qui n\'a pas l\'application : un café filtre, 2,25 $.', () => {
    place('noah', 43, [['filtre', 1]], null, 'counter');
    S.loc.noah = 'wait0';
    tablet('amira', 'orders', { focus: { order: 43, action: 'new' }, modal: { kind: 'counter', order: 43, name: 'Noah', lines: 'Café filtre', total: 2.25 } });
  });
  step('39:45', 'lucie', 'employee', 'Lucie prend la commande 43 en préparation.', () => { take('lucie', 43, 'S:bar2'); S.loc.amira = 'S:pick'; });
  step('40:25', 'lucie', 'employee', 'Lucie marque la commande 43 prête.', () => { ready('lucie', 43, 'S:shelf2'); S.loc.noah = 'pick'; });
  step('41:00', 'amira', 'employee', 'Amira saisit le code du coupon de Noah et lui remet la commande 43.', () => handOver('amira', 43, 'exit'));
  move('41:10', () => { S.loc.felix = 'seat9'; S.loc.ines = 'seat1'; S.loc.lucie = 'S:idle2'; });

  step('41:50', 'felix', 'customer', 'Félix se connecte et consulte le menu : il reste des croissants.', (e) => consult('felix', e, { logged: true }));
  step('42:20', 'ines', 'customer', 'Inès se connecte et consulte le menu.', (e) => consult('ines', e, { logged: true }));
  step('42:50', 'ines', 'customer', 'Inès commande un thé et un croissant : commande 44, 5,25 $.', () => place('ines', 44, [['the', 1], ['croissant', 1]]));
  step('43:10', 'lucie', 'employee', 'Lucie constate que le dernier croissant vient d\'être commandé : elle passe l\'article à « épuisé ».', () => {
    item('croissant').available = false; S.loc.lucie = 'S:tab';
    tablet('lucie', 'menu', { focus: { item: 'croissant', action: 'toggle' } });
  });
  step('43:40', 'felix', 'customer', 'Félix veut commander un latte et un croissant : refusé, « Croissant » n\'est plus disponible. Son application affichait encore le menu de 11 h 41.', () => {
    phone('felix', { screen: 'cart', cart: cartOf([['latte', 1], ['croissant', 1]]), tap: 'order', error: 'Commande refusée : « Croissant » n\'est plus disponible.' });
  }, { ok: false });
  step('44:10', 'felix', 'customer', 'Félix recharge le menu : le croissant y est maintenant marqué épuisé.', (e) => consult('felix', e));
  step('44:40', 'felix', 'customer', 'Félix commande un latte et un muffin : commande 45, 7,25 $.', () => place('felix', 45, [['latte', 1], ['muffin', 1]]));
  step('45:00', 'lucie', 'employee', 'Lucie prend la commande 44 en préparation.', () => take('lucie', 44, 'S:bar2'));
  step('45:20', 'karim', 'employee', 'Karim prend la commande 45 en préparation.', () => take('karim', 45, 'S:bar1'));
  step('45:45', 'amira', 'employee', 'Amira veut prendre la commande 45 : refusé, Karim s\'en occupe déjà. Son écran n\'avait pas encore été rafraîchi.', () => {
    tablet('amira', 'orders', { focus: { order: 45, action: 'take' }, toast: { ok: false, text: 'Refusé : Karim s\'occupe déjà de la commande 45.' } });
  }, { ok: false });
  step('46:30', 'lucie', 'employee', 'Lucie marque la commande 44 prête.', () => ready('lucie', 44, 'S:shelf2'));
  step('47:00', 'ines', 'customer', 'Inès voit que sa commande 44 est prête et se rend au ramassage.', () => { phone('ines', { tap: 'refresh' }); S.loc.ines = 'pick'; });
  step('47:45', 'amira', 'employee', 'Amira saisit le code que présente Inès et lui remet la commande 44.', () => { handOver('amira', 44, 'seat1'); S.loc.lucie = 'S:idle2'; });
  step('48:05', 'karim', 'employee', 'Karim marque la commande 45 prête.', () => ready('karim', 45, 'S:shelf1'));
  step('48:30', 'felix', 'customer', 'Félix voit que sa commande 45 est prête et se rend au ramassage.', () => { phone('felix', { tap: 'refresh' }); S.loc.felix = 'pick'; });
  step('48:50', 'karim', 'employee', 'Karim prend la commande 42 de Jade, prévue pour 11 h 50.', () => take('karim', 42, 'S:bar1'));
  step('49:20', 'amira', 'employee', 'Amira saisit le code que présente Félix pour la commande 45 : refusé, ce n\'est pas le bon code. Elle a tapé R8QT au lieu de R8QY.', () => {
    tablet('amira', 'orders', { focus: { order: 45, action: 'pickup' }, modal: { kind: 'pickup', order: 45, name: 'Félix', typed: 'R8QT', ok: false } });
  }, { ok: false });
  step('49:50', 'amira', 'employee', 'Amira saisit de nouveau le code de Félix, sans faute cette fois, et lui remet la commande 45.', () => handOver('amira', 45, 'exit'));
  step('50:15', 'karim', 'employee', 'Karim marque la commande 42 prête.', () => ready('karim', 42, 'S:shelf1'));
  step('50:40', 'jade', 'customer', 'Jade suit sa commande 42 en arrivant au café : elle est prête.', () => { phone('jade', { tap: 'refresh' }); S.loc.jade = 'pick'; });
  step('51:30', 'amira', 'employee', 'Amira saisit le code que présente Jade et lui remet la commande 42.', () => { handOver('amira', 42, 'exit'); S.loc.karim = 'S:idle1'; });

  step('51:55', 'thomas', 'customer', 'Thomas, à distance, se connecte et consulte le menu.', (e) => consult('thomas', e, { logged: true }));
  step('52:30', 'thomas', 'customer', 'Thomas commande un sandwich jambon-fromage et un thé, à ramasser à 12 h 15 : commande 46, 10,00 $.', () => place('thomas', 46, [['sandwich', 1], ['the', 1]], '12 h 15'));
  step('53:10', 'thomas', 'customer', 'Thomas annule sa commande 46 : accepté, personne n\'avait commencé à la préparer.', () => {
    order(46).status = 'cancelled';
    item('sandwich').stock += 1;
    phone('thomas', { tap: 'cancel' });
  });
  move('53:20', () => { S.loc.lea = 'seat12'; });
  step('54:05', 'lea', 'customer', 'Léa se connecte et consulte le menu.', (e) => consult('lea', e, { logged: true }));
  step('54:40', 'lea', 'customer', 'Léa commande une soupe du jour et un thé : commande 47, 7,00 $.', () => place('lea', 47, [['soupe', 1], ['the', 1]]));
  step('55:00', 'lucie', 'employee', 'Lucie prend la commande 47 en préparation.', () => take('lucie', 47, 'S:bar2'));
  step('55:30', 'lea', 'customer', 'Léa veut annuler sa commande 47 : refusé, la préparation a commencé.', () => {
    phone('lea', { tap: 'cancel', error: 'Annulation refusée : la préparation a commencé.' });
  }, { ok: false });
  step('56:00', 'karim', 'employee', 'Karim sort une fournée de croissants et remet l\'article en vente.', () => {
    item('croissant').available = true; item('croissant').stock = 6; S.loc.karim = 'S:vitrine';
    tablet('karim', 'menu', { focus: { item: 'croissant', action: 'toggle' } });
  });
  move('56:20', () => { S.loc.samuel = 'seat6'; });
  step('56:45', 'lucie', 'employee', 'Lucie marque la commande 47 prête.', () => ready('lucie', 47, 'S:shelf2'));
  step('57:05', 'lea', 'customer', 'Léa voit que sa commande 47 est prête et se rend au ramassage.', () => { phone('lea', { tap: 'refresh' }); S.loc.lea = 'pick'; });
  step('57:30', 'samuel', 'customer', 'Samuel se connecte et consulte le menu : les croissants sont de retour.', (e) => consult('samuel', e, { logged: true }));
  step('57:55', 'amira', 'employee', 'Amira saisit le code que présente Léa et lui remet la commande 47.', () => { handOver('amira', 47, 'seat12'); S.loc.karim = 'S:idle1'; });
  step('58:25', 'samuel', 'customer', 'Samuel commande 2 croissants et un cappuccino : commande 48, 9,50 $.', () => place('samuel', 48, [['croissant', 2], ['cappuccino', 1]]));
  step('58:50', 'amira', 'employee', 'Amira prend la commande 48 en préparation.', () => take('amira', 48, 'S:bar2'));
  step('59:20', 'lucie', 'employee', 'Lucie retire « Soupe du jour » du menu : la marmite est vide.', () => {
    item('soupe').onMenu = false; S.loc.lucie = 'S:tab';
    tablet('lucie', 'menu', { focus: { item: 'soupe', action: 'remove' } });
  });
  step('60:00', 'amira', 'employee', 'Amira marque la commande 48 prête.', () => { ready('amira', 48, 'S:shelf2'); S.loc.karim = 'S:pick'; });
  step('60:25', 'samuel', 'customer', 'Samuel voit que sa commande 48 est prête et se rend au ramassage.', () => { phone('samuel', { tap: 'refresh' }); S.loc.samuel = 'pick'; });
  step('61:15', 'karim', 'employee', 'Karim saisit le code que présente Samuel et lui remet la commande 48.', () => handOver('karim', 48, 'seat6'));
  move('61:40', () => { S.loc.lucie = 'S:idle2'; });

  /* un instantané de l'état après chaque étape */
  const snaps = [JSON.parse(JSON.stringify(S))];
  for (const e of events) { e.apply(e); delete e.apply; e.clock = clock(e.t); snaps.push(JSON.parse(JSON.stringify(S))); }
  return { events, snaps, end: events[events.length - 1].t + 30 };
}
