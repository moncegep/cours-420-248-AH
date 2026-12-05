import { useEffect, useState } from 'react';
import './formatif-api.css';
import { Rich, StatusCode } from './FicheRoute.jsx';
import { loadState, saveState, downloadText, newId } from './storage.js';

const ACTORS = ['Client', 'Employé'];
const emptyStep = () => ({ uid: newId(), actor: ACTORS[0], request: '', response: '', next: '' });

function toMarkdown(title, steps) {
  const rows = steps.map((s, i) => `${i + 1}. **${s.actor}** : \`${s.request || '?'}\`\n   - Réponse : ${s.response || '(vide)'}\n   - Suite : ${s.next || '(vide)'}`);
  return [`# ${title}`, '', ...rows, ''].join('\n');
}

/**
 * Séquence d'appels pour un scénario : l'étudiant décrit les étapes, puis compare avec le corrigé.
 *  - id     : clé de sauvegarde, unique par scénario
 *  - title  : titre du scénario (sert au fichier téléchargé)
 *  - answer : étapes du corrigé [{ actor, request, code, result, branch }]
 */
export default function SequenceAppels({ id, title = 'Séquence', answer = [] }) {
  const [steps, setSteps] = useState(() => [emptyStep()]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = loadState(id, null);
    if (Array.isArray(saved) && saved.length) setSteps(saved);
    setReady(true);
  }, [id]);

  useEffect(() => {
    if (ready) saveState(id, steps);
  }, [steps, ready, id]);

  const update = (uid, field, value) => setSteps((list) => list.map((s) => (s.uid === uid ? { ...s, [field]: value } : s)));
  const remove = (uid) => setSteps((list) => (list.length > 1 ? list.filter((s) => s.uid !== uid) : [emptyStep()]));
  const field = (s, name, label, placeholder, mono) => (
    <input type="text" className={mono ? 'mono' : undefined} aria-label={label} placeholder={placeholder} value={s[name]} onChange={(e) => update(s.uid, name, e.target.value)} />
  );

  return (
    <div className="fapi fapi-seq not-content">
      {steps.map((s, i) => (
        <div className="fapi-step" key={s.uid}>
          <span className="fapi-num">{i + 1}</span>
          <div className="fapi-step-grid">
            <select aria-label="Acteur" value={s.actor} onChange={(e) => update(s.uid, 'actor', e.target.value)}>
              {ACTORS.map((a) => <option key={a}>{a}</option>)}
            </select>
            {field(s, 'request', 'Requête', 'Requête, ex. POST /api/orders', true)}
            {field(s, 'response', 'Réponse attendue', 'Code attendu')}
            {field(s, 'next', 'Suite', 'Ce qui se passe ensuite')}
          </div>
          <button type="button" className="fapi-btn small danger" aria-label={`Supprimer l'étape ${i + 1}`} onClick={() => remove(s.uid)}>Retirer</button>
        </div>
      ))}
      <div className="fapi-bar">
        <button type="button" className="fapi-btn primary" onClick={() => setSteps((list) => [...list, emptyStep()])}>Ajouter une étape</button>
        <button type="button" className="fapi-btn" onClick={() => downloadText(`${id}.md`, toMarkdown(title, steps))}>Télécharger (.md)</button>
        <span className="fapi-status" role="status">{steps.length} étape{steps.length > 1 ? 's' : ''}</span>
      </div>
      {answer.length > 0 && (
        <details className="fapi-answer">
          <summary>Afficher une séquence possible</summary>
          <ol className="fapi-steps">
            {answer.map((a, i) => (
              <li key={i} className={a.branch ? 'branch' : undefined}>
                <span className="fapi-actor">{a.actor}</span>
                <span className="fapi-req">{a.request}</span>
                {a.branch && <span className="fapi-tag">Branche d'erreur</span>}
                <span className="fapi-res">
                  <StatusCode code={a.code} />
                  <span><Rich text={a.result} /></span>
                </span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
