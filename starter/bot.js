/* A small robot with a screen for a face. Change P, call pose(): the scene animates numbers, never meshes */
import { T, V } from "./engine.js";
import { paint, rbox, edged, mesh, group, tube, black, steel, glass } from "./kit.js";
export function makeBot(parent, { color = "#f3b02c" } = {}) {
  const root = group(parent), yellow = paint(color, { chip: 0.3, dirt: 0.2 }), cream = paint("#f4ead6", { chip: 0.2, dirt: 0.2 });
  [-1, 1].forEach((s) => { mesh(root, rbox(0.62, 0.32, 0.82, 0.15), black, s * 0.42, 0.16, 0.08); mesh(root, edged(new T.CylinderGeometry(0.11, 0.11, 0.4, 20)), steel, s * 0.38, 0.45, 0); });
  const body = group(root, 0, 1.75, 0), egg = mesh(body, rbox(2.1, 2.4, 1.8, 0.85, { n: 48, bend: (v) => { const y = v.y / 1.2; v.x *= 1 - 0.12 * y; v.z *= 1 - 0.1 * y; } }), yellow);
  const ray = new T.Raycaster(); root.updateMatrixWorld(true);                            // the face plate follows the round body: ask the body where its surface is
  const skin = (x, y) => { ray.set(egg.localToWorld(V(x, y, 4)), V(0, 0, -1)); const h = ray.intersectObject(egg)[0]; return h ? egg.worldToLocal(h.point.clone()).z : 0.6; };
  const plate = (w, h, up, m) => mesh(body, rbox(w, h, 0.1, 0.045, { n: 34, bend: (v) => { const ax = w / 2 - 0.3, ay = h / 2 - 0.3, dx = Math.abs(v.x) - ax, dy = Math.abs(v.y) - ay; if (dx > 0 && dy > 0) { const k = Math.max(dx, dy) / Math.hypot(dx, dy); v.x = Math.sign(v.x) * (ax + dx * k); v.y = Math.sign(v.y) * (ay + dy * k); } v.z += skin(v.x, v.y + 0.3) + up; } }), m, 0, 0.3, 0);
  plate(1.62, 1.12, 0, cream); plate(1.42, 0.92, 0.035, glass);
  const cv = Object.assign(document.createElement("canvas"), { width: 568, height: 368 }), map = new T.CanvasTexture(cv), c = cv.getContext("2d"); map.colorSpace = T.SRGBColorSpace;
  const fg = new T.PlaneGeometry(1.36, 0.88, 24, 16), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) fp.setZ(i, skin(fp.getX(i), fp.getY(i) + 0.3) + 0.095);
  const face = mesh(body, fg, new T.MeshBasicMaterial({ map, transparent: true, blending: T.AdditiveBlending, depthWrite: false, color: new T.Color(1.5, 1.5, 1.5) }), 0, 0.3, 0); face.castShadow = face.receiveShadow = false;
  const P = { eyes: "dot", lookX: 0, lookY: 0, lid: 0, up: 0, rx: 0, ry: 0, rz: 0, left: [-1.35, 1.0, 0.3], right: [1.35, 1.0, 0.3] };   // eyes: dot | happy | scared
  const draw = () => { c.clearRect(0, 0, 568, 368); c.fillStyle = c.strokeStyle = "#7df6ea"; c.lineWidth = 26; c.lineCap = "round"; const big = P.eyes === "scared";
    [170, 398].forEach((x) => { c.beginPath(); if (P.eyes === "happy") { c.arc(x, 165, 48, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); return; }
      const r = big ? 62 : 48, X = x + P.lookX * 34, Y = 148 + P.lookY * 24; c.ellipse(X, Y, r * 0.82, Math.max(6, r * (1 - P.lid)), 0, 0, 7); c.fill(); if (P.lid > 0.6) return;
      c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(X + 14 * Math.sign(P.lookX || 1), Y - 18, big ? 34 : 14, 0, 7); c.fill(); c.restore(); });
    c.lineWidth = 18; c.beginPath(); if (big) { c.moveTo(214, 290); for (let i = 1; i < 8; i++) c.lineTo(214 + i * 20, 290 + (i % 2 ? -18 : 12)); } else c.arc(284, 244, 54, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); map.needsUpdate = true; };
  tube(body, [[0, 1.15, 0], [0.02, 1.48, 0], [0.1, 1.68, 0.02]], 0.03, steel); mesh(body, new T.SphereGeometry(0.13, 30, 20), new T.MeshPhysicalMaterial({ color: 0x0fa69c, emissive: 0x18e0cf, emissiveIntensity: 0.6, roughness: 0.2 }), 0.12, 1.76, 0.02);
  const hands = [0, 1].map(() => mesh(root, edged(new T.SphereGeometry(0.23, 32, 24)), black)), arms = [];
  const pose = () => { body.position.y = 1.75 + P.up; body.rotation.set(P.rx, P.ry, P.rz); draw(); arms.splice(0).forEach((m) => { root.remove(m); m.geometry.dispose(); }); root.updateMatrixWorld(true);
    [P.left, P.right].forEach((h, i) => { const s = i ? 1 : -1, a = root.worldToLocal(body.localToWorld(V(s * 0.98, -0.18, 0))), b = V(...h), m = a.clone().lerp(b, 0.5).add(V(s * 0.16, -0.2, 0)); hands[i].position.copy(b); arms.push(tube(root, [a.toArray(), m.toArray(), b.toArray()], 0.075, black)); }); };
  return { root, body, P, pose, eyes: () => body.localToWorld(V(0, 0.4, 0.95)) };          // eyes(): where the camera must be sharp
}
