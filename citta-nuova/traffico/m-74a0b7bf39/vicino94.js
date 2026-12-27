// Compito 94: di una mesh unica disegna solo i tratti vicini e davanti alla telecamera, senza aggiungere disegni.
// tratti: [{ x, z, da, n }] in indici (o vertici, se la mesh non ha indice). L'indice si riscrive solo quando cambia l'insieme.
// La seconda metà dell'indice resta intera: serve alla mappa delle ombre fisse, che si calcola una volta per tutta la città.
export function soloVicini94(T, mesh, tratti, raggio) {
  const g = mesh.geometry, tot = g.index ? g.index.count : g.attributes.position.count;
  const base = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: tot }, (_, i) => i);
  g.computeBoundingSphere();
  const doppio = new Uint32Array(tot * 2); doppio.set(base); doppio.set(base, tot);
  const indice = new T.BufferAttribute(doppio, 1);
  indice.setUsage(T.DynamicDrawUsage); g.setIndex(indice); g.setDrawRange(0, tot);
  let chiave = null, vivi = tot;
  if (mesh.castShadow) {
    mesh.onBeforeShadow = () => g.setDrawRange(tot, tot);
    mesh.onAfterShadow = () => g.setDrawRange(0, vivi);
  }
  // dir: direzione dello sguardo sul piano (facoltativa). Margine largo: 70° per lato più 30 m attorno.
  return (x, y, z, dir) => {
    const l = dir ? Math.hypot(dir.x, dir.z) : 0;
    let k = '';
    for (const t of tratti) {
      const dx = t.x - x, dz = t.z - z, d = Math.hypot(dx, dz);
      // Isteresi di 8 m: camminando sul confine i dettagli non lampeggiano.
      let si = Math.hypot(d, y) < raggio + (t.si ? 8 : 0);
      if (si && l > 0.35 && d > 30) si = (dx * dir.x + dz * dir.z) / l > d * (t.si ? 0.28 : 0.34) - 6;
      t.si = si; k += si ? 1 : 0;
    }
    if (k === chiave) return;
    chiave = k;
    let n = 0;
    for (const t of tratti) if (t.si) { doppio.set(base.subarray(t.da, t.da + t.n), n); n += t.n; }
    vivi = n; indice.needsUpdate = true; g.setDrawRange(0, n);
    mesh.visible = n > 0 || mesh.castShadow;
  };
}
