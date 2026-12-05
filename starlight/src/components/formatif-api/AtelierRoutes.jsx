import { useEffect, useState } from 'react';
import './formatif-api.css';
import { MethodBadge } from './FicheRoute.jsx';
import { loadState, saveState, downloadText, newId } from './storage.js';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const ACCESS = ['Publique', 'Authentifiée (tout rôle)', 'Réservée à un rôle', 'Réservée au propriétaire'];
const emptyRoute = () => ({ uid: newId(), method: 'GET', path: '', why: '', input: '', access: ACCESS[0], protection: '', checks: '', outputs: '' });
const isBlank = (r) => !(r.path || r.why || r.input || r.protection || r.checks || r.outputs);

function toMarkdown(routes) {
  const block = (label, text) => `**${label}**\n\n${text.trim() || '(vide)'}\n`;
  return ['# Mes routes', '']
    .concat(routes.map((r, i) => [
      `## ${i + 1}. ${r.method} ${r.path || '(sans chemin)'}`,
      '',
      block('Justification', r.why),
      block('Données reçues', r.input),
      block('Protection', `${r.access}. ${r.protection}`),
      block('Vérifications', r.checks),
      block('Sorties possibles', r.outputs),
    ].join('\n')))
    .join('\n');
}

/**
 * Atelier de conception : l'étudiant ajoute ses routes et remplit une fiche pour chacune.
 * Les réponses restent dans son navigateur (localStorage) et se téléchargent en Markdown.
 *  - id : clé de sauvegarde, unique par exercice
 */
export default function AtelierRoutes({ id = 'routes' }) {
  const [routes, setRoutes] = useState(() => [emptyRoute()]);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const saved = loadState(id, null);
    if (Array.isArray(saved) && saved.length) setRoutes(saved);
    setReady(true);
  }, [id]);

  useEffect(() => {
    if (!ready) return;
    setStatus(saveState(id, routes) ? 'Enregistré dans ce navigateur' : 'Sauvegarde impossible dans ce navigateur');
  }, [routes, ready, id]);

  const update = (uid, field, value) => setRoutes((list) => list.map((r) => (r.uid === uid ? { ...r, [field]: value } : r)));
  const remove = (r) => {
    if (!isBlank(r) && !window.confirm('Supprimer cette route et son contenu ?')) return;
    setRoutes((list) => (list.length > 1 ? list.filter((x) => x.uid !== r.uid) : [emptyRoute()]));
  };
  const reset = () => {
    if (window.confirm('Effacer toutes vos routes ?')) setRoutes([emptyRoute()]);
  };

  const area = (r, field, label, help, mono) => (
    <label className="fapi-field">
      <span>{label}</span>
      <textarea className={mono ? 'mono' : undefined} rows={3} value={r[field]} onChange={(e) => update(r.uid, field, e.target.value)} />
      <small>{help}</small>
    </label>
  );

  return (
    <div className="fapi fapi-atelier not-content">
      {routes.map((r, i) => (
        <details className="fapi-edit" key={r.uid} open>
          <summary>
            <span className="fapi-num">{i + 1}</span>
            <MethodBadge method={r.method} />
            {r.path ? <code className="fapi-path">{r.path}</code> : <span className="fapi-empty">route à définir</span>}
          </summary>
          <div className="fapi-form">
            <div className="fapi-row">
              <label className="fapi-field">
                <span>Méthode</span>
                <select value={r.method} onChange={(e) => update(r.uid, 'method', e.target.value)}>
                  {METHODS.map((m) => <option key={m}>{m}</option>)}
                </select>
              </label>
              <label className="fapi-field">
                <span>Chemin</span>
                <input type="text" className="mono" placeholder="/api/..." value={r.path} onChange={(e) => update(r.uid, 'path', e.target.value)} />
              </label>
            </div>
            {area(r, 'why', 'Justification', 'Quelle anomalie observée, ou quel besoin du mandat, cette route règle-t-elle ?')}
            {area(r, 'input', 'Données reçues', 'Paramètres de chemin, paramètres de requête, corps. Précisez ce qui ne doit pas venir du client.', true)}
            <div className="fapi-row prot">
              <label className="fapi-field">
                <span>Protection</span>
                <select value={r.access} onChange={(e) => update(r.uid, 'access', e.target.value)}>
                  {ACCESS.map((a) => <option key={a}>{a}</option>)}
                </select>
              </label>
              <label className="fapi-field">
                <span>Comment</span>
                <input type="text" placeholder="Mécanisme, rôle exigé, règle de propriété" value={r.protection} onChange={(e) => update(r.uid, 'protection', e.target.value)} />
              </label>
            </div>
            {area(r, 'checks', 'Vérifications', "Une par ligne, dans l'ordre où le serveur les fait, avec le code renvoyé en cas d'échec.", true)}
            {area(r, 'outputs', 'Sorties possibles', 'Un code par ligne, avec le contenu de la réponse.', true)}
            <div className="fapi-form-foot">
              <button type="button" className="fapi-btn small danger" onClick={() => remove(r)}>Supprimer cette route</button>
            </div>
          </div>
        </details>
      ))}
      <div className="fapi-bar">
        <button type="button" className="fapi-btn primary" onClick={() => setRoutes((list) => [...list, emptyRoute()])}>Ajouter une route</button>
        <button type="button" className="fapi-btn" onClick={() => downloadText('mes-routes.md', toMarkdown(routes))}>Télécharger mes réponses (.md)</button>
        <button type="button" className="fapi-btn danger" onClick={reset}>Tout effacer</button>
        <span className="fapi-status" role="status">{routes.length} route{routes.length > 1 ? 's' : ''}{status ? ` · ${status}` : ''}</span>
      </div>
    </div>
  );
}
