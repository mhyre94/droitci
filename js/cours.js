/* Ton cours devient des QCM, sur ton téléphone : le fichier n'est jamais envoyé.
   On repère les définitions (« Terme : définition », « Le terme est… ») et on en fait des questions. */
(() => {
  const ARTICLE = /^(l['’]|les?\s|la\s|une?\s|des\s)/i, propre = (s) => s.replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim();
  const VERBES = '(?:est|sont|désigne|signifie|correspond à|se définit comme|peut être défini(?:e)? comme)';
  function definitions(texte) {
    const vues = new Map();
    const noter = (t, d) => {
      t = propre(t).replace(ARTICLE, '').replace(/^[«"“\s]+|[»"”\s]+$/g, ''); d = propre(d).replace(/[.;,\s]+$/, '');
      if (t.length < 3 || t.length > 60 || t.split(' ').length > 7 || d.length < 18 || /^(il|elle|on|ce|cela|c'|qui|que|si|mais|ils|elles|ceci|exemples?|attention|remarque|note|nb|plan|introduction|conclusion|chapitre.*|section.*|article \d.*)$/i.test(t)) return;
      if (d.length > 220) d = d.slice(0, 220).replace(/\s\S*$/, '') + '…';
      const cle = t.toLowerCase(); if (!vues.has(cle)) vues.set(cle, { t: t[0].toUpperCase() + t.slice(1), d: d[0].toLowerCase() === d[0] || /^[A-ZÉÈ]{2}/.test(d) ? d : d[0].toLowerCase() + d.slice(1) });
    };
    for (const brut of texte.split(/\r?\n/)) {
      const l = brut.replace(/^[\s\-•*·▪➢>#]*(?:\d+[.)]\s*|[a-z]\)\s*)?/i, '').trim(); if (!l) continue;
      const m = l.match(/^(.{3,64}?)\s*(?::|=|\s[–—-]\s)\s*(\S.{17,})$/); if (m && !/[.!?]/.test(m[1])) { noter(m[1], m[2]); continue; }
      for (const ph of l.split(/(?<=[.!?])\s+/)) { const k = ph.match(new RegExp(`^((?:L['’]|Le |La |Les |Une? )[^,;:.]{2,60}?)\\s+${VERBES}\\s+((?:(?:une?|la|le|les|des|ce|celui|celle|tout)\\s|l['’]).{16,})$`)); if (k) noter(k[1], k[2]); }
    }
    return [...vues.values()].slice(0, 60);
  }
  /* secours : autres termes (lexique) quand le cours en contient trop peu pour faire de bons pièges */
  function questions(defs, idCours, titre, secours = []) {
    return defs.map((x, i) => {
      const masque = x.d.replace(new RegExp(x.t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '…');
      const autres = Core.melanger(defs.filter((y) => y !== x).map((y) => y.t)), reste = Core.melanger(secours.filter((s) => s.toLowerCase() !== x.t.toLowerCase() && !autres.includes(s)));
      return { id: `moi-${idCours}-${i}`, cours: idCours, matiere: 'moi', niveau: 'perso', question: `Quel terme désigne : « ${masque} » ?`, options: [x.t, ...[...autres, ...reste].slice(0, 3)], bonne: 0, explication: `${x.t} : ${x.d}. Tiré de ton cours « ${titre} ».` };
    }).filter((q) => q.options.length === 4);
  }

  async function lireDocx(tampon) { // un .docx est un zip : on y cherche word/document.xml
    const v = new DataView(tampon), o = new Uint8Array(tampon); let f = o.length - 22; while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--;
    if (f < 0) throw Error('zip');
    let p = v.getUint32(f + 16, true);
    for (let n = v.getUint16(f + 10, true); n--;) {
      const long = v.getUint16(p + 28, true), nom = new TextDecoder().decode(o.subarray(p + 46, p + 46 + long));
      if (nom === 'word/document.xml') {
        const taille = v.getUint32(p + 20, true), ici = v.getUint32(p + 42, true), debut = ici + 30 + v.getUint16(ici + 26, true) + v.getUint16(ici + 28, true), brut = o.subarray(debut, debut + taille);
        const xml = v.getUint16(p + 10, true) === 0 ? new TextDecoder().decode(brut) : await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
        return [...new DOMParser().parseFromString(xml, 'application/xml').getElementsByTagName('w:p')].map((e) => [...e.getElementsByTagName('w:t')].map((t) => t.textContent).join('')).join('\n');
      }
      p += 46 + long + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    throw Error('docx');
  }
  async function lire(f) {
    if (f.size > 8e6) throw Error('Ce fichier est trop lourd (8 Mo au maximum).');
    if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') throw Error('Le PDF n\'est pas encore lu. Ouvre-le, copie le texte et colle-le ici.');
    if (/\.docx$/i.test(f.name)) { try { return await lireDocx(await f.arrayBuffer()); } catch { throw Error('Ce document Word est illisible. Copie son texte et colle-le ici.'); } }
    if (/\.(txt|md|csv)$/i.test(f.name) || f.type.startsWith('text/')) return f.text();
    throw Error('Choisis un fichier Word (.docx) ou texte (.txt), ou colle ton cours.');
  }
  self.Cours = { definitions, questions, lire };
})();
