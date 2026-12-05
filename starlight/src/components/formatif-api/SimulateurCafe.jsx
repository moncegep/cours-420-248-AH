import { useEffect, useRef } from 'react';
import { mount } from './simulateur/scene.js';
import './simulateur/simulateur.css';

/**
 * Simulateur du café : plan, vue client (téléphone), vue employé (tablette du bar) et journal.
 * Le scénario est fixe : il est écrit dans simulateur/scenario.js.
 * Une seule instance par page (le gabarit utilise des id).
 */
export default function SimulateurCafe() {
  const ref = useRef(null);
  useEffect(() => mount(ref.current), []);
  return <div ref={ref} className="simcaf not-content" role="group" aria-label="Simulateur du café" />;
}
