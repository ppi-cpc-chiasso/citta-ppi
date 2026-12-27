// Laghetti con acqua animata, riva a pietre/canne e anatre low-poly (Compito 99a).
// Modulo ES senza dipendenze oltre a three.js 0.160 passato come argomento.

const DUE_PI = Math.PI * 2;
const SPICCHI_ACQUA = 48;
const ANELLI_ACQUA = [0.30, 0.62, 0.88, 1.0];
const SCIE_PER_ANATRA = 3;
const DIST_CAMERA_MAX_SQ = 90 * 90;
const DIST_MIN_ANATRE = 0.62;
const MAX_FUORI_RIVA = 1.06; // margine di sicurezza sotto 1,2 m dalla riva

// Generatore pseudo-casuale locale deterministico (Mulberry32).
function creaRng(seme) {
  let s = seme >>> 0;
  return function rng() {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, min, max) {
  return v < min ? min : (v > max ? max : v);
}

function diffAngolo(da, a) {
  let d = (a - da) % DUE_PI;
  if (d > Math.PI) d -= DUE_PI;
  if (d < -Math.PI) d += DUE_PI;
  return d;
}

// Irregolarità periodica della riva (±4 %, nessuna discontinuità alla chiusura).
function fattoreRiva(lago, ang) {
  const n = 0.52 * Math.sin(2 * ang + lago.f1)
          + 0.30 * Math.sin(3 * ang + lago.f2)
          + 0.18 * Math.sin(5 * ang + lago.f3);
  return 1 + 0.04 * n;
}

// Converte coordinate locali del lago (ellisse centrata) in coordinate mondo.
function localeAMondo(lago, lx, lz, out) {
  out.x = lago.x + lx * lago.cos + lz * lago.sin;
  out.z = lago.z - lx * lago.sin + lz * lago.cos;
}

// Converte coordinate mondo in coordinate locali del lago.
function mondoALocale(lago, wx, wz, out) {
  const dx = wx - lago.x;
  const dz = wz - lago.z;
  out.x = dx * lago.cos - dz * lago.sin;
  out.z = dx * lago.sin + dz * lago.cos;
}

// Punto sulla riva (coordinate locali) e normale uscente unitaria all'angolo ang.
function puntoRiva(lago, ang, out) {
  const f = fattoreRiva(lago, ang);
  const lx = lago.rx * f * Math.cos(ang);
  const lz = lago.rz * f * Math.sin(ang);
  const eps = 0.01;
  const fm = fattoreRiva(lago, ang - eps);
  const fp = fattoreRiva(lago, ang + eps);
  const tx = lago.rx * (fp * Math.cos(ang + eps) - fm * Math.cos(ang - eps));
  const tz = lago.rz * (fp * Math.sin(ang + eps) - fm * Math.sin(ang - eps));
  const len = Math.hypot(tx, tz) || 1;
  out.x = lx;
  out.z = lz;
  out.nx = tz / len;
  out.nz = -tx / len;
  out.r = Math.hypot(lx, lz);
}

// Valuta posizione locale rispetto alla riva:
// rNorm < 1 dentro acqua, rNorm === 1 sulla riva, dRiva > 0 metri fuori dalla riva.
function statoRivaLocale(lago, lx, lz, out) {
  const ang = Math.atan2(lz / lago.rz, lx / lago.rx);
  const f = fattoreRiva(lago, ang);
  const sx = lago.rx * f * Math.cos(ang);
  const sz = lago.rz * f * Math.sin(ang);
  const rRiva = Math.hypot(sx, sz) || 1;
  const rNorm = Math.hypot(lx / lago.rx, lz / lago.rz) / f;
  out.ang = ang;
  out.f = f;
  out.sx = sx;
  out.sz = sz;
  out.rRiva = rRiva;
  out.rNorm = rNorm;
  out.dRiva = (rNorm - 1) * rRiva;
}

// Controlla se un angolo lungo la riva ricade in uno dei varchi di uscita.
function inVarco(lago, ang, margineExtra = 0) {
  for (let i = 0; i < lago.varchi.length; i++) {
    const v = lago.varchi[i];
    const da = Math.abs(diffAngolo(v.ang, ang));
    if (da * v.rLocal < v.mezzoVarco + margineExtra) return true;
  }
  return false;
}

// Prepara una BufferGeometry non indicizzata con gli attributi di colore per le 3 livree.
function preparaParteAnatra(THREE, geo, colMaschio, colFemmina, colBianca, mappaZona) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (g.hasAttribute('uv')) g.deleteAttribute('uv');
  g.computeVertexNormals();
  const pos = g.getAttribute('position');
  const n = pos.count;
  const arrM = new Float32Array(n * 3);
  const arrF = new Float32Array(n * 3);
  const arrB = new Float32Array(n * 3);
  const cM = new THREE.Color();
  const cF = new THREE.Color();
  const cB = new THREE.Color();
  for (let i = 0; i < n; i++) {
    if (mappaZona) {
      const z = mappaZona(pos.getX(i), pos.getY(i), pos.getZ(i));
      cM.setHex(z[0]);
      cF.setHex(z[1]);
      cB.setHex(z[2]);
    } else {
      cM.setHex(colMaschio);
      cF.setHex(colFemmina);
      cB.setHex(colBianca);
    }
    arrM[i * 3] = cM.r; arrM[i * 3 + 1] = cM.g; arrM[i * 3 + 2] = cM.b;
    arrF[i * 3] = cF.r; arrF[i * 3 + 1] = cF.g; arrF[i * 3 + 2] = cF.b;
    arrB[i * 3] = cB.r; arrB[i * 3 + 1] = cB.g; arrB[i * 3 + 2] = cB.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arrM, 3));
  g.setAttribute('aColF', new THREE.BufferAttribute(arrF, 3));
  g.setAttribute('aColB', new THREE.BufferAttribute(arrB, 3));
  if (g !== geo) geo.dispose();
  return g;
}

// Costruisce il corpo a goccia low-poly dell'anatra + ali ripiegate e coda (~84 triangoli).
function creaGeoCorpoAnatra(THREE, unisci) {
  // Profilo longitudinale lungo Z (avanti +Z, coda -Z) con 8 facce.
  const seg = 8;
  const anelli = [
    { z:  0.175, rx: 0.042, ry: 0.036, yc:  0.008 }, // petto frontale
    { z:  0.105, rx: 0.095, ry: 0.072, yc:  0.004 }, // torace
    { z:  0.005, rx: 0.108, ry: 0.076, yc:  0.002 }, // pancia larga
    { z: -0.105, rx: 0.082, ry: 0.062, yc:  0.010 }, // groppa
    { z: -0.185, rx: 0.040, ry: 0.032, yc:  0.032 }, // base coda rialzata
  ];
  const vertici = [];
  const indici = [];
  // Punta anteriore petto (indice 0)
  vertici.push(0, 0.010, 0.205);
  for (let r = 0; r < anelli.length; r++) {
    const a = anelli[r];
    for (let s = 0; s < seg; s++) {
      const th = (s / seg) * DUE_PI;
      const vx = Math.cos(th) * a.rx;
      // Ventre leggermente più piatto, dorso più bombato.
      const sy = Math.sin(th);
      const vy = a.yc + sy * a.ry * (sy < 0 ? 0.85 : 1.05);
      vertici.push(vx, vy, a.z);
    }
  }
  // Punta coda rialzata (ultimo vertice)
  const idxCoda = 1 + anelli.length * seg;
  vertici.push(0, 0.062, -0.245);

  // Calotta anteriore
  for (let s = 0; s < seg; s++) {
    const n = (s + 1) % seg;
    indici.push(0, 1 + n, 1 + s);
  }
  // Fasce intermedie
  for (let r = 0; r < anelli.length - 1; r++) {
    const b0 = 1 + r * seg;
    const b1 = 1 + (r + 1) * seg;
    for (let s = 0; s < seg; s++) {
      const n = (s + 1) % seg;
      indici.push(b0 + s, b0 + n, b1 + s);
      indici.push(b0 + n, b1 + n, b1 + s);
    }
  }
  // Calotta coda
  const bUlt = 1 + (anelli.length - 1) * seg;
  for (let s = 0; s < seg; s++) {
    const n = (s + 1) % seg;
    indici.push(bUlt + s, bUlt + n, idxCoda);
  }

  const geoTorso = new THREE.BufferGeometry();
  geoTorso.setAttribute('position', new THREE.Float32BufferAttribute(vertici, 3));
  geoTorso.setIndex(indici);

  const parti = [];
  parti.push(preparaParteAnatra(THREE, geoTorso, 0, 0, 0, (_x, y, z) => {
    // Petto bruno sul maschio, corpo grigio, coda scura.
    if (z > 0.065) return [0x6d3a24, 0x876749, 0xf4f1ea];
    if (z < -0.145) return [0x2d3538, 0x624b37, 0xe4dfd4];
    if (y > 0.045) return [0x82898e, 0x7b5f44, 0xedeae1];
    return [0x9ea5aa, 0x8e7052, 0xf2efe7];
  }));

  // Due ali ripiegate ai fianchi (cunei low-poly).
  for (const lato of [-1, 1]) {
    const ala = new THREE.BoxGeometry(0.032, 0.068, 0.195, 1, 1, 1);
    const p = ala.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // Rastrema verso la coda e aderisce al fianco.
      if (z < 0) {
        y *= 0.52;
        x *= 0.65;
        y += 0.018;
      }
      if (x * lato > 0) y *= 0.78;
      p.setXYZ(i, x, y, z);
    }
    ala.translate(lato * 0.096, 0.018, -0.025);
    parti.push(preparaParteAnatra(THREE, ala, 0x5c6d7a, 0x6a5038, 0xe2ddd2));
  }

  const unito = unisci(parti, false);
  for (let i = 0; i < parti.length; i++) parti[i].dispose();
  return unito;
}

