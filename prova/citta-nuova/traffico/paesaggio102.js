// Paesaggio 102 e 103: luce, foschia, cielo, montagne, acqua, nuvole, prati e sfocatura di movimento, per le due città.
// Idee riprese dal gioco Flight Fighter, riscritte leggere: nessuna passata in più, due sole texture generate qui.

const LATO = 256;

// Rumore a valori ripetibile (periodo intero), senza toccare il generatore casuale della città.
function reticolo(seme) {
  const t = new Float32Array(65536);
  let s = seme >>> 0;
  for (let i = 0; i < t.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; t[i] = s / 4294967296; }
  return (x, y, per) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const g = (a, b) => t[((((a % per) + per) % per) * 251 + (((b % per) + per) % per) * 7919 + per * 31) & 65535];
    const a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

// R nuvolosità larga, G chiome (celle), B creste, A grana fine; seconda texture: pendenze delle onde.
export function creaRumori(THREE) {
  const r = reticolo(10201), px = new Uint8Array(LATO * LATO * 4), h = new Float32Array(LATO * LATO);
  const fbm = (x, y, per, ott) => { let v = 0, a = .5, s = 0; for (let o = 0; o < ott; o++) { v += a * r(x * per, y * per, per); s += a; per *= 2; a *= .5; } return v / s; };
  // Rumore a erosione (103): creste sommate, ma ogni dettaglio si spegne dove il pendio è già ripido.
  // Nascono canaloni e speroni invece di gobbe uguali. Costa solo qui, una volta all'avvio.
  const eroso = (u, v, per, ott) => {
    let q = 0, a = .5, tot = 0, dx = 0, dy = 0;
    for (let o = 0; o < ott; o++) {
      const x = u * per, y = v * per, h = r(x, y, per), gx = (r(x + .03, y, per) - h) / .03, gy = (r(x, y + .03, per) - h) / .03;
      dx += gx * a * 1.6; dy += gy * a * 1.6;
      const c = 1 - Math.abs(2 * h - 1);
      q += a * c * c / (1 + 1.4 * (dx * dx + dy * dy)); tot += a; per *= 2; a *= .5;
    }
    return q / tot;
  };
  const celle = 18, punti = [];
  for (let j = 0; j < celle; j++) for (let i = 0; i < celle; i++) punti.push([(i + .15 + .7 * r(i + .5, j + .5, 64)) / celle, (j + .15 + .7 * r(i + 30.5, j + 7.5, 64)) / celle]);
  for (let y = 0; y < LATO; y++) for (let x = 0; x < LATO; x++) {
    const u = x / LATO, v = y / LATO, k = y * LATO + x;
    const ci = Math.floor(u * celle), cj = Math.floor(v * celle);
    let d2 = 9;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const p = punti[((cj + b + celle) % celle) * celle + (ci + a + celle) % celle];
      let dx = Math.abs(p[0] - u), dy = Math.abs(p[1] - v); if (dx > .5) dx = 1 - dx; if (dy > .5) dy = 1 - dy;
      d2 = Math.min(d2, dx * dx + dy * dy);
    }
    const creste = eroso(u + .31, v + .17, 5, 5);
    h[k] = fbm(u, v, 6, 4) * .7 + (1 - Math.abs(2 * r(u * 11, v * 11, 11) - 1)) * .3;
    px[k * 4] = 255 * Math.max(0, Math.min(1, (fbm(u, v, 4, 5) - .5) * 1.7 + .5));
    px[k * 4 + 1] = 255 * Math.max(0, 1 - Math.sqrt(d2) * celle * 1.15);
    px[k * 4 + 2] = 255 * Math.max(0, Math.min(1, (creste - .10) * 1.75));
    px[k * 4 + 3] = 255 * fbm(u + .5, v + .5, 32, 3);
  }
  const on = new Uint8Array(LATO * LATO * 4), f = v => Math.max(0, Math.min(255, 127.5 + v * 127.5 * 9));
  for (let y = 0; y < LATO; y++) for (let x = 0; x < LATO; x++) {
    const k = (y * LATO + x) * 4, H = (a, b) => h[((b + LATO) % LATO) * LATO + (a + LATO) % LATO];
    on[k] = f(H(x + 1, y) - H(x - 1, y)); on[k + 1] = f(H(x, y + 1) - H(x, y - 1)); on[k + 2] = h[k / 4] * 255; on[k + 3] = 255;
  }
  const tex = (dati, aniso) => {
    const t = new THREE.DataTexture(dati, LATO, LATO); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
  };
  return { rumore: tex(px, 1), onde: tex(on, 2), campo: (x, z, s) => fbm(((x / s) % 1 + 1) % 1, ((z / s) % 1 + 1) % 1, 6, 4), eroso: (x, z, s) => eroso(((x / s) % 1 + 1) % 1, ((z / s) % 1 + 1) % 1, 6, 4) };
}

// Da chiamare subito dopo la creazione del renderer: foschia in profondità e colori meno slavati per tutti i materiali.
export function preparaColori102(THREE) {
  const C = THREE.ShaderChunk;
  // Valgono per ogni pixel della città: niente exp e pow. e^-k con k = 0,972x + 0,378x² come (1 - k/16)^16, scarto massimo 0,02.
  C.fog_fragment = C.fog_fragment.replace("float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );",
    "float x102 = max( 0.0, vFogDepth - fogNear * 0.6 ) / fogFar, k102 = max( 0.0, 1.0 - x102 * ( .06075 + .023625 * x102 ) ); k102 *= k102; k102 *= k102; k102 *= k102; k102 *= k102; float fogFactor = 1.0 - k102;");
  // Saturazione +7 % dentro la matrice finale ACES, già calcolata per ogni pixel: costo zero.
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(/(ACESOutputMat = mat3\()([\s\S]*?)(\n\t\);)/, (_, a, corpo, z) => {
    const n = corpo.replace(/\/\/.*$/gm, "").match(/-?\d+\.\d+/g).map(Number), col = [];
    for (let c = 0; c < 9; c += 3) { const v = n.slice(c, c + 3), l = v[0] * .2126 + v[1] * .7152 + v[2] * .0722; col.push(`vec3( ${v.map(q => (q * 1.07 - l * .07).toFixed(6)).join(", ")} )`); }
    return `${a} ${col.join(", ")} ${z}`;
  });
}

