// Modelli in metri, rivolti verso +z. Gli attributi restano nello spazio locale.
function sagoma(T) {
  const posizioni = [], normali = [], colori = [], parti = [], arti = [];
  const colore = new T.Color();

  function aggiungi(g, tinta, parte, arto = 0, lato = 0, perno = 0) {
    colore.setHex(tinta);
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const indici = g.getIndex();
    const count = indici ? indici.count : p.count;
    for (let i = 0; i < count; i++) {
      const j = indici ? indici.getX(i) : i;
      posizioni.push(p.getX(j), p.getY(j), p.getZ(j));
      normali.push(n.getX(j), n.getY(j), n.getZ(j));
      colori.push(colore.r, colore.g, colore.b);
      parti.push(parte);
      arti.push(arto, lato, perno);
    }
  }

  // Sezioni ellittiche [quota, semilarghezza, semiprofondità] fra due poli.
  // Le normali seguono la pendenza del profilo e sono condivise fra i settori.
  function profilo(a, b, sezioni, lati, ...stile) {
    const p = [], n = [], indici = [];
    const asse = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const lunghezza = asse.length();
    const rotazione = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), asse.normalize());
    for (let i = 0; i < sezioni.length; i++) {
      const [y, rx, rz] = sezioni[i];
      const prima = sezioni[i - 1], dopo = sezioni[i + 1];
      if (!prima || !dopo) {
        p.push(0, y * lunghezza, 0);
        n.push(0, prima ? 1 : -1, 0);
        continue;
      }
      const dySotto = (y - prima[0]) * lunghezza;
      const dySopra = (dopo[0] - y) * lunghezza;
      for (let j = 0; j < lati; j++) {
        const angolo = j * 2 * Math.PI / lati;
        const c = Math.cos(angolo), s = Math.sin(angolo);
        const pendenzaSotto = ((rx - prima[1]) * rz * c * c + (rz - prima[2]) * rx * s * s) / dySotto;
        const pendenzaSopra = ((dopo[1] - rx) * rz * c * c + (dopo[2] - rz) * rx * s * s) / dySopra;
        const normale = new T.Vector3(c * rz, -pendenzaSotto, s * rx).normalize();
        normale.add(new T.Vector3(c * rz, -pendenzaSopra, s * rx).normalize()).normalize();
        p.push(rx * c, y * lunghezza, rz * s);
        n.push(normale.x, normale.y, normale.z);
      }
    }
    const ultimoPolo = p.length / 3 - 1;
    for (let j = 0; j < lati; j++) {
      const prossimo = (j + 1) % lati;
      indici.push(0, 1 + j, 1 + prossimo);
      for (let i = 1; i < sezioni.length - 2; i++) {
        const sotto = 1 + (i - 1) * lati, sopra = sotto + lati;
        indici.push(sotto + j, sopra + j, sotto + prossimo);
        indici.push(sotto + prossimo, sopra + j, sopra + prossimo);
      }
      const ultimoAnello = ultimoPolo - lati;
      indici.push(ultimoAnello + j, ultimoPolo, ultimoAnello + prossimo);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setIndex(indici);
    g.applyQuaternion(rotazione).translate(...a);
    aggiungi(g, ...stile);
  }

  function ellisse(centro, raggi, lati, fasce, inclinazione, ...stile) {
    const g = new T.SphereGeometry(1, lati, fasce);
    g.scale(...raggi).rotateX(inclinazione).translate(...centro);
    aggiungi(g, ...stile);
  }

  function risultato() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(posizioni, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(normali, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colori, 3));
    g.setAttribute('parte110', new T.Float32BufferAttribute(parti, 1));
    g.setAttribute('arto110', new T.Float32BufferAttribute(arti, 3));
    return g;
  }

  return { aggiungi, profilo, ellisse, risultato };
}

const PELLE = 0xc28b6a;
const SCARPE = 0x383b3e;
const TESSUTO = 0xffffff;
const BUSTO = [
  [0, 0, 0], [0.09, 0.148, 0.096], [0.36, 0.132, 0.091],
  [0.76, 0.193, 0.108], [0.91, 0.145, 0.087], [1, 0, 0]
];

