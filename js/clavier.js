/* Clavier en verre, pour les champs courts. Une app web ne peut pas habiller le clavier du téléphone :
   celui-ci le remplace, avec les accents et des mots de droit. La touche 🌐 rend la main au clavier habituel. */
(() => {
  const RANGS = ['azertyuiop', 'qsdfghjklm', '⇧wxcvbn⌫', 'éèêàçôùîœ\'']; const HAUTS = { '⇧': 'Majuscules', '⌫': 'Effacer', '🌐': 'Utiliser le clavier du téléphone', '⏎': 'Valider', ' ': 'Espace' };
  const tactile = matchMedia('(pointer: coarse)').matches; let champ = null, maj = false, chiffres = false, boite = null, repete = 0;
  const actif = () => tactile && localStorage.getItem('cortex_clavier') !== 'non';
  const convient = (e) => e?.matches?.('input[type=search], input[type=text]:not([data-systeme])');
  const mots = () => (self.Clavier.mots || []);
  function dessiner() {
    const L = chiffres ? ['1234567890', '-/:;()&@"', '.,?!«»°%⌫'] : RANGS;
    const t = (c) => `<button type="button" tabindex="-1" data-k="${c === '"' ? '&quot;' : c}" ${HAUTS[c] ? `aria-label="${HAUTS[c]}" class="spe ${c === '⇧' && maj ? 'on' : ''}"` : ''}>${maj && c.length === 1 && !HAUTS[c] ? c.toUpperCase() : c}</button>`;
    boite.innerHTML = `<div class="idees"></div>${L.map((r) => `<div>${[...r].map(t).join('')}</div>`).join('')}<div><button type="button" tabindex="-1" class="spe" data-k="123">${chiffres ? 'abc' : '123'}</button>${t('🌐')}<button type="button" tabindex="-1" class="espace" data-k=" ">espace</button><button type="button" tabindex="-1" class="spe ok" data-k="⏎">OK</button></div>`;
    idees();
  }
  const debutMot = () => { const v = champ.value.slice(0, champ.selectionStart ?? champ.value.length); return v.match(/[\p{L}'’-]*$/u)[0]; };
  const nu = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  function idees() { const z = boite?.querySelector('.idees'); if (!z || !champ) return; const d = nu(debutMot()); const l = champ.type === 'search' && d.length > 1 ? mots().filter((m) => nu(m).startsWith(d)).slice(0, 3) : []; z.replaceChildren(...l.map((m) => Object.assign(document.createElement('button'), { type: 'button', tabIndex: -1, textContent: m }))); }
  function ecrire(txt, avant = 0) {
    const a = champ.selectionStart ?? champ.value.length, b = champ.selectionEnd ?? a, max = champ.maxLength > 0 ? champ.maxLength : 1e9;
    if (txt && champ.value.length - (b - a) - avant + txt.length > max) return;
    champ.setRangeText(txt, Math.max(0, a - (a === b ? avant : 0)), b, 'end'); champ.dispatchEvent(new Event('input', { bubbles: true })); idees();
  }
  function touche(k) {
    if (!champ) return;
    if (k === '⌫') return ecrire('', 1);
    if (k === '⇧') { maj = !maj; return dessiner(); }
    if (k === '123') { chiffres = !chiffres; return dessiner(); }
    if (k === '🌐') { const c = champ; localStorage.setItem('cortex_clavier', 'non'); fermer(); c.removeAttribute('inputmode'); c.blur(); setTimeout(() => c.focus(), 60); return; }
    if (k === '⏎') { const c = champ; c.blur(); if (c.type !== 'search') c.form?.requestSubmit(); return; }
    ecrire(maj ? k.toUpperCase() : k); if (maj) { maj = false; dessiner(); }
  }
  function fermer() { clearInterval(repete); champ = null; document.body.classList.remove('clavier'); boite?.remove(); boite = null; }
  // inputmode doit être posé avant le focus, sinon le clavier du téléphone s'ouvre quand même.
  document.addEventListener('pointerdown', (e) => { if (convient(e.target)) { if (actif()) e.target.setAttribute('inputmode', 'none'); else e.target.removeAttribute('inputmode'); } }, true);
  document.addEventListener('focusin', (e) => {
    if (!actif() || !convient(e.target) || e.target.getAttribute('inputmode') !== 'none') { if (boite) fermer(); return; }
    champ = e.target; maj = !champ.value && champ.type === 'text'; chiffres = false;
    if (!boite) { boite = Object.assign(document.createElement('div'), { id: 'clavier' }); boite.setAttribute('role', 'group'); boite.setAttribute('aria-label', 'Clavier Cortex'); document.body.append(boite);
      boite.addEventListener('pointerdown', (ev) => { ev.preventDefault(); const b = ev.target.closest('button'); if (!b) return; navigator.vibrate?.(6); if (!b.dataset.k) return ecrire(b.textContent + ' ', debutMot().length); clearInterval(repete); if ('🌐⏎'.includes(b.dataset.k)) return; touche(b.dataset.k); if (b.dataset.k === '⌫') { const t0 = Date.now(); repete = setInterval(() => { if (Date.now() - t0 > 420) touche('⌫'); }, 70); } });
      // Ces deux touches ferment le clavier : agir au clic, sinon l'appui retombe sur le menu caché dessous.
      boite.addEventListener('click', (ev) => { const k = ev.target.closest('button')?.dataset.k; if (k && '🌐⏎'.includes(k)) touche(k); });
      for (const n of ['pointerup', 'pointercancel', 'pointerleave']) boite.addEventListener(n, () => clearInterval(repete)); }
    document.body.classList.add('clavier'); dessiner(); setTimeout(() => champ?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
  });
  document.addEventListener('focusout', () => setTimeout(() => { if (boite && !convient(document.activeElement)) fermer(); }, 0));
  addEventListener('hashchange', fermer);
  self.Clavier = { tactile, actif, regler: (oui) => localStorage.setItem('cortex_clavier', oui ? 'oui' : 'non'), mots: [] };
})();
