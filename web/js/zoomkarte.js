// Vergrößerbare Karte zum Wählen eines Ortes: Natural Earth für Küsten, Grenzen, Seen und Flüsse, Orte aus dem Verzeichnis.
import { ladeGepackt } from "./ortsverzeichnis.js";

const GROESSTER = 3000; // Pixel je Grad, die Karte ist dann rund 20 km breit
const klemme = (x, a, b) => Math.max(a, Math.min(b, x));

// Linien: Differenzen in 1/500 Grad → Koordinaten samt umgebendem Rechteck
export function deuteLinien(linien) {
  return linien.map((d) => {
    const p = new Float32Array(d.length), k = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0, x = 0, y = 0; i < d.length; i += 2) {
      p[i] = (x += d[i]) / 500; p[i + 1] = (y += d[i + 1]) / 500;
      k[0] = Math.min(k[0], p[i]); k[1] = Math.min(k[1], p[i + 1]); k[2] = Math.max(k[2], p[i]); k[3] = Math.max(k[3], p[i + 1]);
    }
    return { p, k };
  });
}
const deuteGrob = (land) => deuteLinien(land.map((r) => r.map((x, i) => (x - (i > 1 ? r[i - 2] : 0)) * 50)));

// So viele Nachkommastellen, wie ein Pixel hergibt: weltweit eine, ganz nah drei
export const stellen = (k) => klemme(Math.ceil(Math.log10(k)), 1, 3);

