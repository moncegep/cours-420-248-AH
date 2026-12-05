import { useEffect, useState } from 'react';
import * as api from './tablette/api.js';
import './tablette/tablette.css';

const COLUMNS = [['received', 'À faire'], ['preparing', 'En cours'], ['ready', 'Prêtes']];
const KINDS = [['drink', 'Boisson'], ['food', 'À manger']];
const money = (v) => v.toFixed(2).replace('.', ',') + ' $';
const EMPTY_FORM = { name: '', kind: 'drink', price: '' };

/**
 * Démonstration de la tablette des employés : la version de référence que les étudiants
 * reproduisent avec Vue.js. Elle utilise le même faux serveur (tablette/api.js) et la même
 * feuille de styles (tablette/tablette.css) que le projet de départ.
 */
export default function TabletteEmployes() {
  const [tab, setTab] = useState('orders');
  const [employee, setEmployee] = useState(api.EMPLOYEES[0]);
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [bench, setBench] = useState('');

  /* chaque action passe par ici : indicateur de chargement, puis message en cas d'erreur */
  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const loadOrders = async () => setOrders(await api.getOrders());
  const loadMenu = async () => setMenu(await api.getMenu());
  useEffect(() => { run(async () => { await loadOrders(); await loadMenu(); }); }, []);

  const advance = (order, status) => run(async () => { await api.updateOrderStatus(order.id, status, employee); await loadOrders(); });
  const handOver = (order) => run(async () => { await api.pickupOrder(order.id); await loadOrders(); });
  const toggle = (item, field) => run(async () => { await api.updateMenuItem(item.id, { [field]: !item[field] }); await loadMenu(); });
  const addItem = (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const price = Number(String(form.price).replace(',', '.'));
    if (!name) return setFormError("Le nom de l'article est requis.");
    if (!Number.isFinite(price) || price <= 0) return setFormError('Le prix doit être un nombre positif.');
    if (menu.some((m) => m.name.toLowerCase() === name.toLowerCase())) return setFormError('Cet article existe déjà.');
    setFormError('');
    return run(async () => { await api.addMenuItem({ name, kind: form.kind, price }); setForm(EMPTY_FORM); await loadMenu(); });
  };
  const simulate = () => run(async () => {
    const o = await api.simulateCustomerOrder();
    setBench(`Le serveur a reçu la commande ${o.id} de ${o.customer}. Elle apparaîtra sur la tablette après « Actualiser ».`);
  });
  const reset = () => run(async () => { await api.resetData(); await loadOrders(); await loadMenu(); setBench('Données remises à leur état de départ.'); });

  const pickedUp = orders.filter((o) => o.status === 'picked_up').length;

  return (
    <div className="tabemp not-content">
      <div className="te-frame">
        <div className="te-top">
          <strong className="te-title">Café Belle-Rive<small>tablette du bar</small></strong>
          <div className="te-tabs" role="tablist" aria-label="Sections de la tablette">
            <button type="button" role="tab" aria-selected={tab === 'orders'} className={tab === 'orders' ? 'on' : undefined} onClick={() => setTab('orders')}>Commandes</button>
            <button type="button" role="tab" aria-selected={tab === 'menu'} className={tab === 'menu' ? 'on' : undefined} onClick={() => setTab('menu')}>Menu</button>
          </div>
          <label className="te-employee">
            Employé
            <select value={employee} onChange={(e) => setEmployee(e.target.value)}>
              {api.EMPLOYEES.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
        </div>

        <div className="te-body">
          {tab === 'orders' ? (
            <>
              <div className="te-toolbar">
                <button type="button" className="te-btn" disabled={busy} onClick={() => run(loadOrders)}>Actualiser</button>
                <span className="te-status" role="status">{busy ? 'Chargement…' : ''}</span>
                <span className="te-count">Remises aujourd'hui : {pickedUp}</span>
              </div>
              <div className="te-board">
                {COLUMNS.map(([status, title]) => {
                  const list = orders.filter((o) => o.status === status);
                  return (
                    <section className="te-col" key={status} aria-label={title}>
                      <h3>{title} <span>{list.length}</span></h3>
                      {list.length === 0 && <p className="te-empty">Aucune commande</p>}
                      {list.map((o) => (
                        <article className="te-card" key={o.id}>
                          <div className="te-card-head">
                            <span className="te-num">{o.id}</span>
                            <span className="te-customer">{o.customer}</span>
                            {o.pickupTime && <span className="te-tag">pour {o.pickupTime}</span>}
                          </div>
                          <ul className="te-items">
                            {o.items.map((line) => <li key={line.name}>{line.quantity} × {line.name}</li>)}
                          </ul>
                          <div className="te-card-foot">
                            {status === 'received' && <span />}
                            {status === 'preparing' && <span className="te-by">{o.preparedBy}</span>}
                            {status === 'ready' && <span className="te-code">Code <b>{o.pickupCode}</b></span>}
                            {status === 'received' && <button type="button" className="te-btn primary" disabled={busy} onClick={() => advance(o, 'preparing')}>Prendre</button>}
                            {status === 'preparing' && <button type="button" className="te-btn primary" disabled={busy} onClick={() => advance(o, 'ready')}>Prête</button>}
                            {status === 'ready' && <button type="button" className="te-btn primary" disabled={busy} onClick={() => handOver(o)}>Remettre</button>}
                          </div>
                        </article>
                      ))}
                    </section>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <form className="te-form" onSubmit={addItem} noValidate>
                <label>Nouvel article<input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
                <label>Type
                  <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                    {KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label>Prix<input type="text" inputMode="decimal" className="price" placeholder="0,00" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
                <button type="submit" className="te-btn primary" disabled={busy}>Ajouter</button>
                <span className="te-status" role="status">{busy ? 'Chargement…' : ''}</span>
                {formError && <p className="te-form-error" role="alert">{formError}</p>}
              </form>
              <table className="te-menu">
                <thead><tr><th>Article</th><th>Type</th><th>Prix</th><th>Au menu</th><th>Disponible</th></tr></thead>
                <tbody>
                  {menu.map((m) => (
                    <tr key={m.id} className={m.onTodayMenu ? undefined : 'off'}>
                      <td>{m.name}</td>
                      <td>{m.kind === 'drink' ? 'Boisson' : 'À manger'}</td>
                      <td>{money(m.price)}</td>
                      <td><button type="button" role="switch" aria-checked={m.onTodayMenu} aria-label={`${m.name} : au menu`} className="te-switch" disabled={busy} onClick={() => toggle(m, 'onTodayMenu')} /></td>
                      <td>
                        <button type="button" role="switch" aria-checked={m.available} aria-label={`${m.name} : disponible`} className="te-switch" disabled={busy} onClick={() => toggle(m, 'available')} />
                        {!m.available && <span className="te-note">épuisé</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          {error && <p className="te-error" role="alert">{error}</p>}
        </div>
      </div>

      <div className="te-bench">
        <strong>Banc d'essai</strong>
        <small>ne fait pas partie de l'interface à programmer</small>
        <button type="button" className="te-btn" disabled={busy} onClick={simulate}>Un client commande</button>
        <button type="button" className="te-btn" disabled={busy} onClick={reset}>Réinitialiser</button>
        {bench && <p role="status">{bench}</p>}
      </div>
    </div>
  );
}