// Suddivide la griglia dei monti, la ammorbidisce in quota e aggiunge creste. Sotto i 45 m resta com'era: lì poggiano le casette.
function geometriaMonti(THREE, vecchia, campo, eroso, giri) {
  const p = vecchia.attributes.position, mappa = new Map(); let V = [], T = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.round(x * 20) + "|" + Math.round(y * 20) + "|" + Math.round(z * 20);
    if (!mappa.has(k)) { mappa.set(k, V.length); V.push([x, y, z]); }
    T.push(mappa.get(k));
  }
  const liscia = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  for (let g = 0; g < giri; g++) {
    const lati = new Map(), N = [];
    const medio = (a, b) => {
      const k = a < b ? a * 1048576 + b : b * 1048576 + a; let m = lati.get(k);
      if (m === undefined) { m = V.length; V.push([(V[a][0] + V[b][0]) / 2, (V[a][1] + V[b][1]) / 2, (V[a][2] + V[b][2]) / 2]); lati.set(k, m); }
      return m;
    };
    for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i], T[i + 1], T[i + 2]], d = medio(a, b), e = medio(b, c), f = medio(c, a); N.push(a, d, f, d, b, e, f, e, c, d, e, f); }
    T = N;
    // Ammorbidimento: media dei vicini, i bordi aperti restano fermi.
    const uso = new Map(), somma = V.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < T.length; i += 3) for (let j = 0; j < 3; j++) { const a = T[i + j], b = T[i + (j + 1) % 3], k = a < b ? a * 1048576 + b : b * 1048576 + a; uso.set(k, (uso.get(k) || 0) + 1); for (const [q, w] of [[a, b], [b, a]]) { const s = somma[q]; s[0] += V[w][0]; s[1] += V[w][1]; s[2] += V[w][2]; s[3]++; } }
    const bordo = new Set(); for (const [k, n] of uso) if (n < 2) { bordo.add(Math.floor(k / 1048576)); bordo.add(k % 1048576); }
    V = V.map((v, i) => { const q = liscia(45, 110, v[1]) * .62, s = somma[i]; return bordo.has(i) || !q ? v : [v[0] + (s[0] / s[3] - v[0]) * q, v[1] + (s[1] / s[3] - v[1]) * q, v[2] + (s[2] / s[3] - v[2]) * q]; });
    if (g === giri - 1) for (let i = 0; i < V.length; i++) {
      const v = V[i], q = liscia(50, 260, v[1]); if (!q || bordo.has(i)) continue;
      const c = 1 - Math.abs(2 * campo(v[0], v[2], 1150) - 1), d = campo(v[0] + 400, v[2], 420) - .5;
      v[1] = Math.max(48, v[1] * (1 + .10 * q) + q * ((c - .72) * 170 + d * 50 + (eroso(v[0], v[2] + 300, 900) - .30) * 190));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(V.flat(), 3)); g.setIndex(T); g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}

