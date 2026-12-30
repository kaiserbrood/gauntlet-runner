// The gear at the side of the screen: polished brass with an ivory grip. Turning it opens and closes the machine.
const COG = (() => {
  const { T, metal, lin } = FX, { gear, windows, merge, at, turn, band, add } = HEART, TAU = Math.PI * 2, TEETH = 26, SMALL = 9, TURN = TAU * .75;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 1, 40), tilt = new T.Group(); cam.position.z = 12; scene.add(tilt);
  const light = (c, k, x, y, z) => { const l = new T.PointLight(lin(c), k, 40, 2); l.position.set(x, y, z); scene.add(l); }; light('#fff0d6', 2.3, -5, 6, 9); light('#86c6ff', 1.5, 6, -4, 6); light('#ffe2b8', .9, 2, 3, 12);
  const BRASS = metal({ color: '#d9ae66', rough: .27, grime: .45, patina: '#49300f', mirror: 0, env: 1.25, cap: 1.5 }), BRONZE = metal({ color: '#9a6f45', rough: .34, grime: .5, patina: '#2b190b', mirror: 0, env: 1.15, cap: 1.3 }), STEEL = metal({ color: '#8b95a3', rough: .28, grime: .6, patina: '#1a1d22', mirror: 0, env: 1.1, cap: 1.3 }), IVORY = metal({ color: '#d8c49a', rough: .34, metalness: 0, grime: .2, patina: '#7d5f38', mirror: 0, env: .35, cap: .82 });
  const bolt = (x, y, z, r, h) => { const g = new T.CylinderGeometry(r, r, h, 6); g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };
  const big = new T.Group(), small = new T.Group(), D = .24, r1 = .945, r2 = r1 * SMALL / TEETH; tilt.add(big, small);
  add(big, gear({ r: r1 - .055, teeth: TEETH, h: .11, hole: .15, depth: D, bevel: .02, seg: 48, holes: windows(5, .33, .67, .075) }), BRASS);
  add(big, merge([[turn(band(.715, .845, D + .07, .025), 96), null], [turn([[.0, -.20], [.27, -.20], [.285, -.18], [.285, .16], [.265, .185], [.21, .195], [.0, .195]], 64), null], ...Array.from({ length: 5 }, (_, i) => { const a = (i + .0) / 5 * TAU; return [bolt(Math.cos(a) * .24 * .86, Math.sin(a) * .24 * .86, .205, .034, .05), null]; })]), BRONZE);
  add(big, merge([[bolt(0, 0, .235, .105, .10), null], [turn([[.0, .285], [.055, .285], [.06, .28], [.06, .24]], 24), null]]), STEEL);
  { const k = TAU * .5, x = Math.cos(k) * .78, y = Math.sin(k) * .78; add(big, merge([[turn([[.0, .15], [.075, .15], [.082, .165], [.082, .185], [.05, .20], [.032, .23], [.032, .30], [.0, .30]], 32), at(x, y, 0)]]), BRASS); const g = new T.SphereGeometry(.098, 32, 20); g.scale(1, 1, .92); g.translate(x, y, .385); add(big, g, IVORY); }
  add(small, gear({ r: r2 - .055, teeth: SMALL, h: .11, hole: .06, depth: D * .92, bevel: .018, seg: 24 }), BRONZE); add(small, merge([[turn([[.0, -.18], [.15, -.18], [.16, -.165], [.16, .15], [.145, .165], [.0, .165]], 40), null], [bolt(0, 0, .19, .062, .07), null]]), BRASS);
  const at2 = 2.12; small.position.set(Math.cos(at2) * (r1 + r2), Math.sin(at2) * (r1 + r2), 0);
  const st = { x: 0, y: 0, r: 100, show: 0, open: 0, hover: 0 };
  const layout = (w, h, x, y, r) => { cam.aspect = w / h; cam.updateProjectionMatrix(); const u = 2 * cam.position.z * Math.tan(cam.fov * Math.PI / 360) / h; st.x = x; st.y = y; st.r = r; st.px = (x - w / 2) * u; st.py = (h / 2 - y) * u; st.sc = r * u; };
  const place = () => { const e = 1 - (1 - st.show) ** 3, away = (1 - e) * 2.7; tilt.position.set(st.px + away * st.sc, st.py, 0); tilt.scale.setScalar(st.sc * (1 + st.hover * .03)); tilt.rotation.set(-.12, -.46, 0);
    const a = -st.open * TURN - away; big.rotation.z = a; small.rotation.z = at2 + Math.PI + Math.PI / SMALL + (at2 - a) * TEETH / SMALL; };
  const over = renderer => { if (st.show <= .002) return; place(); renderer.render(scene, cam); };
  return { scene, cam, st, layout, over, TEETH, TURN };
})();