// waehle(ort) bei Klick oder Tippen, hole() liefert den gewählten Ort
export function erstelleZoomkarte(canvas, { land, verzeichnis, hole, waehle, melde }) {
  const stift = canvas.getContext("2d"), dunkel = matchMedia("(prefers-color-scheme: dark)");
  let mitte = { x: 0, y: 0 }, k = 0, b = 0, h = 0, geplant = false, fein = null, laedt = false, punkte = [], verschoben = false;
  const grob = { land: deuteGrob(land) };
  const kleinster = () => Math.max(b / 360, h / 180);
  // Plattkarte, die beim Vergrößern auf die Breite der Mitte entzerrt wird
  const stauchung = (y = mitte.y, kk = k) => 1 + (Math.cos((Math.min(80, Math.abs(y)) * Math.PI) / 180) - 1) * klemme(Math.log2(kk / kleinster()) / 3, 0, 1);
  const zuGrad = (px, py) => ({ x: mitte.x + (px - b / 2) / (k * stauchung()), y: mitte.y - (py - h / 2) / k });
  const rund360 = (x) => ((((x + 180) % 360) + 360) % 360) - 180;

  function setze(x, y, kk) {
    k = klemme(kk, kleinster(), GROESSTER);
    const rand = h / 2 / k;
    mitte = { x: rund360(x), y: klemme(y, -90 + rand, 90 - rand) };
    if (k > kleinster() * 1.5) ladeFein();
    zeichne();
  }
  function zoome(faktor, px = b / 2, py = h / 2) {
    const vorher = zuGrad(px, py), kk = klemme(k * faktor, kleinster(), GROESSTER);
    let { y } = mitte;
    y = vorher.y + (py - h / 2) / kk;
    setze(vorher.x - (px - b / 2) / (kk * stauchung(y, kk)), y, kk);
  }
  // Knöpfe und Tasten gehen auf den gewählten Ort zu, bis jemand die Karte selbst verschiebt.
  function stufe(faktor) {
    const o = hole();
    if (verschoben) zoome(faktor); else setze(o.laenge, o.breite, k * faktor);
  }
  async function ladeFein() {
    if (laedt) return;
    laedt = true;
    melde("Genauere Karte wird geladen (bis zu 2,6 MB)");
    const [karte, orte] = await Promise.allSettled([ladeGepackt("feinkarte"), verzeichnis.laden()]);
    if (karte.status === "fulfilled") fein = Object.fromEntries(Object.entries(karte.value).map(([n, l]) => [n, deuteLinien(l)]));
    const fehlt = karte.status === "rejected" || orte.status === "rejected";
    laedt = !fehlt; // beim nächsten Vergrößern noch einmal versuchen
    melde(fehlt ? "Die genauere Karte ließ sich nicht laden." : "");
    zeichne();
  }

  // Punkte, die alle auf derselben Seite außerhalb liegen oder auf dasselbe Pixel fallen, werden übersprungen.
  function pfad(linien, geschlossen) {
    const sx = k * stauchung(), rx = b / 2 / sx, ry = h / 2 / k;
    stift.beginPath();
    for (const dreh of [-360, 0, 360]) {
      const mx = mitte.x - dreh;
      for (const { p, k: [x0, y0, x1, y1] } of linien) {
        if (x1 < mx - rx || x0 > mx + rx || y1 < mitte.y - ry || y0 > mitte.y + ry) continue;
        if (Math.max((x1 - x0) * sx, (y1 - y0) * k) < 0.7) continue;
        let seite = 0, wartet = false, ax = 0, ay = 0, lx = 0, ly = 0;
        for (let i = 0; i < p.length; i += 2) {
          const x = (p[i] - mx) * sx + b / 2, y = (mitte.y - p[i + 1]) * k + h / 2;
          const s = (x < -9 ? 1 : 0) | (x > b + 9 ? 2 : 0) | (y < -9 ? 4 : 0) | (y > h + 9 ? 8 : 0);
          if (i === 0) { stift.moveTo(x, y); seite = s; ax = lx = x; ay = ly = y; continue; }
          if (seite & s) { seite &= s; wartet = true; ax = x; ay = y; continue; }
          if (wartet) { stift.lineTo(ax, ay); lx = ax; ly = ay; wartet = false; }
          seite = s;
          if (Math.abs(x - lx) + Math.abs(y - ly) < 0.8 && i < p.length - 2) continue;
          stift.lineTo(x, y); lx = ax = x; ly = ay = y;
        }
        if (wartet) stift.lineTo(ax, ay);
        if (geschlossen) stift.closePath();
      }
    }
  }

  function male() {
    geplant = false;
    if (!b) return;
    const stil = getComputedStyle(canvas), farbe = (n) => stil.getPropertyValue(`--${n}`).trim(), dichte = canvas.width / b;
    stift.setTransform(dichte, 0, 0, dichte, 0, 0);
    const karte = fein ?? grob, sx = k * stauchung(), strich = (linien, f, breite, muster = []) => {
      pfad(linien);
      stift.strokeStyle = f; stift.lineWidth = breite; stift.setLineDash(muster); stift.stroke();
    };
    stift.lineJoin = "round";
    stift.fillStyle = farbe("meer"); stift.fillRect(0, 0, b, h);
    pfad(karte.land, true);
    stift.fillStyle = farbe("land"); stift.fill("evenodd");
    if (fein) {
      stift.strokeStyle = farbe("kueste"); stift.lineWidth = 0.8; stift.setLineDash([]); stift.stroke();
      const nah = k / kleinster();
      if (nah > 6) strich(fein.fluesse, farbe("wasser"), 1);
      pfad(fein.seen, true);
      stift.fillStyle = farbe("meer"); stift.fill("evenodd");
      strich(fein.grenzen, farbe("tinte"), 0.9, [5, 3]);
      if (nah > 8) strich(fein.laender, farbe("leise"), 0.7, [2, 3]);
    }

    // Die Marke des gewählten Ortes hält ihren Platz frei; sein eigener Name rückt daneben.
    const { breite, laenge } = hole();
    let ex = laenge - mitte.x;
    ex -= Math.round(ex / 360) * 360;
    const mx = ex * sx + b / 2, my = (mitte.y - breite) * k + h / 2;

    // Orte: die größten zuerst, Namen nur, wo Platz ist
    const o = zuGrad(0, 0), u = zuGrad(b, h), belegt = [], marke = [mx - 14, my - 14, mx + 14, my + 14], flaeche = b * h;
    punkte = k < kleinster() * 1.5 && !fein ? [] : verzeichnis.imAusschnitt(u.y, o.y, o.x, u.x, Math.round(flaeche / 1200)).map((ort) => {
      let dx = ort.laenge - mitte.x;
      dx -= Math.round(dx / 360) * 360;
      return { ...ort, px: dx * sx + b / 2, py: (mitte.y - ort.breite) * k + h / 2 };
    });
    stift.font = `12px ${stil.fontFamily}`; stift.textBaseline = "middle"; stift.lineWidth = 3; stift.setLineDash([]);
    let namen = 0;
    const gezeichnet = [];
    for (const p of punkte) {
      const w = stift.measureText(p.name).width, hier = Math.hypot(p.px - mx, p.py - my) < 3, weg = hier ? 18 : 7, links = p.px + weg + w > b - 4, x = links ? p.px - weg - w : p.px + weg, r = [x - 3, p.py - 8, x + w + 3, p.py + 8], frei = (q) => [...belegt, ...(hier ? [] : [marke])].every((g) => q[2] < g[0] || q[0] > g[2] || q[3] < g[1] || q[1] > g[3]);
      const punkt = [p.px - 4, p.py - 4, p.px + 4, p.py + 4];
      if (namen < flaeche / 6000 && frei(r) && frei(punkt)) { belegt.push(r, punkt); gezeichnet.push(p); p.x = x; namen++; } else if (k > 60 && frei(punkt)) { belegt.push(punkt); gezeichnet.push(p); }
    }
    punkte = gezeichnet;
    for (const p of gezeichnet) { stift.beginPath(); stift.arc(p.px, p.py, p.x === undefined ? 1.8 : 2.6, 0, 7); stift.fillStyle = farbe("tinte"); stift.fill(); }
    stift.strokeStyle = farbe("land"); stift.lineWidth = 3;
    for (const p of gezeichnet) if (p.x !== undefined) { stift.strokeText(p.name, p.x, p.py); stift.fillStyle = farbe("tinte"); stift.fillText(p.name, p.x, p.py); }

    // gewählter Ort
    stift.beginPath(); stift.arc(mx, my, 6, 0, 7);
    stift.moveTo(mx - 14, my); stift.lineTo(mx - 6, my); stift.moveTo(mx + 6, my); stift.lineTo(mx + 14, my);
    stift.moveTo(mx, my - 14); stift.lineTo(mx, my - 6); stift.moveTo(mx, my + 6); stift.lineTo(mx, my + 14);
    stift.strokeStyle = farbe("papier"); stift.lineWidth = 4.5; stift.stroke();
    stift.strokeStyle = farbe("marke"); stift.lineWidth = 2.4; stift.stroke();
  }
  const zeichne = () => { if (!geplant) { geplant = true; requestAnimationFrame(male); } };

  // Zeiger: ziehen, mit zwei Fingern vergrößern, tippen
  const zeiger = new Map();
  let bewegt = false;
  const stelle = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const spanne = () => { const [p, q] = [...zeiger.values()]; return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, d: Math.hypot(p.x - q.x, p.y - q.y) }; };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    canvas.setPointerCapture(e.pointerId);
    zeiger.set(e.pointerId, { ...stelle(e), start: stelle(e) });
    bewegt = zeiger.size > 1;
  });
  canvas.addEventListener("pointermove", (e) => {
    const alt = zeiger.get(e.pointerId), neu = stelle(e);
    if (!alt) return;
    if (zeiger.size === 2) {
      verschoben = true;
      const vor = spanne();
      zeiger.set(e.pointerId, { ...alt, ...neu });
      const nach = spanne();
      if (vor.d > 0) zoome(nach.d / vor.d, nach.x, nach.y);
      setze(mitte.x - (nach.x - vor.x) / (k * stauchung()), mitte.y + (nach.y - vor.y) / k, k);
      return;
    }
    if (!bewegt && Math.hypot(neu.x - alt.start.x, neu.y - alt.start.y) < 5) return;
    bewegt = verschoben = true;
    setze(mitte.x - (neu.x - alt.x) / (k * stauchung()), mitte.y + (neu.y - alt.y) / k, k);
    zeiger.set(e.pointerId, { ...alt, ...neu });
  });
  canvas.addEventListener("pointerup", (e) => {
    const war = zeiger.delete(e.pointerId);
    if (!war || bewegt || zeiger.size) return;
    const { x, y } = stelle(e), nah = punkte.map((p) => ({ p, d: Math.hypot(p.px - x, p.py - y) })).filter(({ d }) => d < 10).sort((a, c) => a.d - c.d)[0];
    verschoben = false;
    if (nah) return waehle({ breite: nah.p.breite, laenge: nah.p.laenge });
    const g = zuGrad(x, y), n = stellen(k);
    waehle({ breite: klemme(+g.y.toFixed(n), -90, 90), laenge: +rund360(g.x).toFixed(n) });
  });
  canvas.addEventListener("pointercancel", (e) => zeiger.delete(e.pointerId));
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    verschoben = true;
    const { x, y } = stelle(e);
    zoome(Math.exp(-klemme(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * (e.ctrlKey ? 0.01 : 0.0025)), x, y);
  }, { passive: false });
  canvas.addEventListener("keydown", (e) => {
    const s = 60 / k, tun = { ArrowLeft: () => setze(mitte.x - s, mitte.y, k), ArrowRight: () => setze(mitte.x + s, mitte.y, k), ArrowUp: () => setze(mitte.x, mitte.y + s, k), ArrowDown: () => setze(mitte.x, mitte.y - s, k), "+": () => stufe(1.6), "-": () => stufe(1 / 1.6) }[e.key];
    if (tun && !e.metaKey && !e.ctrlKey) { e.preventDefault(); verschoben ||= e.key.startsWith("Arrow"); tun(); }
  });
  dunkel.addEventListener("change", zeichne);
  new ResizeObserver(() => {
    const vorher = b ? k / kleinster() : 1, r = canvas.getBoundingClientRect(), dichte = Math.min(3, devicePixelRatio || 1);
    if (!r.width) return;
    [b, h] = [r.width, r.height];
    canvas.width = Math.round(b * dichte); canvas.height = Math.round(h * dichte);
    setze(mitte.x, mitte.y, kleinster() * vorher);
  }).observe(canvas);

  return { zeichne, stufe, zeigeWelt: () => { verschoben = false; setze(0, 0, 0); }, zeigeOrt: () => { const o = hole(); verschoben = false; setze(o.laenge, o.breite, Math.max(k, 350)); } };
}
