// Platziert Namen so, dass sie sich nicht überdecken.

// Mittelpunkte auf einer Zeile auseinanderschieben: Enge Gruppen werden zu Blöcken,
// die um die Mitte ihrer Punkte liegen. Reihenfolge und Ränder bleiben erhalten.
export function verteile(mitten, breiten, gesamt) {
  const bloecke = [];
  const lege = (b) => {
    b.breite = b.teile.reduce((s, i) => s + breiten[i], 0);
    let versatz = 0, summe = 0;
    for (const i of b.teile) { summe += mitten[i] - versatz - breiten[i] / 2; versatz += breiten[i]; }
    b.links = Math.max(0, Math.min(gesamt - b.breite, summe / b.teile.length));
  };
  for (const i of mitten.map((_, i) => i).sort((a, b) => mitten[a] - mitten[b])) {
    let block = { teile: [i] };
    lege(block);
    while (bloecke.length && bloecke.at(-1).links + bloecke.at(-1).breite > block.links) {
      block = { teile: [...bloecke.pop().teile, ...block.teile] };
      lege(block);
    }
    bloecke.push(block);
  }
  const x = [];
  for (const b of bloecke) {
    let links = b.links;
    for (const i of b.teile) { x[i] = links + breiten[i] / 2; links += breiten[i]; }
  }
  return x;
}

// Welcher Körper bei (x, y) gemeint ist: zuerst die Scheibe selbst, dann der Name, dann die nächste Scheibe bis 24 Bildpunkte.
// ziele: [{ id, x, y, r, name: { x, y, b, h } }], y des Namens in der Mitte der Zeile
export function gemeint(ziele, x, y) {
  const nach = ziele.map((z) => ({ z, d: Math.hypot(z.x - x, z.y - y) })).sort((a, b) => a.d - b.d);
  if (!nach.length) return null;
  if (nach[0].d <= nach[0].z.r + 2) return nach[0].z.id;
  const name = ziele.find(({ name: n }) => x >= n.x - 4 && x <= n.x + n.b + 4 && Math.abs(y - n.y) <= n.h / 2 + 4);
  return name?.id ?? (nach[0].d <= 24 ? nach[0].z.id : null);
}

// Namen neben Punkte setzen: je Punkt die Lage mit der geringsten Überdeckung.
// rand: halbe Bildbreite um den Nullpunkt, darüber hinaus darf kein Name reichen.
export function platziere(punkte, hoehe, rand = Infinity) {
  const belegt = punkte.map((p) => ({ x: p.x - p.r, y: p.y - p.r, b: 2 * p.r, h: 2 * p.r }));
  return punkte.map((p) => {
    let beste;
    for (const fern of [4, 16, 30]) for (const [sx, sy] of [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 1], [-1, -1], [-1, 1]]) {
      const d = p.r + fern;
      const k = { x: p.x + sx * d - (sx < 0 ? p.breite : sx ? 0 : p.breite / 2),
        y: p.y + sy * (d + (sx ? 0 : hoehe / 2)) - hoehe / 2, b: p.breite, h: hoehe };
      const kosten = belegt.reduce((s, o) => s +
        Math.max(0, Math.min(k.x + k.b, o.x + o.b) - Math.max(k.x, o.x)) *
        Math.max(0, Math.min(k.y + k.h, o.y + o.h) - Math.max(k.y, o.y)), 0) + fern / 10 + (k.x < -rand || k.x + k.b > rand ? 1e6 : 0);
      if (!beste || kosten < beste.kosten) beste = { ...k, kosten };
    }
    belegt.push(beste);
    return { x: beste.x, y: beste.y + hoehe / 2 };
  });
}