// Costruisce testa + collo + becco piatto + occhi (origine alla base del collo, ~108 tri).
function creaGeoTestaAnatra(THREE, unisci) {
  const parti = [];

  // Collo con collarino bianco centrale (6 facce, 2 segmenti verticali = 24 tri).
  const collo = new THREE.CylinderGeometry(0.035, 0.047, 0.092, 6, 2, true);
  collo.translate(0, 0.044, 0.012);
  parti.push(preparaParteAnatra(THREE, collo, 0, 0, 0, (_x, y) => {
    if (y < 0.030) return [0x6d3a24, 0x846447, 0xf3f0e8]; // base petto
    if (y < 0.056) return [0xf4f4ef, 0x9c8062, 0xf6f3ec]; // collarino bianco maschio
    return [0x1c5c3a, 0x7c5f44, 0xf4f1ea];                // testa verde maschio
  }));

  // Testa arrotondata low-poly (7x5 = 56 tri).
  const testa = new THREE.SphereGeometry(0.060, 7, 5);
  testa.scale(0.92, 0.90, 1.12);
  testa.translate(0, 0.125, 0.028);
  parti.push(preparaParteAnatra(THREE, testa, 0x1d5f3c, 0x7c5f44, 0xf5f2eb));

  // Becco piatto largo e leggermente arrotondato in punta (12 tri).
  const becco = new THREE.BoxGeometry(0.054, 0.024, 0.092, 1, 1, 1);
  const pb = becco.getAttribute('position');
  for (let i = 0; i < pb.count; i++) {
    let x = pb.getX(i), y = pb.getY(i), z = pb.getZ(i);
    if (z > 0) {
      x *= 0.84;
      y *= 0.56;
      y -= 0.005;
    }
    pb.setXYZ(i, x, y, z);
  }
  becco.translate(0, 0.111, 0.118);
  parti.push(preparaParteAnatra(THREE, becco, 0xe2bc32, 0xd87c2b, 0xeb8624));

  // Occhi scuri ai lati della testa (2 x 8 = 16 tri).
  for (const lato of [-1, 1]) {
    const occhio = new THREE.OctahedronGeometry(0.011, 0);
    occhio.translate(lato * 0.047, 0.140, 0.052);
    parti.push(preparaParteAnatra(THREE, occhio, 0x141414, 0x141414, 0x141414));
  }

  const unito = unisci(parti, false);
  for (let i = 0; i < parti.length; i++) parti[i].dispose();
  return unito;
}

// Costruisce una singola zampa arancione (tibia + piede palmato, ~20 tri).
// Origine all'anca (0,0,0), pianta del piede a y = -0.105.
function creaGeoZampaAnatra(THREE, unisci) {
  const parti = [];
  const tibia = new THREE.CylinderGeometry(0.009, 0.011, 0.094, 4, 1, true);
  tibia.translate(0, -0.047, 0);
  parti.push(preparaParteAnatra(THREE, tibia, 0xde7a22, 0xd67222, 0xe47e20));

  const piede = new THREE.BoxGeometry(0.046, 0.012, 0.062, 1, 1, 1);
  const pp = piede.getAttribute('position');
  for (let i = 0; i < pp.count; i++) {
    let x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i);
    // Palmatura più stretta al tallone, più larga alle dita (+Z).
    if (z < 0) x *= 0.42;
    pp.setXYZ(i, x, y, z);
  }
  piede.translate(0, -0.098, 0.022);
  parti.push(preparaParteAnatra(THREE, piede, 0xe27e24, 0xda7624, 0xe88222));

  const unito = unisci(parti, false);
  for (let i = 0; i < parti.length; i++) parti[i].dispose();
  return unito;
}

// Materiale condiviso per anatre: seleziona la livrea per istanza (0=maschio, 1=femmina, 2=bianca).
function creaMatAnatre(THREE) {
  const mat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
  });
  mat.customProgramCacheKey = () => 'anatra99-livree-v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <color_pars_vertex>',
        `#include <color_pars_vertex>
attribute vec3 aColF;
attribute vec3 aColB;
attribute float aLivrea;`
      )
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
#ifdef USE_COLOR
  vColor = aLivrea < 0.5 ? color : (aLivrea < 1.5 ? aColF : aColB);
#endif`
      );
  };
  return mat;
}

