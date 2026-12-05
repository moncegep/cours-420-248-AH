/* Sauvegarde locale des réponses (dans le navigateur de l'étudiant) et téléchargement en Markdown. */
const PREFIX = 'formatif-api:';

export function loadState(id, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + id);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

export function saveState(id, value) {
  try {
    localStorage.setItem(PREFIX + id, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}

export function downloadText(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
