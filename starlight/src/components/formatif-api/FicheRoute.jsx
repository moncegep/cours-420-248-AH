import './formatif-api.css';

/* Texte avec `code` entre accents graves. */
export function Rich({ text }) {
  return String(text)
    .split('`')
    .map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));
}

export function StatusCode({ code }) {
  return <code className={`fapi-code c${String(code)[0]}`}>{code}</code>;
}

export function MethodBadge({ method }) {
  return <span className={`fapi-method m-${method.toLowerCase()}`}>{method}</span>;
}

function CodeList({ items }) {
  return (
    <ul className="fapi-list">
      {items.map(([code, text], i) => (
        <li key={i}>
          <StatusCode code={code} />
          <span><Rich text={text} /></span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Fiche de route en lecture seule.
 *  - route  : { need, method, path, access, why, input[], protection, checks[[code, texte]], outputs[[code, texte]], note }
 *  - reveal : la fiche est repliée et ne montre que le besoin ; l'étudiant l'ouvre pour comparer avec sa réponse
 */
export default function FicheRoute({ route, reveal = false }) {
  const head = (
    <div className="fapi-route-head">
      <MethodBadge method={route.method} />
      <code className="fapi-path">{route.path}</code>
      <span className="fapi-access">{route.access}</span>
    </div>
  );
  const body = (
    <dl className="fapi-body">
      <dt>Justification</dt>
      <dd><Rich text={route.why} /></dd>
      <dt>Données reçues</dt>
      <dd>
        <ul className="fapi-list plain">
          {route.input.map((line, i) => <li key={i}><span><Rich text={line} /></span></li>)}
        </ul>
      </dd>
      <dt>Protection</dt>
      <dd><Rich text={route.protection} /></dd>
      <dt>Vérifications</dt>
      <dd><CodeList items={route.checks} /></dd>
      <dt>Sorties possibles</dt>
      <dd><CodeList items={route.outputs} /></dd>
      {route.note && <dd className="fapi-note"><Rich text={route.note} /></dd>}
    </dl>
  );
  if (reveal) {
    return (
      <details className="fapi fapi-card not-content">
        <summary>
          <span className="fapi-need">{route.need}</span>
          <span className="fapi-hint">Afficher la route proposée</span>
        </summary>
        {head}
        {body}
      </details>
    );
  }
  return (
    <div className="fapi fapi-card not-content">
      {head}
      {body}
    </div>
  );
}