// Aggiunge codice a un materiale esistente senza perdere le modifiche precedenti.
function avvolgi(m, chiave, uniformi, fn) {
  const prima = m.onBeforeCompile, cache = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) { prima?.call(this, s, r); Object.assign(s.uniforms, uniformi); fn(s); };
  m.customProgramCacheKey = function () { return (cache ? cache.call(this) : "") + "|" + chiave; };
  m.needsUpdate = true;
}
const mondo = (s, nome, conNormale) => {
  const dich = `varying vec3 ${nome};\n` + (conNormale ? `varying vec3 ${nome}N;\n` : "");
  s.vertexShader = dich + s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
{ vec4 q102 = vec4( transformed, 1.0 ); vec3 n102 = objectNormal;
#ifdef USE_INSTANCING
q102 = instanceMatrix * q102; n102 = mat3( instanceMatrix ) * n102;
#endif
${nome} = ( modelMatrix * q102 ).xyz; ${conNormale ? `${nome}N = mat3( modelMatrix ) * n102;` : ""} }`);
  s.fragmentShader = dich + s.fragmentShader;
};

// 107: posizione nel mondo ricavata da ciò che il materiale passa già (vViewPosition): nessun dato in più per vertice.
const MONDO107 = "( cameraPosition - vViewPosition * mat3( viewMatrix ) )";

// Ridisegna le facciate sulle stesse finestre (la tela notturna resta allineata): vetro più stretto, persiane, cornici.
// Il canale A dice quanto il colore del muro tinge il punto: prima tingeva anche vetri e cornici.
function telaFacciata(THREE, mat, L, H, finestre, taglio, fasce) {
  const src = mat.map?.image, notte = mat.emissiveMap?.image;
  if (!src?.getContext || !notte?.getContext) return false;
  const k = src.width / L, nuova = () => { const t = document.createElement("canvas"); t.width = src.width; t.height = src.height; const c = t.getContext("2d", { willReadFrequently: true }); c.scale(k, k); return c; };
  const c = nuova(), a = nuova(), n = nuova();
  const dip = (x, y, w, h, col, tinta) => { c.fillStyle = col; c.fillRect(x, y, w, h); if (tinta !== undefined) { const q = Math.round(tinta * 255); a.fillStyle = `rgb(${q},${q},${q})`; a.fillRect(x, y, w, h); } };
  dip(0, 0, L, H, "#f6f1e6", 1);
  n.fillStyle = "#000"; n.fillRect(0, 0, L, H);
  for (const [y, h] of fasce) { dip(0, y, L, h, "#f1ebdf", .3); dip(0, y + h, L, 1.6, "rgba(70,55,45,.22)"); }
  for (const [x, y, w, h] of finestre) {
    const v = w * taglio, x0 = x + (w - v) / 2, pw = Math.min(8.5, (w - v) / 2 + (taglio > .6 ? 3.5 : -1));
    dip(x0 - pw - 1.6, y + 1.2, pw + 1, h + 1.6, "rgba(60,48,42,.28)"); dip(x0 + v + 1.4, y + 1.2, pw + 1.4, h + 1.6, "rgba(60,48,42,.28)");
    dip(x0 - 2, y - 2.6, v + 4, h + 4, "#f3eee3", .1);
    dip(x0 - 3.4, y - 4.4, v + 6.8, 2, "#fbf7ee", .1); dip(x0 - 3.4, y - 2.4, v + 6.8, .9, "rgba(60,48,42,.30)");
    for (const px of [x0 - pw - 1.2, x0 + v + 1.2]) {
      dip(px, y - .6, pw, h + 1, "#5f7a6c", .22);
      for (let r = y + 1.6; r < y + h - 1; r += 2.2) dip(px + 1, r, pw - 2, .9, "rgba(28,40,36,.34)");
      dip(px, y + h * .5 - .8, pw, 1.6, "#6b8778", .22);
    }
    c.drawImage(src, x0 * k, y * k, v * k, h * k, x0, y, v, h); n.drawImage(notte, x0 * k, y * k, v * k, h * k, x0, y, v, h);
    a.fillStyle = "#000"; a.fillRect(x0, y, v, h);
    dip(x0, y, v, h, "rgba(38,62,84,.26)"); dip(x0, y, v, 2.2, "rgba(20,26,34,.42)"); dip(x0, y, 1.3, h, "rgba(20,26,34,.30)");
    dip(x0 - 3.6, y + h + 1, v + 7.2, 2.4, "#fbf7ee", .1); dip(x0 - 3.2, y + h + 3.4, v + 6.4, 1.5, "rgba(60,48,42,.32)");
  }
  const W = src.width, A = src.height, di = c.getImageData(0, 0, W, A), ma = a.getImageData(0, 0, W, A).data, dati = new Uint8Array(di.data.buffer);
  for (let i = 0; i < dati.length; i += 4) dati[i + 3] = ma[i];
  const t = new THREE.DataTexture(dati, W, A), v = mat.map;
  for (const q of ["wrapS", "wrapT", "anisotropy", "colorSpace"]) t[q] = v[q];
  t.flipY = v.flipY; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  mat.emissiveMap.image = n.canvas; mat.emissiveMap.needsUpdate = true;
  mat.map = t; v.dispose();
  return true;
}

export function installaPaesaggio102(o) {
  const { THREE, scena, cielo, NOTTE, livello, inverno, neve } = o, bassa = livello === "bassa";
  const { rumore, onde, campo, eroso } = o.rumori || creaRumori(THREE);
  const cu = cielo.material.uniforms, tempo = { value: 0 }, giorno = o.uno ? { value: 1 } : NOTTE.uGiorno28 || { value: 1 }, uNeve = { value: neve() }, uCop = { value: .5 };
  const comuni = { uRum: { value: rumore }, uOnde: { value: onde }, uT102: tempo, uG102: giorno, uCielo: cu.cielo, uOriz: cu.orizzonte, uSole102: cu.sole, uNeve102: uNeve, uCop102: uCop };
  const testa = "uniform sampler2D uRum, uOnde;\nuniform float uT102, uG102, uNeve102, uCop102;\nuniform vec3 uCielo, uOriz, uSole102;\n";
  const fatto = { monti: 0, prati: 0 };

  // Foschia che si scalda verso il sole (diffusione della luce nell'aria): solo sulle montagne, dove si vede.
  const aria = v => `#ifdef USE_FOG
    { vec3 r102 = ${v} - cameraPosition; float s102 = max( 0., dot( r102 / max( 1., length( r102 ) ), normalize( uSole102 ) ) ); s102 *= s102; s102 *= s102;
      gl_FragColor.rgb += vec3( .20, .13, .04 ) * s102 * uG102 * min( 1., vFogDepth / 1600. ); }
    #endif`;
  // --- Montagne ---
  const monti = scena.getObjectByName("Stile 15 · montagne");
  if (monti) {
    const g = geometriaMonti(THREE, monti.geometry, campo, eroso, livello === "alta" ? 2 : 1);
    const m = new THREE.MeshLambertMaterial({ name: "stile15-montagne" }); // opache: il materiale con i riflessi costava di più senza differenze visibili
    m.userData.noPastello = true;
    avvolgi(m, "monti102", comuni, s => {
      mondo(s, "vM", true);
      s.fragmentShader = testa + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        vec2 p102 = vM.xz + vM.y * vec2( .55, .35 );
        vec4 a102 = texture2D( uRum, p102 / 1300. ), b102 = texture2D( uRum, p102 / 330. ), c102 = texture2D( uRum, mat2( .80, .60, -.60, .80 ) * p102 / 210. ), e102 = texture2D( uRum, mat2( .39, -.92, .92, .39 ) * ( p102 + b102.rb * 40. ) / 133. );
        float pend102 = normalize( vMN ).y, q102 = vM.y + ( a102.r - .5 ) * 130. + ( b102.r - .5 ) * 60.;
        vec3 prato102 = mix( vec3( .17, .26, .095 ), vec3( .29, .36, .15 ), b102.r );
        vec3 bosco102 = mix( vec3( .035, .085, .03 ), vec3( .125, .19, .075 ), max( c102.g, e102.g ) * .45 + b102.r * .30 + a102.r * .22 );
        vec3 alpe102 = mix( vec3( .23, .27, .10 ), vec3( .34, .34, .16 ), b102.r );
        float strati102 = texture2D( uRum, vec2( vM.y / 90. + b102.r * .5, ( vM.x + vM.z ) / 900. ) ).r;
        vec3 roccia102 = mix( vec3( .20, .19, .185 ), vec3( .47, .44, .40 ), strati102 * .6 + b102.b * .4 );
        vec3 col102 = mix( prato102, bosco102, smoothstep( 12., 48., q102 ) * smoothstep( .30, .50, a102.r * .8 + b102.r * .45 ) );
        col102 = mix( col102, alpe102, smoothstep( 290., 370., q102 ) );
        float r102 = max( smoothstep( 400., 500., q102 ), smoothstep( .74, .60, pend102 + ( b102.b - .5 ) * .12 ) * smoothstep( 70., 190., vM.y ) );
        col102 = mix( col102, roccia102, r102 );
        float nevi102 = smoothstep( -30., 45., q102 - mix( 560., 330., uNeve102 ) ) * smoothstep( .42, .66, pend102 + ( b102.r - .5 ) * .25 );
        col102 = mix( col102, vec3( .86, .90, .95 ), nevi102 );
        ${bassa ? "" : `// Rilievo: differenza verso il sole. Con dFdx si vedeva una trama a quadretti. Canale R: le chiome (G) sono su griglia e fanno una stuoia.
        { vec2 o102 = normalize( uSole102.xz + vec2( .001 ) ) * 9.;
          float d102 = mix( ( c102.r - texture2D( uRum, mat2( .80, .60, -.60, .80 ) * ( p102 + o102 ) / 210. ).r ) * 1.5, ( b102.b - texture2D( uRum, ( p102 + o102 ) / 330. ).b ) * 2.6, r102 );
          col102 *= clamp( 1. + d102 * ( 1. - nevi102 * .7 ) * smoothstep( 25., 70., vM.y ), .55, 1.5 ); }`}
        diffuseColor.rgb = col102;`).replace("#include <fog_fragment>", "#include <fog_fragment>\n" + aria("vM"));
    });
    NOTTE.registraEnv?.(m);
    monti.geometry = g; monti.material = m; fatto.monti = g.index.count / 3;
  }

  // City Lab 1: le montagne stanno in un materiale condiviso con altri oggetti, quindi si riconoscono da quota e distanza.
  if (o.uno?.monti) avvolgi(o.uno.monti, "monti103", comuni, s => {
    mondo(s, "vM");
    s.fragmentShader = testa + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      float monte103 = smoothstep( 330., 370., length( vM.xz ) ) * smoothstep( 9., 26., vM.y );
      if ( monte103 > 0. ) {
        vec2 p102 = vM.xz + vM.y * vec2( .55, .35 );
        vec4 a102 = texture2D( uRum, p102 / 760. ), b102 = texture2D( uRum, p102 / 210. ), c102 = texture2D( uRum, mat2( .80, .60, -.60, .80 ) * p102 / 130. );
        float q102 = vM.y + ( a102.r - .5 ) * 90. + ( b102.r - .5 ) * 45.;
        vec3 col102 = mix( vec3( .20, .29, .11 ), vec3( .32, .38, .17 ), b102.r );
        vec3 bosco102 = mix( vec3( .045, .10, .04 ), vec3( .15, .22, .09 ), c102.g * .5 + b102.r * .45 );
        col102 = mix( col102, bosco102, smoothstep( 14., 46., q102 ) * smoothstep( .28, .48, a102.r * .8 + b102.r * .45 ) );
        float r102 = smoothstep( 165., 235., q102 + ( b102.b - .4 ) * 60. );
        vec3 roccia102 = mix( vec3( .21, .20, .195 ), vec3( .50, .47, .43 ), b102.b * .7 + c102.r * .3 );
        col102 = mix( col102, roccia102, r102 );
        col102 = mix( col102, vec3( .86, .90, .95 ), smoothstep( -18., 26., q102 - mix( 275., 190., uNeve102 ) ) );
        ${bassa ? "" : `vec2 o102 = normalize( uSole102.xz + vec2( .001 ) ) * 6.;
        col102 *= clamp( 1. + ( b102.b - texture2D( uRum, ( p102 + o102 ) / 210. ).b ) * 2.2 * ( .35 + .65 * r102 ), .6, 1.45 );`}
        diffuseColor.rgb = mix( diffuseColor.rgb, col102, monte103 );
      }`).replace("#include <fog_fragment>", "#include <fog_fragment>\n" + aria("vM").replace("* uG102", "* uG102 * monte103"));
    fatto.monti = 1;
  });

  // --- Acqua: colore per profondità, riflesso del cielo, scintille e schiuma a riva. Di notte resta quella di prima. ---
  const lago = o.uno ? { material: o.uno.lago } : scena.getObjectByName("Lungolago · acqua");
  // City Lab 1 non ha la mappa delle profondità: il fondale scende allontanandosi dalla riva. Le fontane usano lo stesso materiale e restano com'erano.
  const dove103 = o.uno ? "vAcqua15.z > 140. && vAcqua15.y < .1" : "true", prof103 = o.uno ? "clamp( .13 + ( w.y - 185. ) / 330., .13, 1. )" : "texture2D( uProfondita15, w / 1400. + .5 ).r";
  // Di giorno il riflesso dell'ambiente del materiale verrebbe sostituito: si salta, ed è la parte più pesante dell'acqua.
  if (lago) avvolgi(lago.material, "acqua102", comuni, s => {
    if (o.uno) mondo(s, "vAcqua15");
    // 107: di giorno le vecchie onde (una quindicina di seni per punto) vengono coperte da quelle nuove: si calcolano solo al buio.
    const q107 = s.fragmentShader.replace(/float onda15=([\s\S]*?)float chiazza91=([\s\S]*?)float fine91=([\s\S]*?\*\.11\*chiazza91;)/, "float onda15=0.,chiazza91=0.,fine91=0.;\nif(uG102<.999){onda15=$1chiazza91=$2fine91=$3fine91*=smoothstep(300.,50.,vViewPosition.z);}");
    s.fragmentShader = q107.replace("{vec2 p99=vAcqua15.xz;", "if(uG102<.999){vec2 p99=vAcqua15.xz;");
    s.fragmentShader = testa + s.fragmentShader.replace("#include <lights_fragment_maps>", `if ( uG102 < .999 || ! ( ${dove103} ) ) {
      #include <lights_fragment_maps>
      }`).replace("#include <opaque_fragment>", `
      if ( uG102 > .001 && ${dove103} ) {
        vec3 aC = cameraPosition - vAcqua15; float d102 = length( aC ); vec3 V = aC / d102; vec2 w = vAcqua15.xz;
        // 107: le trame leggono coordinate ruotate e piegate dalla macchia larga (già letta): dall'alto non si vede più il quadro ripetuto.
        vec4 lento = texture2D( uRum, w / 710. + uT102 * .0008 );
        vec2 piega = ( lento.rb - vec2( .5, .35 ) ) * 46.;
        vec2 s1 = texture2D( uOnde, mat2( .921, -.389, .389, .921 ) * w / 23. + vec2( .021, .013 ) * uT102 ).rg - .5;
        vec3 larga = texture2D( uOnde, mat2( .485, .875, -.875, .485 ) * ( w + piega ) / 67. - vec2( .009, .012 ) * uT102 ).grb; vec2 s2 = larga.xy - .5; vec2 s3 = ( lento.gb - vec2( .35, .3 ) ) * .22;
        vec2 pe = s1 * .55 * smoothstep( 420., 40., d102 ) + s2 * .6 * smoothstep( 1300., 150., d102 ) + s3 * .5;
        vec3 n = normalize( vec3( -pe.x * .42, 1., -pe.y * .42 ) );
        float nv = max( dot( n, V ), .02 ), rd = max( 0., 1. - nv ), F = .03 + .52 * rd * rd * rd * rd * sqrt( rd );
        vec3 R = reflect( -V, n ); R.y = abs( R.y );
        vec3 rif = mix( mix( uOriz, uCielo, .45 ), uCielo, smoothstep( 0., .45, R.y ) );
        float prof = ${prof103}, chiazza = lento.r;
        prof = clamp( prof + ( chiazza - .5 ) * .18 * smoothstep( .05, .3, prof ), 0., 1. );
        vec3 corpo = mix( vec3( .060, .35, .40 ), vec3( .013, .160, .245 ), smoothstep( .02, .34, prof ) );
        corpo = mix( corpo, vec3( .008, .080, .155 ), smoothstep( .28, 1., prof ) );
        corpo *= .84 + .32 * chiazza + ( s1.x + s2.y ) * mix( .10, .30, smoothstep( 700., 120., d102 ) );
        corpo += vec3( .015, .10, .085 ) * smoothstep( .52, .80, larga.z ) * ( 1. - prof * .6 ) * mix( .25, 1., smoothstep( 600., 90., d102 ) ); // luce che attraversa la cresta dell'onda
        float ombra = clamp( luminance( reflectedLight.directDiffuse ) / max( .001, luminance( diffuseColor.rgb ) * .55 ), .55, 1. );
        vec3 c = mix( corpo * ombra, rif, F );
        vec3 H = normalize( V + normalize( uSole102 ) );
        float sc = max( dot( n, H ), 0. ); sc *= sc; sc *= sc; sc *= sc; sc *= sc; sc *= sc; float s32 = sc; sc *= sc; sc *= sc; c += vec3( 1., .90, .72 ) * sc * sc * sc * s32 * 2.4; // potenza 416
        float gr = texture2D( uRum, w / 17. + vec2( .006, -.004 ) * uT102 ).a, onda = .5 + .5 * sin( prof * 150. - uT102 * .55 + chiazza * 9. );
        float sch = smoothstep( .055, .0, prof ) * smoothstep( .50, .70, gr * .72 + onda * .30 );
        sch += smoothstep( .74, .80, larga.z ) * smoothstep( .54, .66, gr ) * .12 * smoothstep( 500., 90., d102 );
        c = mix( c, vec3( .86, .93, .93 ), clamp( sch, 0., 1. ) * .72 );
        outgoingLight = mix( outgoingLight, c, uG102 );
      }
      #include <opaque_fragment>`);
  });

  // --- Nuvole: più soffici, base piatta, chiare sopra e azzurrine sotto ---
  const nuvole = scena.getObjectByName("Stile 15 · nuvole");
  if (nuvole) {
    const parti = [], seg = livello === "alta" ? [16, 11] : [10, 7];
    for (const [r, x, y, z] of [[1.25, 0, .55, 0], [1.0, -1.25, .3, .1], [1.05, 1.2, .35, -.1], [.75, -2.2, .05, 0], [.72, 2.2, .1, .1], [.85, .55, 1.0, .25], [.7, -.65, .95, -.3], [.75, -.5, .1, .85], [.72, .8, .1, -.85], [.5, -2.85, -.1, .15], [.5, 2.85, -.08, -.1]])
      parti.push(new THREE.SphereGeometry(r, seg[0], seg[1]).translate(x, y, z));
    const g = o.unisci(parti), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < -.12) p.setY(i, -.12 + (p.getY(i) + .12) * .16);
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); g.computeBoundingSphere();
    nuvole.geometry = g; nuvole.computeBoundingSphere?.();
    avvolgi(nuvole.material, "nuvole102", comuni, s => {
      mondo(s, "vN", true);
      s.fragmentShader = testa + s.fragmentShader.replace("#include <opaque_fragment>", `
        { vec3 n = normalize( vNN ); float su = n.y * .55 + dot( n, normalize( uSole102 ) ) * .5 + ( texture2D( uRum, ( vN.xz + vN.y ) / 60. ).r - .5 ) * .35;
          vec3 c = mix( mix( uCielo, vec3( .72, .79, .88 ), .72 ), vec3( 1.25, 1.21, 1.14 ), smoothstep( -.45, .6, su ) ) * diffuse;
          outgoingLight = mix( outgoingLight, c, uG102 ); }
        #include <opaque_fragment>`);
    });
  }

  // --- Cielo: veli e cumuli lontani, una sola lettura doppia e solo dove si vede il cielo ---
  if (!cielo.userData.p102) {
    cielo.userData.p102 = true; Object.assign(cu, { uRum: comuni.uRum, uT102: tempo, uCop102: uCop });
    const f = cielo.material;
    // Diffusione atmosferica: alone caldo attorno al sole e azzurro più pieno a 90 gradi da esso. Di notte spenta.
    f.fragmentShader = f.fragmentShader.replace("c = mix(c, foschia, smoothstep(0.0, 0.12, -v.y));", `c = mix(c, foschia, smoothstep(0.0, 0.12, -v.y));
        if (uNotte < 0.999) {
          float mu = dot(v, normalize(sole)), g1 = max(0.0, mu); g1 *= g1; g1 *= g1; float g2 = g1 * g1; g2 *= g2;
          c *= mix(1.0, 0.90 + 0.10 * mu * mu, smoothstep(0.05, 0.5, v.y) * (1.0 - uNotte));
          c += (vec3(0.16, 0.12, 0.06) * g1 + vec3(0.34, 0.28, 0.18) * g2 * g2) * (1.0 - uNotte) * smoothstep(-0.05, 0.05, v.y);
        }`);
    f.fragmentShader = "uniform sampler2D uRum;\nuniform float uT102, uCop102;\n" + f.fragmentShader.replace("if (caldo > 0.001) {", `if ( v.y > .015 ) {
          vec2 q = v.xz / ( v.y + .16 );
          float d = texture2D( uRum, q * .085 + vec2( .0011, .0004 ) * uT102 ).r * .66 + texture2D( uRum, q * .31 + vec2( .0021, .001 ) * uT102 ).r * .34;
          float nb = smoothstep( .60 - uCop102 * .16, .80 - uCop102 * .10, d ) * smoothstep( .015, .16, v.y ) * .85;
          // Volume: quanta nuvola c'è fra questo punto e il sole decide luce e ombra; orlo chiaro in controluce.
          vec2 vs = normalize( sole.xz + vec2( .001 ) );
          float verso = texture2D( uRum, ( q + vs * .42 ) * .085 + vec2( .0011, .0004 ) * uT102 ).r * .66 + d * .34;
          float ombra = clamp( ( verso - .52 ) * 2.6, 0., 1. ) * smoothstep( .50, .78, d );
          float contro = max( 0., dot( v, normalize( sole ) ) ); contro *= contro; contro *= contro; contro *= contro;
          vec3 bianco = mix( mix( orizzonte, vec3( 1.06, 1.03, .98 ), .80 ), mix( cielo, orizzonte, .62 ) * .84, ombra );
          bianco += vec3( .34, .27, .16 ) * contro * ( 1. - smoothstep( .55, .80, d ) );
          c = mix( c, mix( bianco, c * 1.5 + .006, uNotte ), nb * mix( 1., .5, uNotte ) );
        }
        if (caldo > 0.001) {`);
    f.needsUpdate = true;
  }

  // --- Prati: macchie morbide al posto del verde uniforme ---
  const visti = new Set();
  scena.traverse(q => {
    const m = q.isMesh && !Array.isArray(q.material) ? q.material : null;
    if (!m || visti.has(m) || !m.isMeshStandardMaterial || !(o.uno ? o.uno.prato(m) : /^(erba|prati|lago-prato|stile15-costa17|prato|quartieri-prato)/.test(m.name || ""))) return;
    visti.add(m); fatto.prati++;
    avvolgi(m, "prati102", comuni, s => {
      s.fragmentShader = testa + s.fragmentShader.replace("#include <opaque_fragment>", `
        { vec3 vP = ${MONDO107}; float a = texture2D( uRum, vP.xz / 190. ).r, f = 0.; vec4 g102 = texture2D( uRum, mat2( .819, .574, -.574, .819 ) * vP.xz / 41. + a * .6 ); float b = g102.r; f = g102.a;
          float v = dot( diffuseColor.rgb, vec3( -1., 2., -1. ) );
          vec3 t = mix( vec3( .58, .75, .54 ), vec3( .98, .95, .76 ), smoothstep( .18, .82, a * .55 + b * .45 ) ) * ( .88 + .24 * f );
          t = mix( t, vec3( 1.16, .98, .66 ), smoothstep( .60, .80, b * .62 + ( 1. - a ) * .38 ) * .38 );
          outgoingLight *= mix( vec3( .66, .64, .60 ), vec3( 1. ), smoothstep( -.38, -.04, vP.y ) ); // battigia bagnata
          outgoingLight *= mix( vec3( 1. ), t, smoothstep( .02, .12, v ) ); }
        #include <opaque_fragment>`);
    });
  });
  // --- 107: tetti piani in ghiaia, lastre dei marciapiedi e asfalto vissuto. Una lettura della trama già in memoria, solo dove serve. ---
  // `dove`: quale faccia; `trama`: tinta moltiplicata su diffuseColor. Niente triangoli, disegni o file in più.
  const superficie107 = (m, tipo) => avvolgi(m, "superficie107" + tipo, comuni, s => {
    // Asfalto e lastre sono sempre in piano; per i tetti la normale c'è già. Nessun dato in più dai vertici.
    const P = "vS";
    const suolo = s.fragmentShader.includes("varying vec3 vStile15;") ? "vStile15" : MONDO107;
    const inPiano = `#ifdef FLAT_SHADED
        float su107 = abs( dot( normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ), viewMatrix[ 1 ].xyz ) );
        #else
        float su107 = dot( vNormal, viewMatrix[ 1 ].xyz );
        #endif
        if ( su107 > .97 ) { vec3 vS = ${suolo};`;
    const ghiaia = `if ( vS.y > 2.2 && max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ) < 1.35 * min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ) ) {
          vec4 g107 = texture2D( uRum, vS.xz / 11. ); diffuseColor.rgb *= .74 + .17 * g107.r + ( g107.a - .5 ) * .55; }`;
    const lastre = `{ vec2 l107 = floor( ${P}.xz / vec2( 1.25, .85 ) );
          diffuseColor.rgb *= ( .80 + .26 * texture2D( uRum, ${P}.xz / 53. ).r ) * ( 1. + ( fract( sin( dot( l107, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - .5 ) * .16 * smoothstep( 130., 30., vViewPosition.z ) ); }`;
    const strada = `{ vec4 m107 = texture2D( uRum, ${P}.xz / 34. ); diffuseColor.rgb *= .80 + .34 * m107.r + ( m107.a - .5 ) * .30; }`;
    // La vecchia grana dell'asfalto (un seno per punto, tremolante da lontano) è sostituita dalla trama.
    if (tipo === "strada") s.fragmentShader = s.fragmentShader.replace(/float grana15=[^;]*;\s*diffuseColor\.rgb\*=\.965\+\.07\*grana15;/, "");
    s.fragmentShader = testa + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + { ghiaia: `${inPiano} ${ghiaia} }`, lastre: `{ vec3 vS = ${suolo}; ${lastre} }`, strada: `{ vec3 vS = ${suolo}; ${strada} }`, misto: `${inPiano} ${ghiaia} else if ( vS.y < .7 ) ${strada} }` }[tipo]);
  });
  if (!bassa) { const v107 = new Set(); scena.traverse(q => {
    const m = q.isMesh && !Array.isArray(q.material) ? q.material : null;
    if (!m || v107.has(m)) return; v107.add(m);
    const tipo = o.uno ? (o.uno.tetti?.(q, m) ? "ghiaia" : "") : /^(tetti-11|76: facciate negozi)$/.test(m.name) ? "ghiaia" : /^(marciapiede|lago-pavimento)$/.test(m.name) ? "lastre" : m.name === "asfalto" ? "strada" : m.name === "parcheggi37" ? "misto" : "";
    if (tipo) { superficie107(m, tipo); fatto.superfici = (fatto.superfici || 0) + 1; }
  }); }
  // --- Palazzi, asfalto e alberi: un materiale condiviso per famiglia, nessun triangolo in più ---
  // 106: City Lab 1, gli alberi importati hanno la chioma verde acqua: stessa luminosità, tinta vicina agli altri alberi.
  if (o.uno) { const m106 = new Set(); scena.traverse(q => {
    const m = q.isMesh && !Array.isArray(q.material) ? q.material : null;
    if (!m || m.name !== "colormap" || !m.map || m106.has(m)) return;
    m106.add(m); fatto.alberi = m106.size;
    avvolgi(m, "chioma106", comuni, s => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
      { float v106 = smoothstep( 1.25, 1.7, min( diffuseColor.g, diffuseColor.b * 1.35 ) / max( .001, diffuseColor.r ) ) * step( diffuseColor.b, diffuseColor.g );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.g * vec3( .36, .92, .13 ), v106 ); }`); });
  }); }
  const griglia = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) griglia.push([c * 64 + 12, r * 64 + 12, 40, 44]);
  const muri = {
    facciate: [256, 256, griglia, .5, [0, 1, 2, 3].map(r => [r * 64, 3])],
    "muri-case": [128, 192, [[14, 24], [52, 24], [90, 24], [14, 114], [90, 114]].map(q => [...q, 24, 38]), .68, [[92, 5], [178, 14]]]
  };
  const fatti = new Set();
  scena.traverse(q => {
    const m = q.isMesh && !Array.isArray(q.material) ? q.material : null;
    if (!m || fatti.has(m) || o.uno) return;
    fatti.add(m);
    if (muri[m.name] && telaFacciata(THREE, m, ...muri[m.name])) {
      fatto.muri = (fatto.muri || 0) + 1;
      avvolgi(m, "muri102", comuni, s => {
        mondo(s, "vF");
        s.fragmentShader = testa + s.fragmentShader.replace("#include <map_fragment>", "vec4 tela102 = texture2D( map, vMapUv ); diffuseColor.rgb *= tela102.rgb;")
          .replace("#include <color_fragment>", `diffuseColor.rgb *= mix( vec3( 1. ), vColor.rgb, tela102.a );
          { float i102 = texture2D( uRum, vec2( vF.x + vF.z, vF.y * 1.6 ) / 21. ).r;
            diffuseColor.rgb *= ( 1. + ( i102 - .5 ) * .16 * tela102.a ) * mix( .74, 1., smoothstep( .1, 1.7, vF.y ) ); }`);
      });
    } else if (m.name === "asfalto") m.color.set(0x5b6064);
    else if (/^(tetti-11|coppi-62|ciclabile-42b|sottopassi51)$/.test(m.name || "")) {
      // Cotto e ciclabile: rosso mattone invece di arancio acceso. Grigi, bianchi e cemento restano uguali.
      const cotto = /^(tetti|coppi)/.test(m.name) ? "vec3( .84, .84, .92 )" : "vec3( .74, .76, .82 )";
      avvolgi(m, "cotto106" + cotto.length + cotto, comuni, s => {
        s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `outgoingLight *= mix( vec3( 1. ), ${cotto}, smoothstep( 1.45, 2.1, diffuseColor.r / max( .001, diffuseColor.g ) ) );
        #include <opaque_fragment>`);
      });
    }
    else if (/^(alberi23|rotonde30-chioma89|lago-chiome)/.test(m.name || "")) {
      fatto.alberi = (fatto.alberi || 0) + 1;
      avvolgi(m, "alberi102", comuni, s => {
        // Chioma più larga del 16 % attorno al tronco: si spostano solo i vertici verdi, uguali su facce vicine.
        s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        #if defined( USE_INSTANCING ) && defined( USE_COLOR )
          transformed.xz *= 1. + .16 * smoothstep( .02, .12, dot( color.rgb, vec3( -1., 2., -1. ) ) );
        #endif`);
        mondo(s, "vA", true);
        s.fragmentShader = testa + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        { float v = smoothstep( .02, .12, dot( diffuseColor.rgb, vec3( -1., 2., -1. ) ) ), su = normalize( vAN ).y * .5 + .5;
          float fo = texture2D( uRum, ( vA.xz + vA.y * vec2( .7, -.5 ) ) / 5.2 ).g;
          diffuseColor.rgb *= mix( vec3( 1. ), mix( vec3( .50, .62, .60 ), vec3( 1.20, 1.12, .84 ), su * .62 + fo * .38 ), v ); }`);
      });
    }
  });
  // --- Sfocatura di movimento: solo qualità alta e solo quando la telecamera corre. Ferma non costa nulla.
  // Si media il fotogramma attuale lungo lo spostamento di ogni punto (terreno a 4 m), mai con quelli precedenti: nessuna doppia immagine. ---
  let tela = null, quadro = null, scia = 0, nota = false;
  const zero = new THREE.Vector2(), mis = new THREE.Vector2(), vpOra = new THREE.Matrix4(), vpPrima = new THREE.Matrix4(), pPrima = new THREE.Vector3(), qPrima = new THREE.Quaternion();
  const ferma = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scuoti = (r, cam, dt) => {
    if (livello !== "alta" || ferma || !(dt > 0)) return;
    const vel = pPrima.distanceTo(cam.position) / dt, giro = qPrima.angleTo(cam.quaternion) / dt;
    pPrima.copy(cam.position); qPrima.copy(cam.quaternion);
    vpOra.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const salto = !nota || vel > 900; nota = true;
    // Più si è in alto, meno lo spostamento si nota sullo schermo.
    const forza = salto ? 0 : Math.min(1, Math.max(0, vel / (30 + cam.position.y * 1.4) - .35) * 1.2 + Math.max(0, giro - .30) * 1.2);
    scia += (forza - scia) * Math.min(1, dt * 8);
    if (scia > .03 && !salto) {
      r.getDrawingBufferSize(mis);
      if (!tela || tela.image.width !== mis.x || tela.image.height !== mis.y) {
        tela?.dispose(); tela = new THREE.FramebufferTexture(mis.x, mis.y); tela.minFilter = tela.magFilter = THREE.LinearFilter; tela.generateMipmaps = false;
      }
      if (!quadro) {
        const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false,
          uniforms: { t: { value: null }, a: { value: 0 }, inv: { value: new THREE.Matrix4() }, pr: { value: new THREE.Matrix4() }, occhio: { value: new THREE.Vector3() } },
          vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }",
          fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float a; uniform mat4 inv, pr; uniform vec3 occhio;
            void main() {
              vec4 l = inv * vec4( u * 2. - 1., 1., 1. ); vec3 d = normalize( l.xyz / l.w - occhio );
              float k = d.y < -.004 ? min( 900., ( occhio.y - 4. ) / -d.y ) : 900.;
              vec4 q = pr * vec4( occhio + d * max( 4., k ), 1. );
              vec2 v = q.w > 0. ? u - ( q.xy / q.w * .5 + .5 ) : vec2( 0. );
              // Al centro (il soggetto che si segue) resta nitido.
              v *= a * smoothstep( .10, .42, length( ( u - .5 ) * vec2( 1.5, 1. ) ) );
              float n = length( v ); n *= .5; v *= .5; if ( n > .018 ) v *= .018 / n;
              vec3 c = texture2D( t, u ).rgb;
              if ( n > .0006 ) { for ( int i = 1; i < 8; i ++ ) c += texture2D( t, u + v * ( float( i ) / 7. - .5 ) ).rgb; c /= 8.; }
              gl_FragColor = vec4( c, 1. );
            }` });
        const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false;
        quadro = { m, scena: new THREE.Scene().add(q), cam: new THREE.Camera() };
      }
      const w = quadro.m.uniforms;
      r.copyFramebufferToTexture(zero, tela);
      w.t.value = tela; w.a.value = scia; w.inv.value.copy(vpOra).invert(); w.pr.value.copy(vpPrima); w.occhio.value.copy(cam.position);
      const pulisci = r.autoClear; r.autoClear = false;
      try { r.render(quadro.scena, quadro.cam); } finally { r.autoClear = pulisci; }
    }
    vpPrima.copy(vpOra);
  };
  return { fatto, tempo, scuoti, get scia() { return scia; }, aggiorna(t, coperto) { tempo.value = t; if (o.uno) giorno.value = 1 - NOTTE.uNight.value; uNeve.value = neve(); uCop.value = .35 + .65 * coperto; } };
}