// Costruisce la geometria dell'acqua di un singolo lago in coordinate mondo.
function creaGeoAcquaLago(THREE, lago) {
  const nAnelli = ANELLI_ACQUA.length;
  const nVert = 1 + nAnelli * SPICCHI_ACQUA;
  const pos = new Float32Array(nVert * 3);
  const norm = new Float32Array(nVert * 3);
  const bordo = new Float32Array(nVert);
  const pt = { x: 0, z: 0 };

  // Centro del lago
  pos[0] = lago.x;
  pos[1] = lago.y;
  pos[2] = lago.z;
  norm[1] = 1;
  bordo[0] = 0;

  let vi = 1;
  for (let r = 0; r < nAnelli; r++) {
    const u = ANELLI_ACQUA[r];
    for (let s = 0; s < SPICCHI_ACQUA; s++) {
      const ang = (s / SPICCHI_ACQUA) * DUE_PI;
      const f = fattoreRiva(lago, ang);
      const lx = lago.rx * u * f * Math.cos(ang);
      const lz = lago.rz * u * f * Math.sin(ang);
      localeAMondo(lago, lx, lz, pt);
      pos[vi * 3] = pt.x;
      pos[vi * 3 + 1] = lago.y;
      pos[vi * 3 + 2] = pt.z;
      norm[vi * 3 + 1] = 1;
      bordo[vi] = u;
      vi++;
    }
  }

  // Indici con verso antiorario visto dall'alto (+Y).
  const indici = [];
  for (let s = 0; s < SPICCHI_ACQUA; s++) {
    const n = (s + 1) % SPICCHI_ACQUA;
    indici.push(0, 1 + n, 1 + s);
  }
  for (let r = 0; r < nAnelli - 1; r++) {
    const b0 = 1 + r * SPICCHI_ACQUA;
    const b1 = 1 + (r + 1) * SPICCHI_ACQUA;
    for (let s = 0; s < SPICCHI_ACQUA; s++) {
      const n = (s + 1) % SPICCHI_ACQUA;
      indici.push(b0 + s, b0 + n, b1 + s);
      indici.push(b0 + n, b1 + n, b1 + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  geo.setAttribute('bordo', new THREE.BufferAttribute(bordo, 1));
  geo.setIndex(indici);
  return geo;
}

// Shader dell'acqua con 3 onde + rumore in coordinate mondo, Fresnel, sole e nebbia.
function creaMatAcqua(THREE, inverno) {
  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      t: { value: 0 },
      notte: { value: 0 },
      inverno: { value: inverno ? 1.0 : 0.0 },
      cielo: { value: new THREE.Color(inverno ? 0xb4c2cc : 0xc0dbf0) },
      colCentro: { value: new THREE.Color(0x2f6f78) },
      colRiva: { value: new THREE.Color(0x8fb9a6) },
      colNotte: { value: new THREE.Color(0x0d1c26) },
      dirSole: { value: new THREE.Vector3(185, 150, 10).normalize() },
    },
  ]);

  const vertexShader = `
#include <fog_pars_vertex>
attribute float bordo;
varying float vBordo;
varying vec3 vMondo;
void main() {
  vBordo = bordo;
  vec4 posMondo = modelMatrix * vec4(position, 1.0);
  vMondo = posMondo.xyz;
  vec4 mvPosition = viewMatrix * posMondo;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

  const fragmentShader = `
#include <fog_pars_fragment>
uniform float t;
uniform float notte;
uniform float inverno;
uniform vec3 cielo;
uniform vec3 colCentro;
uniform vec3 colRiva;
uniform vec3 colNotte;
uniform vec3 dirSole;
varying float vBordo;
varying vec3 vMondo;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float rumore2D(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void main() {
  vec2 p = vMondo.xz;
  float calma = mix(1.0, 0.45, smoothstep(0.76, 1.0, vBordo)) * mix(1.0, 0.65, inverno);

  // 3 onde sinusoidali lente con direzioni non allineate (nessun pattern regolare).
  vec2 k1 = vec2(1.42, 0.77);
  vec2 k2 = vec2(-0.91, 1.68);
  vec2 k3 = vec2(0.47, -2.31);
  vec2 grad = cos(dot(k1, p) + t * 0.58) * k1 * 0.020
            + cos(dot(k2, p) + t * 0.46) * k2 * 0.015
            + cos(dot(k3, p) + t * 0.72) * k3 * 0.010;

  // Rumore morbido in coordinate mondo a due scale per rompere ogni periodicità.
  vec2 q1 = p * 1.12 + vec2(0.08, -0.05) * t;
  vec2 q2 = p * 2.25 + vec2(-0.06, 0.09) * t;
  float e = 0.09;
  float n0 = rumore2D(q1) * 0.65 + rumore2D(q2) * 0.35;
  float nx = rumore2D(q1 + vec2(e, 0.0)) * 0.65 + rumore2D(q2 + vec2(e, 0.0)) * 0.35;
  float nz = rumore2D(q1 + vec2(0.0, e)) * 0.65 + rumore2D(q2 + vec2(0.0, e)) * 0.35;
  grad += vec2(nx - n0, nz - n0) * (0.28 / e);
  grad *= calma;

  vec3 N = normalize(vec3(-grad.x, 1.0, -grad.y));
  vec3 V = normalize(cameraPosition - vMondo);
  float ndv = clamp(dot(N, V), 0.0, 1.0);

  // Tono naturale verde-azzurro dal centro alla riva, desaturato in inverno, scuro di notte.
  float rivaMix = smoothstep(0.12, 0.92, vBordo);
  vec3 baseGiorno = mix(colCentro, colRiva, rivaMix);
  baseGiorno *= 0.94 + 0.12 * n0;
  float lum = dot(baseGiorno, vec3(0.299, 0.587, 0.114));
  vec3 baseInv = mix(baseGiorno, vec3(lum) * vec3(0.84, 0.90, 0.93), 0.58);
  vec3 base = mix(baseGiorno, baseInv, inverno);
  vec3 baseNotte = mix(colNotte, colNotte * 1.38, rivaMix * 0.55);
  base = mix(base, baseNotte, notte);

  // Riflesso del cielo con Fresnel.
  float fresnel = mix(0.05, 0.72, pow(1.0 - ndv, 4.0));
  vec3 riflCielo = mix(cielo, vec3(0.032, 0.058, 0.095), notte);
  float pesoRifl = fresnel * mix(0.66, 0.30, notte);
  vec3 col = mix(base, riflCielo, pesoRifl);

  // Piccolo luccichio del sole (tenue di notte e in inverno).
  vec3 H = normalize(dirSole + V);
  float spec = pow(max(dot(N, H), 0.0), 115.0);
  float forzaSole = (1.0 - notte * 0.90) * (1.0 - inverno * 0.45);
  vec3 colSole = mix(vec3(1.0, 0.96, 0.86), vec3(0.45, 0.58, 0.76), notte);
  col += colSole * spec * 0.52 * forzaSole;

  // Sfumatura morbida in trasparenza negli ultimi ~8 % vicino alla riva.
  float bordoAlfa = 1.0 - smoothstep(0.92, 1.0, vBordo);
  float alfa = mix(0.90, 0.76, smoothstep(0.20, 0.92, vBordo)) * bordoAlfa;
  alfa = clamp(alfa + fresnel * 0.10 * bordoAlfa, 0.0, 0.95);

  gl_FragColor = vec4(col, alfa);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    fog: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}

// Shader per gli anelli di increspatura dietro le anatre (InstancedMesh unica).
function creaMatScia(THREE) {
  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      notte: { value: 0 },
      colScia: { value: new THREE.Color(0xdcece8) },
      colSciaNotte: { value: new THREE.Color(0x2a4558) },
    },
  ]);

  const vertexShader = `
#include <fog_pars_vertex>
attribute float aAlfa;
varying float vAlfa;
varying vec2 vLoc;
void main() {
  vAlfa = aAlfa;
  vLoc = position.xz;
  vec4 posLoc = vec4(position, 1.0);
#ifdef USE_INSTANCING
  posLoc = instanceMatrix * posLoc;
#endif
  vec4 posMondo = modelMatrix * posLoc;
  vec4 mvPosition = viewMatrix * posMondo;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

  const fragmentShader = `
#include <fog_pars_fragment>
uniform float notte;
uniform vec3 colScia;
uniform vec3 colSciaNotte;
varying float vAlfa;
varying vec2 vLoc;
void main() {
  if (vAlfa <= 0.004) discard;
  // Leggera modulazione ad arco lungo l'anello per sembrare un'onda naturale.
  float r = length(vLoc);
  float fascio = 1.0 - abs((r - 0.90) / 0.10);
  float arco = 0.65 + 0.35 * sin(atan(vLoc.y, vLoc.x) * 2.0 + 1.2);
  float alfa = clamp(vAlfa * clamp(fascio, 0.0, 1.0) * arco, 0.0, 0.55);
  vec3 col = mix(colScia, colSciaNotte, notte);
  gl_FragColor = vec4(col, alfa);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    fog: true,
  });
}

