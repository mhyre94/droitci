/* La boule de Cortex : un cerveau dans une goutte de verre liquide.
   1. Une petite scène (cerveau, morceaux, cahiers) est dessinée dans un canvas 2D.
   2. Un shader WebGL la regarde à travers du verre : réfraction, reflets, irisation, gouttes qui fusionnent.
   Une seule boule pour toute l'app : elle déménage d'écran en écran. Sans WebGL, la scène s'affiche dans une boule simple.
   Tout s'arrête quand la boule est hors écran, l'app cachée, ou si le téléphone demande moins d'animations. */
(() => {
  const BORD = new Path2D('M20.6 60.4C19.8 59.5 18.7 58.9 17.9 58.2C17.1 57.5 16.6 56.9 15.9 56.1C15.3 55.3 14.4 54.4 14 53.4C13.6 52.4 13.7 51.1 13.8 50C13.8 48.9 13.8 47.9 14.1 46.8C14.4 45.7 15.3 44.4 15.7 43.5C16.1 42.6 16.5 42.3 16.5 41.3C16.6 40.3 16.1 38.6 16.1 37.5C16 36.4 16 35.5 16.2 34.6C16.5 33.6 17.2 32.7 17.6 31.8C18.1 30.9 18.2 29.7 19 29C19.8 28.2 21.4 27.7 22.5 27.3C23.5 26.8 24.3 26.3 25.4 26.2C26.5 26 28.1 26.8 28.9 26.3C29.7 25.8 29.5 24.2 30.2 23.3C30.8 22.4 32 21.5 32.8 20.8C33.5 20 34 19.4 34.9 18.9C35.8 18.4 37 17.9 38.2 17.7C39.4 17.5 40.8 17.5 42 17.6C43.1 17.7 44.1 18.1 45.1 18.4C46 18.6 46.6 19.1 47.5 19.1C48.4 19.1 49.5 19 50.5 18.6C51.4 18.2 52.1 17.1 53.2 16.6C54.2 16 55.7 15.6 56.8 15.5C57.9 15.3 58.6 15.4 59.6 15.6C60.7 15.9 62.1 16.5 63.1 16.8C64.2 17.2 65.1 17.1 65.9 17.6C66.8 18.1 67.6 19.1 68.3 20C68.9 20.8 69.1 22.4 69.9 22.9C70.7 23.4 72.1 22.9 73.2 23.1C74.3 23.2 75.5 23.3 76.6 23.7C77.7 24.1 78.9 24.8 79.8 25.5C80.7 26.2 81.4 27.1 82.1 28C82.7 28.9 83.2 29.7 83.5 30.7C83.9 31.8 84.1 33 84.3 34.1C84.4 35.2 84.3 36.2 84.6 37.1C84.9 38 85.5 38.6 86.1 39.4C86.6 40.3 87.4 41.3 87.9 42.2C88.3 43.2 88.5 44.2 88.8 45.4C89 46.5 89.6 48 89.5 49.1C89.5 50.3 88.8 51.4 88.4 52.3C88 53.3 87.7 54.2 87.1 55C86.6 55.9 85.6 56.5 85.2 57.4C84.8 58.2 84.8 59.1 84.5 60.1C84.3 61.1 84.2 62.2 83.9 63.3C83.6 64.5 83.2 65.8 82.6 66.8C82 67.9 81 69 80.3 69.8C79.6 70.6 79.1 71.2 78.3 71.6C77.4 72.1 76.2 72.6 75.1 72.6C74 72.7 72.8 72 71.7 72.1C70.6 72.2 69.5 72.8 68.6 73.4C67.8 73.9 67.3 75 66.5 75.6C65.7 76.2 64.6 76.5 63.9 77C63.3 77.5 62.4 77.7 62.4 78.4C62.4 79.1 63.2 80.3 63.8 81.2C64.4 82 66.3 82.8 66.2 83.6C66.1 84.4 64.4 85.7 63.3 86.1C62.3 86.6 61 86.4 59.9 86.4C58.8 86.4 57.4 86.5 56.6 86C55.8 85.5 55.8 84.3 55.2 83.4C54.7 82.5 53.7 81.5 53 80.6C52.3 79.6 51.8 78.8 51.2 78C50.5 77.1 50 76.2 49.2 75.3C48.4 74.5 47.3 73.2 46.4 72.8C45.4 72.4 44.5 72.5 43.5 72.7C42.5 72.9 41.2 73.6 40.2 73.9C39.2 74.1 38.5 74.2 37.5 74C36.4 73.8 35.2 73 34.1 72.6C32.9 72.3 31.7 72.4 30.8 71.8C29.9 71.2 29.2 70.1 28.6 69.2C28 68.3 28 67 27.3 66.5C26.5 66 25 66.5 24.2 66C23.3 65.6 22.8 64.6 22.2 63.6C21.6 62.7 21.3 61.3 20.6 60.4Z'), PLIS = new Path2D('M28.4 59.3C28.9 59.9 31.1 60.1 32.5 60.2C33.8 60.2 35.1 59.9 36.4 59.6C37.6 59.3 38.8 58.9 39.9 58.5C41 58.1 42.1 57.6 43.1 57.2C44.2 56.8 45.1 56.3 46.1 56.1C47.1 55.8 48 55.8 49.1 55.7C50.2 55.7 51.5 56 52.8 55.9C54.1 55.8 55.5 55.7 56.7 55.3C58 54.9 59.2 54.1 60.2 53.3C61.3 52.5 62.2 51.5 62.9 50.4C63.7 49.3 64.3 48.1 64.6 46.8C65 45.6 65.3 43.6 65 43C64.8 42.4 63.4 42.5 63 43C62.5 43.5 62.7 45.1 62.3 46.1C61.9 47.1 61.4 48 60.8 48.8C60.2 49.5 59.3 50.2 58.4 50.7C57.6 51.2 56.6 51.5 55.6 51.7C54.6 52 53.7 52.2 52.6 52.3C51.6 52.4 50.5 52.1 49.3 52.1C48.1 52.1 46.6 52.2 45.3 52.4C44 52.6 42.8 53 41.6 53.5C40.5 53.9 39.4 54.5 38.4 55C37.3 55.5 36.4 56.2 35.4 56.5C34.4 56.9 33.4 57.1 32.4 57.2C31.4 57.2 30.2 56.3 29.6 56.7C28.9 57 28 58.7 28.4 59.3ZM48 22.4C47.5 22.9 46.5 25.3 46.4 26.7C46.4 28.2 47.3 29.7 47.8 30.9C48.3 32.1 49 33.1 49.3 34.1C49.5 35.1 49.5 35.8 49.2 36.9C49 38 47.7 39.2 47.7 40.6C47.7 42 48.2 44.2 49 45.3C49.8 46.5 51.8 47.6 52.5 47.7C53.2 47.9 53.7 46.9 53.5 46.3C53.3 45.6 51.6 44.5 51.2 43.7C50.8 42.9 50.7 42.2 50.9 41.3C51.1 40.3 52 39.2 52.2 37.9C52.5 36.5 52.6 34.6 52.4 33.2C52.1 31.8 51.2 30.5 50.7 29.4C50.2 28.3 49.6 27.4 49.5 26.5C49.4 25.5 50.2 24.3 50 23.6C49.7 22.9 48.6 21.9 48 22.4ZM20.5 44.2C21.2 44.6 22.5 43.8 23.5 43.8C24.5 43.8 25.4 43.9 26.5 44.2C27.5 44.4 28.5 45.2 29.8 45.5C31 45.8 32.5 46 33.9 45.8C35.3 45.6 36.9 45.2 38 44.3C39.1 43.5 40.1 42.2 40.6 40.9C41.1 39.5 41.2 37.7 40.7 36.4C40.3 35.1 39.2 33.7 38 33C36.9 32.3 34.7 32 34 32.2C33.3 32.3 33.6 33.4 34 33.8C34.4 34.3 35.9 34.5 36.6 35.1C37.3 35.6 37.8 36.5 38 37.2C38.2 38 38 38.9 37.7 39.7C37.4 40.4 36.7 41.2 36 41.7C35.3 42.2 34.5 42.6 33.6 42.7C32.7 42.7 31.8 42.4 30.7 42.1C29.7 41.9 28.5 41.6 27.3 41.3C26.1 41.1 24.7 40.6 23.4 40.7C22.1 40.7 20 41.2 19.5 41.8C19 42.4 19.9 43.9 20.5 44.2ZM67.3 25.2C66.6 25.4 65 26.9 64.5 28.2C64 29.4 63.9 31.4 64.4 32.7C64.9 34 66.2 35.5 67.4 36.2C68.7 36.9 70.7 36.6 71.8 36.7C72.9 36.9 73.5 36.8 74.1 37.1C74.8 37.5 75.4 38.1 75.6 38.8C75.9 39.6 75.8 40.6 75.6 41.6C75.4 42.5 74.4 43.8 74.4 44.5C74.4 45.2 75 45.9 75.6 45.5C76.2 45.1 77.4 43.6 77.9 42.4C78.3 41.2 78.7 39.5 78.3 38.2C78 36.9 77 35.2 75.8 34.4C74.6 33.6 72.6 33.6 71.4 33.4C70.3 33.1 69.6 33.3 68.9 33C68.2 32.7 67.5 32.2 67.2 31.6C66.9 31 66.9 30.1 67.2 29.3C67.4 28.5 68.7 27.5 68.7 26.8C68.7 26.2 68 24.9 67.3 25.2ZM38.8 67.3C39.4 67.7 41.5 67.3 42.8 67.2C44 67.2 45.3 67 46.5 66.8C47.8 66.6 49 66.3 50.1 66.1C51.3 65.8 52.4 65.4 53.5 65.3C54.6 65.2 55.7 65.3 56.8 65.3C57.9 65.4 58.9 65.6 60.1 65.7C61.4 65.8 62.9 66 64.2 65.9C65.5 65.8 66.9 65.6 68.1 65.2C69.4 64.8 70.5 64.1 71.6 63.5C72.7 62.9 73.7 62.2 74.7 61.6C75.8 61.1 76.9 60.6 78 60.2C79.1 59.7 80.8 59.4 81.2 58.9C81.7 58.4 81.5 57.2 80.8 57.1C80.1 56.9 78.3 57.6 77.1 58.1C76 58.5 74.9 59.2 73.8 59.7C72.6 60.2 71.5 60.6 70.4 61C69.3 61.4 68.2 61.8 67.1 62.1C66.1 62.4 65 62.8 64 62.8C62.9 62.9 62 62.7 60.8 62.5C59.6 62.3 58.3 61.8 57 61.8C55.7 61.7 54.3 62 53 62.2C51.8 62.4 50.5 62.6 49.3 62.9C48.1 63.2 47 63.7 45.9 64C44.7 64.3 43.6 64.7 42.5 64.8C41.4 65 39.8 64.3 39.2 64.7C38.6 65.1 38.2 66.9 38.8 67.3Z');
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); };
  const ressort = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6 * x) * Math.cos(11 * x));
  const toile = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });

  /* ---------- Dessins préparés une seule fois ---------- */
  const K = 3; // pixels par unité ; le cerveau tient dans 100 unités
  const plume = (c) => { const x = c.getContext('2d'); x.scale(K, K); return x; };
  function cerveau(x, contour = true) {
    if (contour) { x.strokeStyle = '#fff'; x.lineWidth = 2.6; x.lineJoin = 'round'; x.stroke(BORD); }
    const g = x.createLinearGradient(20, 15, 80, 90); g.addColorStop(0, '#F39A55'); g.addColorStop(.55, '#E07B3E'); g.addColorStop(1, '#C95F2A');
    x.fillStyle = g; x.fill(BORD); x.fillStyle = '#B4551F'; x.fill(PLIS);
  }
  const entier = toile(100 * K); cerveau(plume(entier));
  // Huit morceaux : quatre par moitié, découpés autour de ces points.
  const GRAINES = [[24, 34], [38, 30], [27, 55], [42, 58], [60, 30], [76, 36], [62, 54], [80, 56]];
  const MORCEAUX = GRAINES.map(([gx, gy], i) => {
    const gauche = i < 4; let poly = gauche ? [[0, 0], [51, 0], [51, 100], [0, 100]] : [[51, 0], [100, 0], [100, 100], [51, 100]];
    GRAINES.forEach(([hx, hy], j) => { // demi-plan des points plus proches de cette graine que de l'autre
      if (i === j || (j < 4) !== gauche) return;
      const nx = hx - gx, ny = hy - gy, c = nx * (gx + hx) / 2 + ny * (gy + hy) / 2 + .5 * Math.hypot(nx, ny), out = [];
      poly.forEach((p, k) => { const q = poly[(k + 1) % poly.length], a = p[0] * nx + p[1] * ny - c, b = q[0] * nx + q[1] * ny - c;
        if (a <= 0) out.push(p); if (a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
      poly = out;
    });
    const chemin = new Path2D(); poly.forEach((p, k) => chemin[k ? 'lineTo' : 'moveTo'](...p)); chemin.closePath();
    const plein = toile(100 * K), x = plume(plein); x.save(); x.clip(chemin); cerveau(x); x.restore();
    const arete = toile(100 * K), y = plume(arete); y.save(); y.clip(chemin); y.clip(BORD); y.strokeStyle = '#fff'; y.lineWidth = 3; y.stroke(chemin); y.restore();
    return { plein, arete, x: gx, y: gy, moitie: gauche ? -1 : 1, angle: [3.9, 4.6, 2.5, 1.7, 5.4, 6.2, .9, .15][i], k: i };
  });
  const CAHIERS = [['#F4F1E8', '#B9B3A2'], ['#5AA9E6', '#2C6C9E'], ['#7BD8A5', '#2F8A5B'], ['#F2C14E', '#A87A16'], ['#EF7FA7', '#A93A64']].map(([c, d]) => {
    const t = toile(40 * K), x = plume(t); x.translate(20, 20);
    x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-9, -12, 21, 26, 2); x.fill();
    x.fillStyle = c; x.beginPath(); x.roundRect(-11, -14, 21, 26, 2.4); x.fill();
    x.fillStyle = '#ffffffcc'; x.beginPath(); x.roundRect(-5, -9, 11, 7, 1.2); x.fill();
    x.strokeStyle = d; x.lineWidth = 1.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(-3, -6.6); x.lineTo(4, -6.6); x.moveTo(-3, -4.2); x.lineTo(1.5, -4.2); x.stroke();
    x.strokeStyle = '#DADDE2'; x.lineWidth = 1.5; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(-13.2, -11.4 + i * 4.2); x.lineTo(-9, -11.4 + i * 4.2); x.stroke(); }
    return t;
  });

  /* ---------- Shader ---------- */
  const SOMMET = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
  const FRAGMENT = `precision highp float; varying vec2 v;
  uniform sampler2D s; uniform float t, onde, taille, px, clair; uniform vec3 teinte; uniform vec2 goutte, goutte2, regard; uniform vec2 rayons;
  float fus(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
  float forme(vec2 p) {
    float a = atan(p.y, p.x), w = .012 + onde * .07;
    float r = taille * (1. + w * (.5 * sin(a * 3. + t * 1.9) + .32 * sin(a * 5. - t * 2.7) + .3 * sin(a * 2. + t * 1.1)));
    return fus(fus(length(p) - r, length(p - goutte) - rayons.x, .16), length(p - goutte2) - rayons.y, .13);
  }
  vec4 lis(vec2 p) { return texture2D(s, p * .5 + .5); }
  void main() {
    vec2 p = v; float d = forme(p);
    vec4 dehors = lis(p) * step(.0, d);
    float bord = smoothstep(px, -px, d);
    float lueur = exp(-max(d, 0.) * 9.) * .2 * (1. - clair * .6);
    vec4 c = dehors + vec4(teinte * lueur, lueur * .5) * (1. - dehors.a);
    if (bord > 0.) {
      vec2 e = vec2(.006, 0.);
      vec2 g = normalize(vec2(forme(p + e) - forme(p - e), forme(p + e.yx) - forme(p - e.yx)) + 1e-5);
      float h = clamp(1. + d / max(taille, .05), 0., 1.), z = sqrt(max(0., 1. - h * h));
      vec3 n = normalize(vec3(g * h, z + .02));
      float f = pow(1. - z, 2.4);
      // réfraction : la lentille grossit au centre et écrase les bords ; un courant fait onduler l'intérieur
      vec2 flux = vec2(sin(p.y * 7. + t * 1.3), cos(p.x * 6. - t * 1.1)) * (.006 + onde * .022);
      vec2 dev = -g * f * .34 * taille + flux - p * .06 * z;
      vec4 im = lis(p + dev); im.r = lis(p + dev * 1.12 + n.xy * .006).r; im.b = lis(p + dev * .88 - n.xy * .006).b;
      vec3 iris = .5 + .5 * cos(6.283 * (f * .8 + atan(p.y, p.x) * .159 + t * .045 + vec3(0., .33, .62)));
      vec3 corps = mix(teinte, iris, .38 * f + .12);
      float alpha = mix(.10, .16, clair) + f * .52;
      // l'arrière de la boule renvoie la lumière en bas, comme une bille
      float caust = pow(max(0., dot(n, normalize(vec3(.42, -.72, .35)))), 5.) * .55;
      vec4 r = vec4(corps * alpha, alpha);
      r = im + r * (1. - im.a * .86);
      r.rgb += corps * caust * .6;
      vec3 lum = normalize(vec3(-.45 + regard.x, .62 + regard.y, .62));
      float sp = pow(max(0., dot(n, lum)), 70.), fen = smoothstep(.80, .93, dot(n, normalize(lum + vec3(-.06, .12, -.12)))) * .20;
      float liser = smoothstep(.90, .985, h) * (.35 + .65 * abs(dot(g, normalize(vec2(-.6, .8)))));
      float ecl = sp * .95 + fen + liser * mix(.62, .4, clair);
      r.rgb += ecl; r.a = clamp(r.a + ecl * .9 + caust * .25, 0., 1.);
      c = mix(c, min(r, vec4(1.)), bord);
    }
    gl_FragColor = vec4(min(c.rgb, vec3(max(c.a, 0.))), c.a);
  }`;

  /* ---------- La boule ---------- */
  const el = toile(2), scene = toile(2), sx = scene.getContext('2d');
  el.className = 'orbe'; el.setAttribute('aria-hidden', 'true');
  let gl = null, U = {}, x2 = null;
  function preparerGL() {
    gl = el.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) { x2 = el.getContext('2d'); return; }
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); }
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const [k, v] of [['MIN_FILTER', gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v);
    U = Object.fromEntries(['t', 'onde', 'taille', 'px', 'clair', 'teinte', 'goutte', 'goutte2', 'regard', 'rayons'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  }
  el.addEventListener('webglcontextlost', (e) => e.preventDefault());
  el.addEventListener('webglcontextrestored', () => { preparerGL(); image(); });

  const REPOS = [.88, .62, .34], TEINTES = { juste: [.35, .95, .6], faux: [1, .36, .28], question: [.4, .66, 1] };
  const B = { t: 0, onde: 0, vOnde: 0, taille: .66, teinte: [...REPOS], but: REPOS, deux: 0, eclats: 0, butDeux: 0, butEclats: 0, saut: 0, secoue: 0, gonfle: 0, cahiers: [], regard: [0, 0], butRegard: [0, 0], visible: true };
  let finesse = 1, lent = 0, dernier = 0, boucle = 0, actif = 0, horloges = [];
  const plusTard = (ms, f) => horloges.push(setTimeout(f, ms));
  const stop = () => { horloges.forEach(clearTimeout); horloges = []; };
  const choc = (f) => { B.vOnde += f * 9; reveiller(1200); };
  const cahier = (duree = .95, depart = Math.random() * 6.28) => { B.cahiers.push({ t: 0, duree, a: depart, sens: Math.random() < .5 ? -1 : 1, k: Math.floor(Math.random() * CAHIERS.length) }); reveiller(duree * 1000 + 700); };

  function peindre() { // la scène vue par le verre ; 2 unités = largeur du canvas
    const c = scene.width; sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, c, c);
    const u = c / 2, ech = B.taille * 1.38 * (1 + B.gonfle * .16 + Math.sin(B.t * 1.7) * .018) / 100, deux = B.deux, ecl = B.eclats;
    const place = (dx, dy, rot, e = 1) => { sx.setTransform(u * ech * e * Math.cos(rot), u * ech * e * Math.sin(rot), -u * ech * e * Math.sin(rot), u * ech * e * Math.cos(rot), u + dx * u, u + dy * u); };
    const X = B.secoue * Math.sin(B.t * 34) * .09, Y = Math.sin(B.t * 1.3) * .012 - B.saut * .2, R = B.secoue * Math.sin(B.t * 34) * .14 + Math.sin(B.t * .9) * .03;
    if (deux < .01 && ecl < .01) { place(X, Y, R); sx.drawImage(entier, -51, -51, 100, 100); }
    else {
      const pos = MORCEAUX.map((m) => {
        const tour = m.angle + B.t * .75, ray = B.taille * (.60 + .07 * Math.sin(B.t * 2 + m.k * 1.7)), cx = (m.x - 51) * ech, cy = (m.y - 51) * ech;
        const ax = cx + m.moitie * deux * B.taille * .2, ay = cy + m.moitie * deux * .025;
        return { m, x: X + ax + (Math.cos(tour) * ray - ax) * ecl, y: Y + ay + (Math.sin(tour) * ray - ay) * ecl, r: R + m.moitie * deux * .16 * (1 - ecl) + ecl * Math.sin(B.t * 1.4 + m.k) * .7 };
      });
      sx.setTransform(1, 0, 0, 1, 0, 0); sx.lineCap = 'round';
      if (ecl > .15) { // synapses entre les morceaux
        for (let i = 0; i < 8; i++) for (const j of [(i + 1) % 8, (i + 3) % 8]) { const a = pos[i], b = pos[j], p = .5 + .5 * Math.sin(B.t * 6 + i * 2 + j);
          sx.strokeStyle = `rgba(255,226,170,${ecl * (.18 + .5 * p)})`; sx.lineWidth = c * .006; sx.beginPath(); sx.moveTo(u + a.x * u, u + a.y * u); sx.quadraticCurveTo(u, u, u + b.x * u, u + b.y * u); sx.stroke(); }
        const g = sx.createRadialGradient(u, u, 0, u, u, u * .3 * ecl + 1); g.addColorStop(0, `rgba(255,240,205,${ecl})`); g.addColorStop(.25, `rgba(255,170,80,${ecl * .6})`); g.addColorStop(1, 'rgba(255,140,50,0)'); sx.fillStyle = g; sx.fillRect(0, 0, c, c);
      } else if (deux > .1) { // arcs électriques entre les deux moitiés
        sx.strokeStyle = `rgba(255,240,205,${deux * (1 - ecl)})`; sx.lineWidth = c * .008;
        for (let k = -1; k <= 1; k++) { sx.beginPath(); for (let i = 0; i <= 6; i++) sx[i ? 'lineTo' : 'moveTo'](u + (X + (i / 3 - 1) * deux * B.taille * .24) * u, u + (Y + k * .16 * B.taille + (i % 6 ? Math.sin(B.t * 47 + i * 9 + k * 5) * .035 : 0)) * u); sx.stroke(); }
      }
      for (const p of pos) { place(p.x, p.y, p.r, 1 - ecl * .22); const o = [-p.m.x, -p.m.y, 100, 100]; sx.drawImage(p.m.plein, ...o); sx.globalAlpha = borne(ecl * 2); sx.drawImage(p.m.arete, ...o); sx.globalAlpha = 1; }
    }
    for (const k of B.cahiers) { // spirale vers le centre, avalée au bout
      const q = k.t / k.duree, e = q * q * (1.6 - .6 * q), ray = .8 * (1 - e), a = k.a + k.sens * e * 3.4, t = .0115 * (B.taille / .66) * (1 - doux((q - .72) / .28) * .85) * doux(q * 7);
      const rot = k.sens * q * 5 + k.a; sx.globalAlpha = doux(q * 6);
      sx.setTransform(u * t * Math.cos(rot), u * t * Math.sin(rot), -u * t * Math.sin(rot), u * t * Math.cos(rot), u + Math.cos(a) * ray * u, u + Math.sin(a) * ray * u);
      sx.drawImage(CAHIERS[k.k], -20, -20, 40, 40); sx.globalAlpha = 1;
    }
    sx.setTransform(1, 0, 0, 1, 0, 0);
  }
  function image() {
    const c = el.clientWidth ? Math.round(el.clientWidth * Math.min(2, devicePixelRatio || 1) * finesse) : 0;
    if (!c) return;
    if (el.width !== c) { el.width = el.height = c; scene.width = scene.height = Math.min(c, 512); }
    peindre();
    const clair = getComputedStyle(document.documentElement).colorScheme === 'light';
    if (!gl) { x2.clearRect(0, 0, c, c); x2.fillStyle = '#ffffff1f'; x2.strokeStyle = '#ffffff90'; x2.lineWidth = c * .008; x2.beginPath(); x2.arc(c / 2, c / 2, c / 2 * B.taille, 0, 7); x2.fill(); x2.stroke(); x2.drawImage(scene, 0, 0, c, c); return; }
    if (gl.isContextLost()) return;
    gl.viewport(0, 0, c, c); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
    const a = B.t * .8, b = -B.t * .55 + 2, o = B.taille * (1.06 + .1 * Math.sin(B.t * .9)), o2 = B.taille * (1.0 + .16 * Math.sin(B.t * .7 + 1));
    gl.uniform1f(U.t, B.t); gl.uniform1f(U.onde, Math.abs(B.onde)); gl.uniform1f(U.taille, B.taille); gl.uniform1f(U.px, 1.5 / c * 2); gl.uniform1f(U.clair, clair ? 1 : 0);
    gl.uniform3fv(U.teinte, B.teinte); gl.uniform2f(U.goutte, Math.cos(a) * o, Math.sin(a) * o); gl.uniform2f(U.goutte2, Math.cos(b) * o2, Math.sin(b) * o2);
    gl.uniform2f(U.rayons, .105 * B.taille / .66, .06 * B.taille / .66); gl.uniform2fv(U.regard, B.regard);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function avancer(dt) {
    B.t += dt; const vers = (a, b, v) => a + (b - a) * (1 - Math.exp(-v * dt));
    B.vOnde += (-120 * B.onde - 7 * B.vOnde) * dt; B.onde = borne(B.onde + B.vOnde * dt, -1.4, 1.4);
    B.teinte = B.teinte.map((v, i) => vers(v, B.but[i], 7)); B.regard = B.regard.map((v, i) => vers(v, B.butRegard[i], 6));
    B.deux = vers(B.deux, B.butDeux, 11); B.eclats = vers(B.eclats, B.butEclats, 6.5);
    B.saut = vers(B.saut, 0, 5); B.secoue = vers(B.secoue, 0, 4.5); B.gonfle = vers(B.gonfle, 0, 7);
    for (const k of B.cahiers) { const av = k.t / k.duree; k.t += dt; const ap = k.t / k.duree; if (av < .42 && ap >= .42) B.vOnde += 4; if (ap >= 1) { B.gonfle = 1; B.vOnde += 5; } }
    B.cahiers = B.cahiers.filter((k) => k.t < k.duree);
  }
  function tourner(t) {
    boucle = 0;
    if (!el.isConnected || document.hidden || !B.visible) return;
    const vif = t < actif, dt = Math.min(.05, (t - dernier) / 1000);
    if (vif && finesse === 1) { lent = t - dernier > 28 ? lent + 1 : Math.max(0, lent - .5); if (lent > 14) finesse = .6; } // téléphone à la peine : moins de pixels, même mouvement
    if (vif || t - dernier > 30) { dernier = t; avancer(dt); image(); } // 60 images/s en action, 30 au repos : la batterie compte
    boucle = requestAnimationFrame(tourner);
  }
  function reveiller(ms = 0) { actif = Math.max(actif, performance.now() + ms); if (!boucle && !calme) { dernier = performance.now() - 16; boucle = requestAnimationFrame(tourner); } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reveiller(); });
  if ('IntersectionObserver' in self) new IntersectionObserver((l) => { B.visible = l[l.length - 1].isIntersecting; if (B.visible) reveiller(); }).observe(el);

  const recoller = () => { B.butDeux = B.butEclats = 0; B.but = REPOS; };
  function eclater(tenir = 1900) { stop(); B.butDeux = 1; choc(.6); plusTard(420, () => { B.butEclats = 1; choc(1); }); plusTard(420 + tenir, () => { recoller(); reveiller(1200); }); plusTard(700 + tenir, () => { choc(.7); B.gonfle = .8; }); reveiller(tenir + 1600); }
  function humeur(h) {
    if (calme) return; stop(); recoller(); B.but = TEINTES[h] || REPOS; choc(h === 'juste' ? 1.1 : .8);
    if (h === 'juste') { B.saut = 1; B.gonfle = 1; cahier(.75); cahier(.95); }
    if (h === 'faux') { B.secoue = 1; B.butDeux = .8; plusTard(750, () => { B.butDeux = 0; reveiller(600); }); }
    if (h === 'question') { B.gonfle = 1; plusTard(300, () => { B.gonfle = 1; choc(.8); }); plusTard(600, () => { B.gonfle = 1; }); }
    plusTard(1500, () => { B.but = REPOS; }); reveiller(1800);
  }
  // Petites surprises au repos, pour qu'elle ait l'air vivante.
  setInterval(() => { if (calme || document.hidden || !el.isConnected || !B.visible || B.butDeux || el.closest('#ouverture')) return; const d = Math.random(); if (d < .5) cahier(1.3); else if (d < .68) eclater(1500); else choc(.6); }, 6500);
  // Le reflet suit le doigt.
  addEventListener('pointermove', (e) => { B.butRegard = [(e.clientX / innerWidth - .5) * .6, -(e.clientY / innerHeight - .5) * .6]; }, { passive: true });

  preparerGL();
  self.Orbe = {
    el, calme, humeur, eclater, cahier, choc, B, reveiller,
    ouvre: false,
    placer() { if (!this.ouvre) this.poser(document.querySelector('#vue .vivant')); },
    poser(place) { if (place && el.parentNode !== place) { place.append(el); B.visible = true; } image(); reveiller(300); },
    /* Naissance, cahiers, deux moitiés, huit morceaux. Renvoie la durée avant l'éclatement final. */
    spectacle() {
      stop(); recoller(); Object.assign(B, { taille: .02, deux: 0, eclats: 0, cahiers: [] }); const t0 = performance.now();
      const naitre = () => { const q = (performance.now() - t0) / 800; B.taille = Math.max(.02, .62 * ressort(q)); if (q < 1) requestAnimationFrame(naitre); }; naitre();
      reveiller(4200); [450, 640, 830, 1020, 1210].forEach((ms, i) => plusTard(ms, () => cahier(.72, i * 2.5)));
      plusTard(2000, () => { B.butDeux = 1; choc(1); }); plusTard(2550, () => { B.butEclats = 1; choc(1.4); });
      return 3350;
    },
    renaitre() { stop(); recoller(); Object.assign(B, { deux: 1, eclats: 1, cahiers: [], taille: .66 }); choc(1.2); reveiller(1500); },
    // Un point par question : le disque de l'accueil et l'éclatement de l'ouverture partagent ces positions.
    points: (n) => [...Array(n)].map((_, i) => ({ a: i * 2.399963 % (2 * Math.PI), r: Math.sqrt(.36 + .64 * (i + .5) / n) })).sort((p, q) => p.a - q.a),
  };
})();