function arto(figura, a, b, largo, stretto, ...stile) {
  figura.profilo(a, b, [
    [0, 0, 0], [0.11, largo, largo], [0.50, largo * 0.83, largo * 0.83],
    [0.90, stretto, stretto], [1, 0, 0]
  ], 6, ...stile);
}

export function geometriaPedone110(T) {
  const figura = sagoma(T);
  figura.profilo([0, 0.835, 0], [0, 1.485, 0], BUSTO, 8, TESSUTO, 1);
  figura.ellisse([0, 1.495, 0.008], [0.054, 0.084, 0.051], 6, 3, 0, PELLE, 0);
  figura.ellisse([0, 1.624, 0.014], [0.088, 0.115, 0.097], 8, 4, 0, PELLE, 0);
  figura.ellisse([0, 1.657, -0.009], [0.092, 0.093, 0.097], 8, 3, -0.22, 0xf4f1ed, 3);

  for (const lato of [-1, 1]) {
    arto(figura, [lato * 0.084, 0.93, 0], [lato * 0.095, 0.074, 0],
      0.078, 0.039, TESSUTO, 2, 1, lato, 0.90);
    figura.ellisse([lato * 0.095, 0.045, 0.048], [0.053, 0.045, 0.124],
      5, 4, 0, SCARPE, 0, 1, lato, 0.90);
    arto(figura, [lato * 0.162, 1.393, 0], [lato * 0.218, 0.872, 0.005],
      0.057, 0.029, TESSUTO, 1, 2, lato, 1.36);
    figura.ellisse([lato * 0.218, 0.856, 0.008], [0.033, 0.058, 0.031],
      6, 3, 0, PELLE, 0, 2, lato, 1.36);
  }
  return figura.risultato();
}

export function geometriaCiclista110(T) {
  const figura = sagoma(T);
  const dietro = [0, 0.34, -0.535], davanti = [0, 0.34, 0.535];
  const pedivella = [0, 0.335, -0.095], piantone = [0, 0.785, -0.265];
  const sterzo = [0, 0.808, 0.348], baseSterzo = [0, 0.676, 0.391];
  const manubrio = [0, 0.934, 0.395];
  const METALLO = 0x53595e, GOMMA = 0x292c30;

  function tubo(a, b, raggio, tinta, parte, lati = 6) {
    const da = new T.Vector3().fromArray(a), aFine = new T.Vector3().fromArray(b);
    const asse = aFine.clone().sub(da);
    // Le estremità entrano nei giunti o negli oggetti a cui sono fissate.
    const g = new T.CylinderGeometry(raggio, raggio, asse.length(), lati, 1, true);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), asse.normalize()));
    const centro = da.lerp(aFine, 0.5);
    figura.aggiungi(g.translate(centro.x, centro.y, centro.z), tinta, parte);
  }

  for (const mozzo of [dietro, davanti]) {
    const ruota = new T.TorusGeometry(0.322, 0.018, 3, 12);
    ruota.rotateY(Math.PI / 2).translate(...mozzo);
    figura.aggiungi(ruota, GOMMA, 0);
    // Tre raggi passanti per ruota. Il mozzo coincide con il loro incrocio.
    for (let i = 0; i < 3; i++) {
      const angolo = i * Math.PI / 3;
      const y = Math.cos(angolo) * 0.325, z = Math.sin(angolo) * 0.325;
      tubo([0, mozzo[1] + y, mozzo[2] + z], [0, mozzo[1] - y, mozzo[2] - z],
        0.005, METALLO, 0, 4);
    }
  }

  for (const [a, b, raggio] of [
    [piantone, sterzo, 0.023], [pedivella, baseSterzo, 0.026],
    [pedivella, piantone, 0.024], [sterzo, baseSterzo, 0.025],
    [dietro, piantone, 0.018], [dietro, pedivella, 0.018]
  ]) tubo(a, b, raggio, TESSUTO, 4);
  tubo(baseSterzo, davanti, 0.025, TESSUTO, 4);
  tubo(sterzo, manubrio, 0.022, METALLO, 0);
  tubo([-0.258, manubrio[1], manubrio[2]], [0.258, manubrio[1], manubrio[2]], 0.018, GOMMA, 0);
  tubo(piantone, [0, 0.861, -0.29], 0.020, METALLO, 0);
  figura.ellisse([0, 0.859, -0.263], [0.091, 0.025, 0.125], 6, 2, 0, GOMMA, 0);

  figura.profilo([0, 0.862, -0.285], [0, 1.343, 0.082], BUSTO, 8, TESSUTO, 1);
  tubo([0, 1.305, 0.058], [0, 1.436, 0.136], 0.049, PELLE, 0);
  figura.ellisse([0, 1.473, 0.149], [0.084, 0.102, 0.095], 8, 4, 0.12, PELLE, 0);
  figura.ellisse([0, 1.537, 0.132], [0.095, 0.061, 0.109], 8, 3, -0.12, TESSUTO, 3);

  // Le pedivelle sono opposte. Le suole appoggiano sui pedali della bici.
  for (const lato of [-1, 1]) {
    const alto = lato === 1;
    const pedale = [lato * 0.132, pedivella[1] + lato * 0.111, pedivella[2] + lato * 0.108];
    tubo(pedivella, pedale, 0.014, METALLO, 0, 4);
    tubo([lato * 0.086, pedale[1], pedale[2]], [lato * 0.174, pedale[1], pedale[2]], 0.018, GOMMA, 0, 4);
    const ginocchio = [lato * 0.121, alto ? 0.763 : 0.634, alto ? 0.215 : 0.11];
    const caviglia = [pedale[0], pedale[1] + 0.052, pedale[2] - 0.045];
    tubo([lato * 0.084, 0.913, -0.268], ginocchio, 0.065, TESSUTO, 2);
    tubo(ginocchio, caviglia, 0.044, TESSUTO, 2);
    figura.ellisse(ginocchio, [0.065, 0.063, 0.061], 6, 3, 0, TESSUTO, 2);
    figura.ellisse([pedale[0], pedale[1] + 0.047, pedale[2] + 0.018],
      [0.049, 0.034, 0.106], 6, 3, 0, SCARPE, 0);

    const gomito = [lato * 0.208, 1.071, 0.205];
    const mano = [lato * 0.234, manubrio[1] + 0.012, manubrio[2]];
    tubo([lato * 0.155, 1.249, 0.045], gomito, 0.047, TESSUTO, 1);
    tubo(gomito, mano, 0.031, PELLE, 0);
    figura.ellisse(gomito, [0.045, 0.044, 0.045], 5, 2, 0, TESSUTO, 1);
    figura.ellisse(mano, [0.031, 0.029, 0.041], 4, 2, 0, PELLE, 0);
  }
  return figura.risultato();
}