// Costruisce geometria di un ciuffo di 5 canne/erbe (10 triangoli) con colori per vertice.
function creaGeoCanne(THREE, unisci, inverno) {
  const baseHex = inverno ? 0x6f6448 : 0x415b30;
  const puntaHex = inverno ? 0x9e926e : 0x7a994d;
  const cBase = new THREE.Color(baseHex);
  const cPunta = new THREE.Color(puntaHex);
  const parti = [];
  const foglie = [
    { x:  0.00, z:  0.00, h: 0.72, w: 0.048, tiltX:  0.08, tiltZ:  0.05, rotY: 0.2 },
    { x:  0.06, z:  0.04, h: 0.60, w: 0.042, tiltX:  0.16, tiltZ:  0.11, rotY: 1.4 },
    { x: -0.05, z:  0.05, h: 0.65, w: 0.044, tiltX: -0.15, tiltZ:  0.12, rotY: 2.5 },
    { x: -0.06, z: -0.05, h: 0.54, w: 0.040, tiltX: -0.14, tiltZ: -0.14, rotY: 3.9 },
    { x:  0.05, z: -0.06, h: 0.58, w: 0.040, tiltX:  0.13, tiltZ: -0.15, rotY: 5.1 },
  ];
  for (let i = 0; i < foglie.length; i++) {
    const f = foglie[i];
    const hw = f.w * 0.5;
    const hm = f.h * 0.55;
    const c = Math.cos(f.rotY), s = Math.sin(f.rotY);
    // Due triangoli (stelo rastremato fino alla punta) = 6 vertici.
    const bx0 = f.x - hw * c, bz0 = f.z - hw * s;
    const bx1 = f.x + hw * c, bz1 = f.z + hw * s;
    const mx1 = f.x + f.tiltX * 0.45 + hw * 0.55 * c;
    const mz1 = f.z + f.tiltZ * 0.45 + hw * 0.55 * s;
    const tx = f.x + f.tiltX, tz = f.z + f.tiltZ;
    // Due triangoli connessi per stelo: base -> metà -> punta.
    const p = new Float32Array([
      bx0, 0, bz0,  bx1, 0, bz1,  mx1, hm, mz1,
      bx0, 0, bz0,  mx1, hm, mz1, tx, f.h, tz,
    ]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.computeVertexNormals();
    const col = new Float32Array(6 * 3);
    const pesi = [0, 0, 0.55, 0, 0.55, 1.0];
    for (let k = 0; k < 6; k++) {
      const t = pesi[k];
      col[k * 3]     = cBase.r + (cPunta.r - cBase.r) * t;
      col[k * 3 + 1] = cBase.g + (cPunta.g - cBase.g) * t;
      col[k * 3 + 2] = cBase.b + (cPunta.b - cBase.b) * t;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parti.push(g);
  }
  const unito = unisci(parti, false);
  for (let i = 0; i < parti.length; i++) parti[i].dispose();
  return unito;
}

// Costruisce geometria sasso tondo irregolare low-poly (icosaedro dettaglio 0 = 20 tri).
function creaGeoPietra(THREE, rng) {
  const g = new THREE.IcosahedronGeometry(1, 0);
  const p = g.getAttribute('position');
  // Spostamento coerente per vertice condiviso (basato sulla posizione arrotondata).
  const mappa = new Map();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const chiave = `${Math.round(x * 100)},${Math.round(y * 100)},${Math.round(z * 100)}`;
    let k = mappa.get(chiave);
    if (k === undefined) {
      k = 0.86 + rng() * 0.28;
      mappa.set(chiave, k);
    }
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}

export function creaLaghetto99(THREE, { laghi = [], inverno = false, ridotto = false, unisci }) {
  const rng = creaRng(99012026);
  const gruppo = new THREE.Group();
  gruppo.name = '99: laghetti';

  const risorseGeo = [];
  const risorseMat = [];

  // 1. Prepara dati interni per ciascun lago e calcola i varchi sulla riva.
  const laghiInt = [];
  for (let i = 0; i < laghi.length; i++) {
    const src = laghi[i];
    const rx = Math.max(1.4, Number(src.rx) || 4);
    const rz = Math.max(1.4, Number(src.rz) || 3);
    const rot = Number(src.rot) || 0;
    const lago = {
      idx: i,
      x: Number(src.x) || 0,
      z: Number(src.z) || 0,
      y: Number(src.y) || 0,
      rx,
      rz,
      rot,
      cos: Math.cos(rot),
      sin: Math.sin(rot),
      pietre: Boolean(src.pietre),
      nAnatre: Math.max(0, Math.floor(Number(src.anatre) || 0)),
      f1: rng() * DUE_PI,
      f2: rng() * DUE_PI,
      f3: rng() * DUE_PI,
      varchi: [],
      anatreIdx: [],
    };
    if (ridotto && lago.nAnatre > 0) {
      lago.nAnatre = Math.max(1, Math.floor(lago.nAnatre / 2));
    }

    // 2 o 3 varchi larghi ~0,9 m distribuiti lungo la riva.
    const nVarchi = (rx + rz >= 9.5 || rng() > 0.5) ? 3 : 2;
    const baseAng = rng() * DUE_PI;
    const pt = { x: 0, z: 0, nx: 0, nz: 0, r: 1 };
    for (let k = 0; k < nVarchi; k++) {
      const ang = (baseAng + (k / nVarchi) * DUE_PI + (rng() - 0.5) * 0.36) % DUE_PI;
      puntoRiva(lago, ang, pt);
      lago.varchi.push({
        ang,
        mezzoVarco: 0.48, // apertura netta ~0,96 m
        rLocal: pt.r,
        lx: pt.x,
        lz: pt.z,
        nx: pt.nx,
        nz: pt.nz,
      });
    }
    laghiInt.push(lago);
  }

  // Se non ci sono laghi, ritorna un handle vuoto sicuro.
  if (laghiInt.length === 0) {
    return {
      gruppo,
      aggiorna() {},
      notte() {},
      anatre: [],
      dispose() {},
    };
  }

  // Calcola il bounding sphere complessivo una volta (laghi fermi, raggio + 3 m).
  const boxGruppo = new THREE.Box3();
  const tmpV = new THREE.Vector3();
  for (let i = 0; i < laghiInt.length; i++) {
    const l = laghiInt[i];
    const rMax = Math.max(l.rx, l.rz) * 1.05 + 3.0;
    tmpV.set(l.x - rMax, l.y - 1.5, l.z - rMax);
    boxGruppo.expandByPoint(tmpV);
    tmpV.set(l.x + rMax, l.y + 2.5, l.z + rMax);
    boxGruppo.expandByPoint(tmpV);
  }
  const sferaGruppo = new THREE.Sphere();
  boxGruppo.getBoundingSphere(sferaGruppo);
  gruppo.userData.boundingSphere = sferaGruppo;

  // 2. Acqua: mesh unica per tutti i laghi (1 draw call).
  const geoAcquaSingole = laghiInt.map((l) => creaGeoAcquaLago(THREE, l));
  const geoAcqua = geoAcquaSingole.length === 1
    ? geoAcquaSingole[0]
    : unisci(geoAcquaSingole, false);
  if (geoAcquaSingole.length > 1) {
    for (let i = 0; i < geoAcquaSingole.length; i++) geoAcquaSingole[i].dispose();
  }
  geoAcqua.computeBoundingSphere();
  const matAcqua = creaMatAcqua(THREE, inverno);
  const meshAcqua = new THREE.Mesh(geoAcqua, matAcqua);
  meshAcqua.name = '99: acqua laghetti';
  meshAcqua.renderOrder = 1;
  meshAcqua.castShadow = false;
  meshAcqua.receiveShadow = false;
  gruppo.add(meshAcqua);
  risorseGeo.push(geoAcqua);
  risorseMat.push(matAcqua);

  // 3. Pietre sulla riva: InstancedMesh unica per tutti i laghi con pietre=true (1 draw call).
  const posPietre = [];
  const ptR = { x: 0, z: 0, nx: 0, nz: 0, r: 1 };
  const ptW = { x: 0, z: 0 };
  for (let i = 0; i < laghiInt.length; i++) {
    const l = laghiInt[i];
    if (!l.pietre) continue;
    // Perimetro approssimato dell'ellisse (Ramanujan).
    const perim = Math.PI * (3 * (l.rx + l.rz) - Math.sqrt((3 * l.rx + l.rz) * (l.rx + 3 * l.rz)));
    const nCampioni = clamp(Math.round(perim / 0.82), 16, 38);
    for (let k = 0; k < nCampioni; k++) {
      const ang = ((k + (rng() - 0.5) * 0.35) / nCampioni) * DUE_PI;
      if (inVarco(l, ang, 0.14)) continue;
      puntoRiva(l, ang, ptR);
      const off = 0.08 + rng() * 0.20;
      const lx = ptR.x + ptR.nx * off;
      const lz = ptR.z + ptR.nz * off;
      localeAMondo(l, lx, lz, ptW);
      const sx = 0.24 + rng() * 0.18;
      const sy = 0.13 + rng() * 0.14;
      const sz = 0.20 + rng() * 0.16;
      posPietre.push({
        x: ptW.x,
        y: l.y + sy * 0.22,
        z: ptW.z,
        rx: (rng() - 0.5) * 0.35,
        ry: rng() * DUE_PI,
        rz: (rng() - 0.5) * 0.35,
        sx,
        sy,
        sz,
        tono: Math.floor(rng() * 3),
      });
    }
  }

  if (posPietre.length > 0) {
    const geoPietra = creaGeoPietra(THREE, rng);
    const matPietra = new THREE.MeshLambertMaterial({ flatShading: true });
    const meshPietre = new THREE.InstancedMesh(geoPietra, matPietra, posPietre.length);
    meshPietre.name = '99: pietre riva';
    const toni = inverno
      ? [new THREE.Color(0x9a9996), new THREE.Color(0xb0afac), new THREE.Color(0x80807d)]
      : [new THREE.Color(0x8e8a82), new THREE.Color(0xa6a197), new THREE.Color(0x747068)];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const sc = new THREE.Vector3();
    for (let i = 0; i < posPietre.length; i++) {
      const s = posPietre[i];
      p.set(s.x, s.y, s.z);
      e.set(s.rx, s.ry, s.rz);
      q.setFromEuler(e);
      sc.set(s.sx, s.sy, s.sz);
      m.compose(p, q, sc);
      meshPietre.setMatrixAt(i, m);
      meshPietre.setColorAt(i, toni[s.tono]);
    }
    meshPietre.instanceMatrix.needsUpdate = true;
    if (meshPietre.instanceColor) meshPietre.instanceColor.needsUpdate = true;
    meshPietre.boundingSphere = sferaGruppo.clone();
    gruppo.add(meshPietre);
    risorseGeo.push(geoPietra);
    risorseMat.push(matPietra);
  }

  // 4. Ciuffi di canne/erba: InstancedMesh unica, assente con ridotto=true (1 draw call).
  if (!ridotto) {
    const posCanne = [];
    for (let i = 0; i < laghiInt.length; i++) {
      const l = laghiInt[i];
      const nGruppi = clamp(Math.round((l.rx + l.rz) * 0.75), 4, 8);
      for (let g = 0; g < nGruppi; g++) {
        const angBase = ((g + 0.15 + rng() * 0.7) / nGruppi) * DUE_PI;
        const nCiuffi = 2 + Math.floor(rng() * 2);
        for (let c = 0; c < nCiuffi; c++) {
          const ang = angBase + (rng() - 0.5) * 0.24;
          if (inVarco(l, ang, 0.30)) continue;
          puntoRiva(l, ang, ptR);
          const off = 0.26 + rng() * 0.45;
          localeAMondo(l, ptR.x + ptR.nx * off, ptR.z + ptR.nz * off, ptW);
          const sc = 0.72 + rng() * 0.52;
          posCanne.push({
            x: ptW.x,
            y: l.y + 0.01,
            z: ptW.z,
            ry: rng() * DUE_PI,
            sc,
            sy: sc * (0.85 + rng() * 0.35),
          });
        }
      }
    }
    if (posCanne.length > 0) {
      const geoCanne = creaGeoCanne(THREE, unisci, inverno);
      const matCanne = new THREE.MeshLambertMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        flatShading: true,
      });
      const meshCanne = new THREE.InstancedMesh(geoCanne, matCanne, posCanne.length);
      meshCanne.name = '99: canne riva';
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      const p = new THREE.Vector3();
      const sc = new THREE.Vector3();
      for (let i = 0; i < posCanne.length; i++) {
        const c = posCanne[i];
        p.set(c.x, c.y, c.z);
        e.set(0, c.ry, 0);
        q.setFromEuler(e);
        sc.set(c.sc, c.sy, c.sc);
        m.compose(p, q, sc);
        meshCanne.setMatrixAt(i, m);
      }
      meshCanne.instanceMatrix.needsUpdate = true;
      meshCanne.boundingSphere = sferaGruppo.clone();
      gruppo.add(meshCanne);
      risorseGeo.push(geoCanne);
      risorseMat.push(matCanne);
    }
  }

  // 5. Anatre: stato, posizionamento iniziale senza sovrapposizioni, e 3 InstancedMesh.
  const anatre = [];
  const NOMI_LIVREA = ['maschio', 'femmina', 'bianca'];

  for (let li = 0; li < laghiInt.length; li++) {
    const l = laghiInt[li];
    for (let k = 0; k < l.nAnatre; k++) {
      // Cerca un punto libero nell'acqua a >= 0,80 m dalle altre anatre dello stesso lago.
      let lx = 0, lz = 0;
      let trovato = false;
      for (let tent = 0; tent < 60; tent++) {
        const ang = rng() * DUE_PI;
        const r = (0.14 + Math.sqrt(rng()) * 0.62) * fattoreRiva(l, ang);
        const cx = l.rx * r * Math.cos(ang);
        const cz = l.rz * r * Math.sin(ang);
        let ok = true;
        for (let j = 0; j < l.anatreIdx.length; j++) {
          const altra = anatre[l.anatreIdx[j]];
          if (Math.hypot(cx - altra.lx, cz - altra.lz) < 0.82) {
            ok = false;
            break;
          }
        }
        if (ok) {
          lx = cx;
          lz = cz;
          trovato = true;
          break;
        }
      }
      if (!trovato) {
        // Fallback ordinato su anello interno se il lago è molto piccolo.
        const ang = (k / Math.max(1, l.nAnatre)) * DUE_PI;
        const r = 0.52 * fattoreRiva(l, ang);
        lx = l.rx * r * Math.cos(ang);
        lz = l.rz * r * Math.sin(ang);
      }

      localeAMondo(l, lx, lz, ptW);
      const livreaIdx = (k + li) % 3;
      const yaw = rng() * DUE_PI;
      const metaAng = (Math.atan2(lz / l.rz, lx / l.rx) + 0.7 + rng() * 1.4) % DUE_PI;
      const metaR = 0.25 + rng() * 0.50;
      const idx = anatre.length;
      l.anatreIdx.push(idx);

      anatre.push({
        idx,
        lagoIdx: li,
        livreaIdx,
        livrea: NOMI_LIVREA[livreaIdx],
        stato: 'nuota',
        subFase: 0,
        lx,
        lz,
        x: ptW.x,
        y: l.y + 0.045,
        z: ptW.z,
        vx: 0,
        vz: 0,
        vel: 0.30 + rng() * 0.14,
        yaw,
        roll: 0,
        pitch: 0,
        headPitch: 0,
        headYaw: 0,
        uTerra: 0,
        zampeVisibili: false,
        faseOsc: rng() * DUE_PI,
        fasePasso: rng() * DUE_PI,
        tempoStato: 4.0 + rng() * 6.0,
        tempoSub: 0,
        pausaRiva: 0,
        direzioneRiva: rng() < 0.5 ? 1 : -1,
        dRivaMeta: 0.62 + rng() * 0.28,
        angRivaMeta: 0,
        metaAng,
        metaR,
        varcoIdx: 0,
        nSorsi: 2,
        tempoBeve: 0,
        dopoBeve: 'nuota',
        timerScia: 0.2 + rng() * 0.5,
        prossimaScia: 0,
      });
    }
  }

  let meshCorpo = null;
  let meshTesta = null;
  let meshZampe = null;
  let meshScia = null;
  let matScia = null;
  let attrSciaAlfa = null;
  const scie = [];

  if (anatre.length > 0) {
    const geoCorpo = creaGeoCorpoAnatra(THREE, unisci);
    const geoTesta = creaGeoTestaAnatra(THREE, unisci);
    const geoZampa = creaGeoZampaAnatra(THREE, unisci);

    // Attributo per istanza con la livrea (0, 1, 2).
    const arrLiv = new Float32Array(anatre.length);
    const arrLivZampe = new Float32Array(anatre.length * 2);
    for (let i = 0; i < anatre.length; i++) {
      arrLiv[i] = anatre[i].livreaIdx;
      arrLivZampe[i * 2] = anatre[i].livreaIdx;
      arrLivZampe[i * 2 + 1] = anatre[i].livreaIdx;
    }
    geoCorpo.setAttribute('aLivrea', new THREE.InstancedBufferAttribute(arrLiv, 1));
    geoTesta.setAttribute('aLivrea', new THREE.InstancedBufferAttribute(arrLiv, 1));
    geoZampa.setAttribute('aLivrea', new THREE.InstancedBufferAttribute(arrLivZampe, 1));

    const matAnatre = creaMatAnatre(THREE);
    meshCorpo = new THREE.InstancedMesh(geoCorpo, matAnatre, anatre.length);
    meshCorpo.name = '99: anatre corpo';
    meshCorpo.boundingSphere = sferaGruppo.clone();

    meshTesta = new THREE.InstancedMesh(geoTesta, matAnatre, anatre.length);
    meshTesta.name = '99: anatre testa';
    meshTesta.boundingSphere = sferaGruppo.clone();

    meshZampe = new THREE.InstancedMesh(geoZampa, matAnatre, anatre.length * 2);
    meshZampe.name = '99: anatre zampe';
    meshZampe.boundingSphere = sferaGruppo.clone();

    gruppo.add(meshCorpo, meshTesta, meshZampe);
    risorseGeo.push(geoCorpo, geoTesta, geoZampa);
    risorseMat.push(matAnatre);

    // Scia: InstancedMesh unica per tutti gli anelli (assente in modalità ridotto).
    if (!ridotto) {
      const nScie = anatre.length * SCIE_PER_ANATRA;
      const geoScia = new THREE.RingGeometry(0.80, 1.0, 10, 1);
      geoScia.rotateX(-Math.PI / 2);
      const arrAlfa = new Float32Array(nScie);
      attrSciaAlfa = new THREE.InstancedBufferAttribute(arrAlfa, 1);
      geoScia.setAttribute('aAlfa', attrSciaAlfa);

      matScia = creaMatScia(THREE);
      meshScia = new THREE.InstancedMesh(geoScia, matScia, nScie);
      meshScia.name = '99: scia anatre';
      meshScia.renderOrder = 2;
      meshScia.boundingSphere = sferaGruppo.clone();

      const mZero = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < nScie; i++) {
        meshScia.setMatrixAt(i, mZero);
        scie.push({ attivo: false, x: 0, y: 0, z: 0, eta: 0, durata: 1.5, rMax: 0.6 });
      }
      meshScia.instanceMatrix.needsUpdate = true;
      gruppo.add(meshScia);
      risorseGeo.push(geoScia);
      risorseMat.push(matScia);
    }
  }

  // Variabili riutilizzate in aggiorna() — ZERO allocazioni per fotogramma.
  let tempo = 0;
  let livelloNotte = 0;
  const _camPos = new THREE.Vector3();
  const _pos = new THREE.Vector3();
  const _scala = new THREE.Vector3();
  const _scalaUno = new THREE.Vector3(1, 1, 1);
  const _scalaZero = new THREE.Vector3(0, 0, 0);
  const _quat = new THREE.Quaternion();
  const _quatLoc = new THREE.Quaternion();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _matCorpo = new THREE.Matrix4();
  const _matLoc = new THREE.Matrix4();
  const _matFinale = new THREE.Matrix4();
  const _stRiva = { ang: 0, f: 1, sx: 0, sz: 0, rRiva: 1, rNorm: 0, dRiva: 0 };
  const _ptRiva = { x: 0, z: 0, nx: 0, nz: 0, r: 1 };
  const _ptMondo = { x: 0, z: 0 };

  // Verifica se un varco di un lago è già impegnato da un'altra anatra.
  function varcoOccupato(lago, varcoIdx, ignoraIdx) {
    const v = lago.varchi[varcoIdx];
    for (let i = 0; i < lago.anatreIdx.length; i++) {
      const idx = lago.anatreIdx[i];
      if (idx === ignoraIdx) continue;
      const altra = anatre[idx];
      if ((altra.stato === 'sale' || altra.stato === 'scende') && altra.varcoIdx === varcoIdx) {
        return true;
      }
      if (Math.hypot(altra.lx - v.lx, altra.lz - v.lz) < 1.15) {
        return true;
      }
    }
    return false;
  }

  // Sceglie il varco più vicino (o casuale libero) per uscire/rientrare.
  function scegliVarco(lago, d, preferisciVicino) {
    let migliore = -1;
    let bestScore = Infinity;
    for (let i = 0; i < lago.varchi.length; i++) {
      if (varcoOccupato(lago, i, d.idx)) continue;
      const v = lago.varchi[i];
      const dist = Math.hypot(d.lx - v.lx, d.lz - v.lz);
      const score = preferisciVicino ? dist : dist * (0.6 + rng() * 0.8);
      if (score < bestScore) {
        bestScore = score;
        migliore = i;
      }
    }
    return migliore;
  }

  // Imposta una nuova destinazione curva dolce in acqua.
  function nuovaMetaNuoto(d) {
    const passo = (0.7 + rng() * 1.4) * (rng() < 0.5 ? 1 : -1);
    d.metaAng = (d.metaAng + passo + DUE_PI) % DUE_PI;
    d.metaR = 0.16 + rng() * 0.58;
    d.vel = 0.26 + rng() * 0.22; // 0,26–0,48 m/s
  }

  // Avvia lo stato "beve" (2-3 sorsi).
  function iniziaBeve(d, dopo) {
    d.stato = 'beve';
    d.nSorsi = 2 + (rng() < 0.5 ? 1 : 0);
    d.tempoBeve = 0;
    d.dopoBeve = dopo;
    d.tempoStato = d.nSorsi * 1.65;
  }

  // Aggiorna la posizione/rotazione delle matrici di una singola anatra.
  function scriviMatriciAnatra(d, lago) {
    const i = d.idx;
    const bob = (1 - d.uTerra) * Math.sin(tempo * 2.7 + d.faseOsc) * 0.007;
    const yAcqua = lago.y + 0.045 + bob;
    const yTerra = lago.y + 0.155;
    d.y = yAcqua + (yTerra - yAcqua) * d.uTerra;

    // Matrice del corpo (in coordinate mondo).
    _pos.set(d.x, d.y, d.z);
    _euler.set(d.pitch, d.yaw, d.roll, 'YXZ');
    _quat.setFromEuler(_euler);
    _matCorpo.compose(_pos, _quat, _scalaUno);
    meshCorpo.setMatrixAt(i, _matCorpo);

    // Matrice testa+collo: agganciata alla base del collo, raccolta indietro di notte/inverno.
    const riposo = (livelloNotte > 0.6 || inverno) ? 1 : 0;
    const offY = 0.048 - riposo * 0.022;
    const offZ = 0.112 - riposo * 0.042;
    _pos.set(0, offY, offZ);
    _euler.set(d.headPitch, d.headYaw, 0, 'YXZ');
    _quatLoc.setFromEuler(_euler);
    _matLoc.compose(_pos, _quatLoc, _scalaUno);
    _matFinale.multiplyMatrices(_matCorpo, _matLoc);
    meshTesta.setMatrixAt(i, _matFinale);

    // Matrici zampe (2 istanze per anatra: 2*i sinistra, 2*i+1 destra).
    // Nascoste in acqua (scala 0), visibili ed alternate a terra.
    const vis = clamp((d.uTerra - 0.25) / 0.35, 0, 1);
    d.zampeVisibili = vis > 0.05;
    const cammina = d.uTerra > 0.35 ? clamp(Math.hypot(d.vx, d.vz) / 0.20, 0, 1) : 0;
    for (let lato = 0; lato < 2; lato++) {
      const idxZ = i * 2 + lato;
      if (vis <= 0.01) {
        _matFinale.makeScale(0, 0, 0);
        meshZampe.setMatrixAt(idxZ, _matFinale);
      } else {
        const segno = lato === 0 ? -1 : 1;
        const fase = d.fasePasso + (lato === 0 ? 0 : Math.PI);
        const osc = Math.sin(fase) * 0.46 * cammina;
        const alza = Math.max(0, Math.cos(fase)) * 0.016 * cammina;
        _pos.set(segno * 0.050, -0.048 + alza, -0.008);
        _euler.set(osc, 0, 0, 'YXZ');
        _quatLoc.setFromEuler(_euler);
        _scala.set(vis, vis, vis);
        _matLoc.compose(_pos, _quatLoc, _scala);
        _matFinale.multiplyMatrices(_matCorpo, _matLoc);
        meshZampe.setMatrixAt(idxZ, _matFinale);
      }
    }
  }

  // Scrive subito le matrici iniziali (prima del primo aggiorna).
  if (anatre.length > 0) {
    for (let i = 0; i < anatre.length; i++) {
      scriviMatriciAnatra(anatre[i], laghiInt[anatre[i].lagoIdx]);
    }
    meshCorpo.instanceMatrix.needsUpdate = true;
    meshTesta.instanceMatrix.needsUpdate = true;
    meshZampe.instanceMatrix.needsUpdate = true;
  }

  // Emette un anello di scia dietro l'anatra che nuota.
  function emettiScia(d, lago) {
    if (!meshScia) return;
    const base = d.idx * SCIE_PER_ANATRA;
    const slot = base + (d.prossimaScia % SCIE_PER_ANATRA);
    d.prossimaScia = (d.prossimaScia + 1) % SCIE_PER_ANATRA;
    const s = scie[slot];
    s.attivo = true;
    s.x = d.x - Math.sin(d.yaw) * 0.16;
    s.y = lago.y + 0.012;
    s.z = d.z - Math.cos(d.yaw) * 0.16;
    s.eta = 0;
    s.durata = 1.45 + rng() * 0.35;
    s.rMax = 0.52 + rng() * 0.18;
  }

  function aggiorna(dt, camera) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const h = Math.min(dt, 0.1);
    tempo += h;
    matAcqua.uniforms.t.value = tempo;

    if (anatre.length === 0) return;

    // Posizione camera per saltare le anatre dei laghi oltre 90 m.
    let haCamera = false;
    if (camera) {
      if (typeof camera.getWorldPosition === 'function') {
        camera.getWorldPosition(_camPos);
        haCamera = Number.isFinite(_camPos.x) && Number.isFinite(_camPos.z);
      } else if (camera.position) {
        _camPos.copy(camera.position);
        haCamera = Number.isFinite(_camPos.x) && Number.isFinite(_camPos.z);
      } else if (Number.isFinite(camera.x) && Number.isFinite(camera.z)) {
        _camPos.set(camera.x, camera.y || 0, camera.z);
        haCamera = true;
      }
    }

    const riposo = livelloNotte > 0.6 || inverno;
    const kYaw = 1 - Math.exp(-4.2 * h);
    const kTesta = 1 - Math.exp(-5.5 * h);
    const kRoll = 1 - Math.exp(-5.0 * h);
    const kTerra = 1 - Math.exp(-4.5 * h);
    const passoMax = Math.min(0.044, 0.58 * h); // sempre < 0,05 m per passo

    let anatreAggiornate = false;

    for (let li = 0; li < laghiInt.length; li++) {
      const lago = laghiInt[li];
      const lista = lago.anatreIdx;
      if (lista.length === 0) continue;

      if (haCamera) {
        const dx = lago.x - _camPos.x;
        const dy = lago.y - _camPos.y;
        const dz = lago.z - _camPos.z;
        if (dx * dx + dy * dy + dz * dz > DIST_CAMERA_MAX_SQ) continue;
      }
      anatreAggiornate = true;

      // Salva posizioni precedenti del lago per limitare in modo assoluto lo spostamento per passo.
      for (let a = 0; a < lista.length; a++) {
        const d = anatre[lista[a]];
        d.prevLx = d.lx;
        d.prevLz = d.lz;
      }

      // Fase 1: macchina a stati e sterzata di ogni anatra.
      for (let a = 0; a < lista.length; a++) {
        const d = anatre[lista[a]];
        statoRivaLocale(lago, d.lx, d.lz, _stRiva);

        let desVx = 0;
        let desVz = 0;
        let targetPitch = 0;
        let targetRoll = 0;
        let targetHeadPitch = 0;
        let targetHeadYaw = 0;
        let targetYaw = d.yaw;
        let haMetaYaw = false;

        if (riposo) {
          // Di notte (notte > 0,6) o in inverno: ferme sulla riva o tranquille in acqua, capo raccolto.
          if (d.uTerra >= 0.5) {
            d.stato = 'riva';
            desVx = 0;
            desVz = 0;
          } else {
            d.stato = 'nuota';
            // Se era vicina al bordo, rientra dolcemente appena dentro l'acqua.
            if (_stRiva.rNorm > 0.80) {
              const len = Math.hypot(d.lx, d.lz) || 1;
              desVx = (-d.lx / len) * 0.14;
              desVz = (-d.lz / len) * 0.14;
            }
          }
          targetHeadPitch = -0.14;
          targetHeadYaw = 0.48 * (d.idx % 2 === 0 ? 1 : -1);
          targetRoll = (1 - d.uTerra) * Math.sin(tempo * 1.6 + d.faseOsc) * 0.03;
        } else if (d.stato === 'nuota') {
          d.tempoStato -= h;
          const fMeta = fattoreRiva(lago, d.metaAng);
          const mx = lago.rx * d.metaR * fMeta * Math.cos(d.metaAng);
          const mz = lago.rz * d.metaR * fMeta * Math.sin(d.metaAng);
          const ddx = mx - d.lx;
          const ddz = mz - d.lz;
          const dist = Math.hypot(ddx, ddz);

          if (dist < 0.55) {
            nuovaMetaNuoto(d);
          } else {
            const v = clamp(d.vel, 0.25, 0.50);
            desVx = (ddx / dist) * v;
            desVz = (ddz / dist) * v;
          }
          // Spinta morbida verso l'interno se si avvicina troppo alla riva.
          if (_stRiva.rNorm > 0.84) {
            const kIn = (_stRiva.rNorm - 0.84) * 2.2;
            const len = Math.hypot(d.lx, d.lz) || 1;
            desVx -= (d.lx / len) * kIn;
            desVz -= (d.lz / len) * kIn;
          }

          targetRoll = Math.sin(tempo * 2.4 + d.faseOsc) * 0.055;
          targetHeadYaw = Math.sin(tempo * 0.9 + d.faseOsc) * 0.18;

          if (d.tempoStato <= 0) {
            const r = rng();
            if (r < 0.36) {
              iniziaBeve(d, 'nuota');
            } else if (r < 0.78) {
              const vi = scegliVarco(lago, d, false);
              if (vi >= 0) {
                d.stato = 'sale';
                d.subFase = 0;
                d.varcoIdx = vi;
                d.tempoStato = 18;
              } else {
                nuovaMetaNuoto(d);
                d.tempoStato = 5 + rng() * 6;
              }
            } else {
              nuovaMetaNuoto(d);
              d.tempoStato = 5 + rng() * 7;
            }
          }
        } else if (d.stato === 'sale') {
          d.tempoStato -= h;
          const v = lago.varchi[d.varcoIdx];
          // Sub-fase 0: raggiunge il lato acqua del varco; Sub-fase 1: esce sulla riva.
          const mx = d.subFase === 0 ? v.lx - v.nx * 0.35 : v.lx + v.nx * 0.62;
          const mz = d.subFase === 0 ? v.lz - v.nz * 0.35 : v.lz + v.nz * 0.62;
          const ddx = mx - d.lx;
          const ddz = mz - d.lz;
          const dist = Math.hypot(ddx, ddz);
          const vel = d.subFase === 0 ? 0.34 : 0.25;
          if (dist > 0.01) {
            desVx = (ddx / dist) * vel;
            desVz = (ddz / dist) * vel;
          }
          if (d.subFase === 0 && dist < 0.28) {
            d.subFase = 1;
          } else if (d.subFase === 1 && dist < 0.20) {
            d.stato = 'riva';
            d.tempoStato = 9 + rng() * 9;
            d.pausaRiva = 0.6 + rng() * 1.2;
            d.direzioneRiva = rng() < 0.5 ? 1 : -1;
            d.dRivaMeta = 0.62 + rng() * 0.26;
            d.angRivaMeta = v.ang + d.direzioneRiva * (0.28 + rng() * 0.42);
          } else if (d.tempoStato <= 0) {
            d.stato = d.uTerra > 0.5 ? 'riva' : 'nuota';
            d.tempoStato = 6 + rng() * 5;
          }
          targetRoll = Math.sin(d.fasePasso) * (0.05 + 0.06 * d.uTerra);
        } else if (d.stato === 'riva') {
          d.tempoStato -= h;
          if (d.pausaRiva > 0) {
            // Si ferma a guardarsi intorno.
            d.pausaRiva -= h;
            desVx = 0;
            desVz = 0;
            targetHeadYaw = Math.sin(tempo * 2.1 + d.faseOsc) * 0.62;
            targetHeadPitch = Math.sin(tempo * 1.1 + d.faseOsc) * 0.10;
            if (d.pausaRiva <= 0) {
              if (rng() < 0.30) d.direzioneRiva *= -1;
              d.dRivaMeta = 0.58 + rng() * 0.32;
              d.angRivaMeta = _stRiva.ang + d.direzioneRiva * (0.25 + rng() * 0.45);
            }
          } else {
            // Cammina seguendo l'arco della riva (evita di tagliare nell'acqua).
            const dAng = diffAngolo(_stRiva.ang, d.angRivaMeta);
            if (Math.abs(dAng) < 0.08) {
              d.pausaRiva = 1.6 + rng() * 2.2;
            } else {
              const passoAng = clamp(dAng, -0.24, 0.24);
              puntoRiva(lago, _stRiva.ang + passoAng, _ptRiva);
              const mx = _ptRiva.x + _ptRiva.nx * d.dRivaMeta;
              const mz = _ptRiva.z + _ptRiva.nz * d.dRivaMeta;
              const ddx = mx - d.lx;
              const ddz = mz - d.lz;
              const dist = Math.hypot(ddx, ddz) || 1;
              const vel = 0.22 + (d.idx % 3) * 0.025; // 0,22–0,27 m/s
              desVx = (ddx / dist) * vel;
              desVz = (ddz / dist) * vel;
              targetRoll = Math.sin(d.fasePasso) * 0.11;
              targetHeadPitch = Math.sin(d.fasePasso * 2) * 0.05;
            }
          }

          if (d.tempoStato <= 0) {
            const vi = scegliVarco(lago, d, true);
            if (vi >= 0) {
              d.stato = 'scende';
              d.subFase = 0;
              d.varcoIdx = vi;
              d.tempoStato = 20;
            } else {
              d.tempoStato = 4 + rng() * 4;
            }
          }
        } else if (d.stato === 'beve') {
          d.tempoBeve += h;
          const durataSorso = 1.65;
          const ciclo = (d.tempoBeve % durataSorso) / durataSorso;
          // Abbassa la testa in acqua, poi la rialza inclinandola all'indietro.
          if (ciclo < 0.34) {
            const u = ciclo / 0.34;
            targetHeadPitch = 1.12 * (u * u * (3 - 2 * u));
            targetPitch = 0.18 * u;
          } else if (ciclo < 0.52) {
            targetHeadPitch = 1.12;
            targetPitch = 0.18;
          } else if (ciclo < 0.82) {
            const u = (ciclo - 0.52) / 0.30;
            const s = u * u * (3 - 2 * u);
            targetHeadPitch = 1.12 + (-0.46 - 1.12) * s;
            targetPitch = 0.18 * (1 - s);
          } else {
            const u = (ciclo - 0.82) / 0.18;
            targetHeadPitch = -0.46 * (1 - u);
            targetPitch = 0;
          }
          // Se è sul bordo rivolge il muso verso l'acqua.
          if (d.uTerra > 0.25) {
            const wInX = -d.lx * lago.cos - d.lz * lago.sin;
            const wInZ =  d.lx * lago.sin - d.lz * lago.cos;
            targetYaw = Math.atan2(wInX, wInZ);
            haMetaYaw = true;
          }
          targetRoll = (1 - d.uTerra) * Math.sin(tempo * 2.0 + d.faseOsc) * 0.03;

          if (d.tempoBeve >= d.nSorsi * durataSorso) {
            if (d.dopoBeve === 'scende') {
              d.stato = 'scende';
              d.subFase = 1;
              d.tempoStato = 14;
            } else {
              d.stato = 'nuota';
              nuovaMetaNuoto(d);
              d.tempoStato = 6 + rng() * 7;
            }
          }
        } else if (d.stato === 'scende') {
          d.tempoStato -= h;
          const v = lago.varchi[d.varcoIdx];
          if (d.subFase === 0) {
            // Segue la fascia sulla riva fino al varco scelto.
            const dAng = diffAngolo(_stRiva.ang, v.ang);
            let mx, mz;
            if (Math.abs(dAng) > 0.22) {
              const passoAng = clamp(dAng, -0.24, 0.24);
              puntoRiva(lago, _stRiva.ang + passoAng, _ptRiva);
              mx = _ptRiva.x + _ptRiva.nx * 0.65;
              mz = _ptRiva.z + _ptRiva.nz * 0.65;
            } else {
              mx = v.lx + v.nx * 0.18;
              mz = v.lz + v.nz * 0.18;
            }
            const ddx = mx - d.lx;
            const ddz = mz - d.lz;
            const dist = Math.hypot(ddx, ddz);
            if (dist > 0.01) {
              desVx = (ddx / dist) * 0.26;
              desVz = (ddz / dist) * 0.26;
            }
            targetRoll = Math.sin(d.fasePasso) * 0.10;
            if (Math.abs(dAng) < 0.20 && dist < 0.24) {
              if (rng() < 0.35) {
                iniziaBeve(d, 'scende');
              } else {
                d.subFase = 1;
              }
            }
          } else {
            // Scende dal varco verso l'acqua.
            const mx = v.lx - v.nx * 0.68;
            const mz = v.lz - v.nz * 0.68;
            const ddx = mx - d.lx;
            const ddz = mz - d.lz;
            const dist = Math.hypot(ddx, ddz);
            if (dist > 0.01) {
              desVx = (ddx / dist) * 0.30;
              desVz = (ddz / dist) * 0.30;
            }
            targetRoll = Math.sin(d.fasePasso) * (0.04 + 0.06 * d.uTerra);
            if (dist < 0.24 || _stRiva.rNorm < 0.80) {
              d.stato = 'nuota';
              nuovaMetaNuoto(d);
              d.tempoStato = 6 + rng() * 8;
            }
          }
          if (d.tempoStato <= 0) {
            d.stato = _stRiva.rNorm < 0.96 ? 'nuota' : 'riva';
            d.tempoStato = 6 + rng() * 5;
          }
        }

        // Repulsione morbida dalle altre anatre dello stesso lago (raggio di guardia 1,05 m).
        if (!(riposo && d.uTerra >= 0.5)) {
          for (let b = 0; b < lista.length; b++) {
            if (b === a) continue;
            const altra = anatre[lista[b]];
            const rx = d.lx - altra.lx;
            const rz = d.lz - altra.lz;
            const dist = Math.hypot(rx, rz);
            if (dist > 0.0001 && dist < 1.05) {
              const forza = ((1.05 - dist) / 1.05) * 0.52;
              desVx += (rx / dist) * forza;
              desVz += (rz / dist) * forza;
            }
          }
        }

        // Smorzamento continuo della velocità (evita scatti nei cambi di stato).
        const kVel = 1 - Math.exp(-5.0 * h);
        d.vx += (desVx - d.vx) * kVel;
        d.vz += (desVz - d.vz) * kVel;

        // Limite di velocità compatibile con i vincoli fisici.
        const sp = Math.hypot(d.vx, d.vz);
        const vMax = d.uTerra > 0.5 ? 0.36 : 0.52;
        if (sp > vMax) {
          d.vx = (d.vx / sp) * vMax;
          d.vz = (d.vz / sp) * vMax;
        }

        d.lx += d.vx * h;
        d.lz += d.vz * h;

        // Calcola orientamento mondo dalla velocità locale.
        const spNow = Math.hypot(d.vx, d.vz);
        if (spNow > 0.04) {
          const wvx =  d.vx * lago.cos + d.vz * lago.sin;
          const wvz = -d.vx * lago.sin + d.vz * lago.cos;
          targetYaw = Math.atan2(wvx, wvz);
          haMetaYaw = true;
        }
        if (haMetaYaw) {
          d.yaw += diffAngolo(d.yaw, targetYaw) * kYaw;
        }
        d.roll += (targetRoll - d.roll) * kRoll;
        d.pitch += (targetPitch - d.pitch) * kRoll;
        d.headPitch += (targetHeadPitch - d.headPitch) * kTesta;
        d.headYaw += (targetHeadYaw - d.headYaw) * kTesta;
        d.fasePasso += spNow * h * 15.5;
      }

      // Fase 2: separazione rigorosa tra anatre (>= 0,6 m target) + vincolo di riva (<= 1,06 m).
      for (let iter = 0; iter < 3; iter++) {
        for (let a = 0; a < lista.length; a++) {
          const da = anatre[lista[a]];
          for (let b = a + 1; b < lista.length; b++) {
            const db = anatre[lista[b]];
            let rx = db.lx - da.lx;
            let rz = db.lz - da.lz;
            let dist = Math.hypot(rx, rz);
            if (dist < DIST_MIN_ANATRE) {
              if (dist < 0.0001) {
                const ang = ((a * 7 + b * 13) % 16) * (DUE_PI / 16);
                rx = Math.cos(ang);
                rz = Math.sin(ang);
                dist = 1;
              } else {
                rx /= dist;
                rz /= dist;
              }
              const spinta = (DIST_MIN_ANATRE - dist) * 0.52;
              const fa = (riposo && da.uTerra >= 0.5) ? 0.15 : 0.5;
              const fb = (riposo && db.uTerra >= 0.5) ? 0.15 : 0.5;
              const normF = fa + fb || 1;
              da.lx -= rx * spinta * (fa / normF) * 2;
              da.lz -= rz * spinta * (fa / normF) * 2;
              db.lx += rx * spinta * (fb / normF) * 2;
              db.lz += rz * spinta * (fb / normF) * 2;
            }
          }
        }

        // Vincolo rigoroso dentro riva + 1,06 m (e per "nuota" dentro il lago).
        for (let a = 0; a < lista.length; a++) {
          const d = anatre[lista[a]];
          statoRivaLocale(lago, d.lx, d.lz, _stRiva);
          const limiteOut = d.stato === 'nuota' ? -0.08 : MAX_FUORI_RIVA;
          if (_stRiva.dRiva > limiteOut) {
            const rTarget = Math.max(0.15, (_stRiva.rRiva + limiteOut) / _stRiva.rRiva);
            const scala = rTarget / (_stRiva.rNorm || 1);
            d.lx *= scala;
            d.lz *= scala;
          }
        }
      }

      // Fase 3: garantisce spostamento per passo < 0,05 m, aggiorna quota, scie e matrici.
      for (let a = 0; a < lista.length; a++) {
        const d = anatre[lista[a]];
        const dx = d.lx - d.prevLx;
        const dz = d.lz - d.prevLz;
        const passo = Math.hypot(dx, dz);
        if (passo > passoMax) {
          const s = passoMax / passo;
          d.lx = d.prevLx + dx * s;
          d.lz = d.prevLz + dz * s;
        }

        // Ricontrolla sicurezza del limite esterno dopo il clamp del passo.
        statoRivaLocale(lago, d.lx, d.lz, _stRiva);
        if (_stRiva.dRiva > MAX_FUORI_RIVA) {
          const rTarget = (_stRiva.rRiva + MAX_FUORI_RIVA) / _stRiva.rRiva;
          const scala = rTarget / (_stRiva.rNorm || 1);
          d.lx *= scala;
          d.lz *= scala;
          statoRivaLocale(lago, d.lx, d.lz, _stRiva);
        }

        // Transizione continua di quota tra acqua (uTerra=0) e riva (uTerra=1).
        const targetUTerra = clamp((_stRiva.rNorm - 0.94) / 0.11, 0, 1);
        d.uTerra += (targetUTerra - d.uTerra) * kTerra;

        localeAMondo(lago, d.lx, d.lz, _ptMondo);
        d.x = _ptMondo.x;
        d.z = _ptMondo.z;

        scriviMatriciAnatra(d, lago);

        // Emette anelli di increspatura quando nuota.
        if (meshScia && d.uTerra < 0.25 && passo / h > 0.14) {
          d.timerScia -= h;
          if (d.timerScia <= 0) {
            emettiScia(d, lago);
            d.timerScia = 0.52 + rng() * 0.25;
          }
        }
      }
    }

    if (anatreAggiornate) {
      meshCorpo.instanceMatrix.needsUpdate = true;
      meshTesta.instanceMatrix.needsUpdate = true;
      meshZampe.instanceMatrix.needsUpdate = true;
    }

    // Aggiorna gli anelli di scia attivi.
    if (meshScia) {
      const arrAlfa = attrSciaAlfa.array;
      let sciaMod = false;
      for (let i = 0; i < scie.length; i++) {
        const s = scie[i];
        if (!s.attivo) continue;
        sciaMod = true;
        s.eta += h;
        if (s.eta >= s.durata) {
          s.attivo = false;
          arrAlfa[i] = 0;
          _matFinale.makeScale(0, 0, 0);
          meshScia.setMatrixAt(i, _matFinale);
        } else {
          const u = s.eta / s.durata;
          const r = 0.11 + u * s.rMax;
          const fadeIn = Math.min(1, u * 5);
          const fadeOut = (1 - u) * (1 - u);
          arrAlfa[i] = 0.44 * fadeIn * fadeOut;
          _pos.set(s.x, s.y, s.z);
          _quat.identity();
          _scala.set(r, 1, r);
          _matFinale.compose(_pos, _quat, _scala);
          meshScia.setMatrixAt(i, _matFinale);
        }
      }
      if (sciaMod) {
        meshScia.instanceMatrix.needsUpdate = true;
        attrSciaAlfa.needsUpdate = true;
      }
    }
  }

  function notte(acceso) {
    livelloNotte = clamp(Number(acceso) || 0, 0, 1);
    matAcqua.uniforms.notte.value = livelloNotte;
    if (matScia) matScia.uniforms.notte.value = livelloNotte;
  }

  function dispose() {
    for (let i = 0; i < risorseGeo.length; i++) risorseGeo[i].dispose();
    for (let i = 0; i < risorseMat.length; i++) risorseMat[i].dispose();
    gruppo.clear();
  }

  return {
    gruppo,
    aggiorna,
    notte,
    anatre,
    dispose,
  };
}
