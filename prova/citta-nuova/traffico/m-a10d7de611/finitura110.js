const vernici = new WeakMap();

export function vernice110(mat) {
  if (!mat.isMeshStandardMaterial && !mat.isMeshPhysicalMaterial) return mat;

  // Canali lineari: i bianchi chiari e quasi neutri non hanno scaglie.
  const { r, g, b } = mat.color;
  const minimo = Math.min(r, g, b);
  const bianco = minimo > 0.72 && Math.max(r, g, b) - minimo < 0.16;
  const scaglie = vernici.get(mat) ?? { value: 0 };
  scaglie.value = bianco && !mat.userData.arcobaleno ? 0 : 1;
  if (vernici.has(mat)) return mat;
  vernici.set(mat, scaglie);

  const compila = mat.onBeforeCompile;
  const chiave = mat.customProgramCacheKey;
  function compilaVernice(shader, renderer) {
    compila.call(this, shader, renderer);
    shader.uniforms.scaglie110 = scaglie;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 carrozzeria110;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ncarrozzeria110 = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec3 carrozzeria110;
uniform float scaglie110;`)
      .replace("#include <lights_physical_fragment>", `
// Celle fini in metri locali, attenuate prima che diventino subpixel.
vec3 celle110 = carrozzeria110 * 220.0;
float filtro110 = 1.0 - smoothstep(0.3, 0.9, max3(fwidth(celle110)));
float cella110 = fract(dot(floor(celle110), vec3(0.1031, 0.11369, 0.13787)));
float grana110 = fract(cella110 * (cella110 + 19.19)) - 0.5;
roughnessFactor += grana110 * filtro110 * scaglie110 * 0.045;

vec3 vista110 = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vViewPosition);
float fronte110 = saturate(dot(normal, vista110));
diffuseColor.rgb *= mix(0.86 + 0.04 * diffuseColor.rgb, vec3(1.04), fronte110);

// Due onde di rumore triangolare, a frequenza doppia e con direzioni diverse.
vec2 fase110 = vec2(dot(carrozzeria110, vec3(6.7, 4.1, 2.9)),
                   dot(carrozzeria110, vec3(-5.8, 8.2, 13.4)));
float erosione110 = dot(abs(fract(fase110) - 0.5), vec2(1.3, 0.7));
float polvere110 = 0.12 * (1.0 - smoothstep(0.0, 0.55, carrozzeria110.y)) * erosione110;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.39, 0.34, 0.27), polvere110);
#include <lights_physical_fragment>`)
      .replace("#include <opaque_fragment>", `
outgoingLight *= mix(0.75, 1.0, smoothstep(0.0, 0.35, carrozzeria110.y));
#include <opaque_fragment>`);
  }
  // In r160 la chiave predefinita legge onBeforeCompile.toString().
  compilaVernice.toString = () => compila.toString();
  mat.onBeforeCompile = compilaVernice;
  mat.customProgramCacheKey = function () {
    return chiave.call(this) + ":vernice110";
  };
  mat.needsUpdate = true;
  return mat;
}

export function creaRuoteMosse110(T, max = 96) {
  const geometria = new T.CircleGeometry(1, 24);
  const sfoca = new T.InstancedBufferAttribute(new Float32Array(max), 1);
  geometria.setAttribute("sfoca110", sfoca.setUsage(T.DynamicDrawUsage));
  const materiale = new T.ShaderMaterial({
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    fog: true,
    uniforms: T.UniformsUtils.clone(T.UniformsLib.fog),
    vertexShader: `
      #include <common>
      #include <fog_pars_vertex>
      #include <logdepthbuf_pars_vertex>
      attribute float sfoca110;
      varying vec2 disco110;
      varying float opacita110;
      void main() {
        disco110 = position.xy;
        opacita110 = sfoca110;
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <logdepthbuf_vertex>
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <common>
      #include <fog_pars_fragment>
      #include <logdepthbuf_pars_fragment>
      varying vec2 disco110;
      varying float opacita110;
      void main() {
        #include <logdepthbuf_fragment>
        float r = length(disco110);
        float grigio = 0.075 + 0.18 * smoothstep(0.16, 0.32, r)
                   - 0.085 * smoothstep(0.47, 0.64, r)
                   + 0.13 * smoothstep(0.70, 0.87, r);
        float bordo = 1.0 - smoothstep(0.91, 0.99, r);
        gl_FragColor = vec4(vec3(grigio), opacita110 * bordo);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `
  });
  const mesh = new T.InstancedMesh(geometria, materiale, max);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.raycast = () => {};
  mesh.userData.distanzaDisegno = true;
  mesh.visible = false;
  mesh.count = 0;

  const posa = new T.Matrix4();
  const scala = new T.Vector3();
  let usati = 0;
  return {
    mesh,
    inizia() { usati = 0; },
    // Il disco sta in XY, con asse Z come w.p.rotation.z. Il pivot w.p è
    // al centro dell'asse: moltiplicare la sua matrixWorld aggiornata per
    // una traslazione locale (0, 0, z) fino alla faccia esterna di ogni cerchio.
    // Se mesh ha un genitore trasformato, premoltiplicare per l'inversa della
    // matrixWorld di mesh. Passare il raggio del cerchio, senza pneumatico.
    aggiungi(matrice, raggio, velocita) {
      if (usati >= max || !(velocita > 4) || !(raggio > 0)) return;
      posa.copy(matrice).scale(scala.set(raggio, raggio, 1));
      mesh.setMatrixAt(usati, posa);
      sfoca.setX(usati, 0.85 * Math.min((velocita - 4) / 7, 1));
      usati++;
    },
    fine() {
      mesh.count = usati;
      mesh.visible = usati > 0;
      if (usati > 0) {
        mesh.instanceMatrix.needsUpdate = true;
        sfoca.needsUpdate = true;
      }
    }
  };
}