// Le tavolozze sono definite in sRGB e convertite in lineare come i colori dei vertici.
const TAVOLOZZE = {
  pantaloni: [0x2e3e50, 0x535c62, 0x6a6253, 0x344546, 0x423b3b],
  capelli: [0x272322, 0x584035, 0x795937, 0xa58c61, 0x696461],
  caschi: [0x454c57, 0xe0ded5, 0x762e26, 0x3d635e, 0x6d6976],
  telai: [0x345546, 0x3b596e, 0x763e35, 0x746758, 0x454951]
};

function tavolozzaGLSL(T, nome, tinte) {
  const colore = new T.Color();
  const campioni = tinte.map(tinta => {
    colore.setHex(tinta);
    return 'vec3(' + [colore.r, colore.g, colore.b].map(c => c.toFixed(6)).join(', ') + ')';
  });
  return `vec3 ${nome}110(float indice) {
    ${campioni.slice(0, -1).map((c, i) => `if (indice < ${i + 1}.0) return ${c};`).join('\n    ')}
    return ${campioni.at(-1)};
  }`;
}

export function materiale110(T, base) {
  const materiale = base.clone();
  const precedente = base.onBeforeCompile;
  const tavolozze = Object.entries(TAVOLOZZE).map(([nome, tinte]) => tavolozzaGLSL(T, nome, tinte));
  materiale.vertexColors = true;
  if (base.defines) materiale.defines = { ...base.defines };
  materiale.customProgramCacheKey = () => base.customProgramCacheKey() + ':110';
  materiale.onBeforeCompile = function (shader, renderer) {
    precedente.call(this, shader, renderer);
    const colore = T.ShaderChunk.color_vertex.replace('vColor.xyz *= instanceColor.xyz;', `
      if (parte110 == 1.0) {
        vColor.xyz *= instanceColor.xyz;
      } else if (parte110 > 1.0) {
        // La tinta dipende dal colore, quindi segue la figura anche dopo il riordino.
        float indice = fract(dot(instanceColor.xyz, vec3(13.731, 57.913, 31.467))) * 5.0;
        if (parte110 == 2.0) vColor.xyz *= pantaloni110(indice);
        else if (parte110 == 3.0) {
          #ifdef CASCO_110
            vColor.xyz *= caschi110(indice);
          #else
            vColor.xyz *= capelli110(indice);
          #endif
        } else vColor.xyz *= telai110(indice);
      }
    `);
    shader.vertexShader = `
      attribute float parte110;
      attribute vec3 arto110;
      #ifdef USE_INSTANCING
        attribute vec2 moto110;
      #endif
      ${tavolozze.join('\n')}
      vec3 ruota110(vec3 v, float s, float c) {
        return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z);
      }
    ` + shader.vertexShader
      .replace('#include <color_vertex>', colore)
      .replace('#include <beginnormal_vertex>', `
        #include <beginnormal_vertex>
        #ifdef USE_INSTANCING
          float angolo110 = 0.0;
          if (arto110.x > 0.0) {
            float corsa110 = arto110.x == 1.0 ? 0.45 : -0.35;
            angolo110 = sin(moto110.x) * clamp(moto110.y, 0.0, 1.0) * arto110.y * corsa110;
          }
          float seno110 = sin(angolo110), coseno110 = cos(angolo110);
          objectNormal = ruota110(objectNormal, seno110, coseno110);
          #ifdef USE_TANGENT
            objectTangent = ruota110(objectTangent, seno110, coseno110);
          #endif
        #endif
      `)
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 perno110 = vec3(0.0, arto110.z, 0.0);
          transformed = perno110 + ruota110(transformed - perno110, seno110, coseno110);
        #endif
      `);
  };
  return materiale;
}

export function creaFigure110(T, base, max) {
  function prepara(geometria, nome, casco = false) {
    const materiale = materiale110(T, base);
    if (casco) materiale.defines = { ...materiale.defines, CASCO_110: 1 };
    const mesh = new T.InstancedMesh(geometria, materiale, max);
    mesh.name = nome;
    mesh.frustumCulled = false;
    mesh.raycast = () => {};
    mesh.userData.distanzaDisegno = true;
    mesh.count = 0;
    mesh.visible = false;

    const moto = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2);
    geometria.setAttribute('moto110', moto);
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    const attributi = [mesh.instanceMatrix, mesh.instanceColor, moto];
    const intervalli = attributi.map(attributo => {
      attributo.setUsage(T.DynamicDrawUsage);
      attributo.addUpdateRange(0, 0);
      const intervallo = attributo.updateRanges[0];
      attributo.clearUpdateRanges();
      return intervallo;
    });

    function scrivi(matrice, colore, fase, ampiezza) {
      const i = mesh.count;
      if (i >= max) return;
      mesh.setMatrixAt(i, matrice);
      mesh.setColorAt(i, colore);
      moto.setXY(i, fase, ampiezza);
      mesh.count++;
    }

    function aggiorna() {
      mesh.visible = mesh.count > 0;
      for (let i = 0; i < attributi.length; i++) {
        const a = attributi[i], intervallo = intervalli[i];
        a.clearUpdateRanges();
        if (mesh.visible) {
          // Il renderer svuota updateRanges dopo l'upload. Riutilizziamo lo stesso oggetto.
          intervallo.count = mesh.count * a.itemSize;
          a.updateRanges.push(intervallo);
          a.needsUpdate = true;
        }
      }
    }

    return { mesh, scrivi, aggiorna };
  }

  const persone = prepara(geometriaPedone110(T), '110: pedoni lontani');
  const bici = prepara(geometriaCiclista110(T), '110: ciclisti lontani', true);
  return {
    pedoni: persone.mesh,
    ciclisti: bici.mesh,
    inizia() {
      persone.mesh.count = 0;
      bici.mesh.count = 0;
    },
    pedone(matrice, colore, fase, ampiezza) {
      persone.scrivi(matrice, colore, fase, ampiezza);
    },
    ciclista(matrice, colore) {
      bici.scrivi(matrice, colore, 0, 0);
    },
    fine() {
      persone.aggiorna();
      bici.aggiorna();
    }
  };
}
