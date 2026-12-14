/* THE BUTTON, 5 seconds, 9:16. One joke: do not press, presses, lights out.
   Set-up (0-1.4) - it gets worse (1.4-2.9) - the surprise (2.9) - last beat (3.4-5) */
import gsap from "gsap";
import { T, V, scene, CAM, LIGHT, TICK, clamp, smooth, film_it } from "./engine.js";
import { paint, rbox, edged, mesh, group, black } from "./kit.js";
import { makeBot } from "./bot.js";
const DUR = 5, HIT = 2.9;

/* the set: one curved wall, no corners, so nothing pulls the eye away from the joke */
const wall = new T.PlaneGeometry(60, 40, 1, 80), wp = wall.attributes.position;
for (let i = 0; i < wp.count; i++) { const s = wp.getY(i) + 20, a = clamp((s - 18) / 9.42, 0, 1) * Math.PI / 2, over = Math.max(0, s - 27.42); wp.setXYZ(i, wp.getX(i), 6 - 6 * Math.cos(a) + over, 12 - Math.min(s, 18) - 6 * Math.sin(a)); }
wall.computeVertexNormals(); mesh(scene, wall, new T.MeshStandardMaterial({ color: "#6d5bd0", roughness: 0.95, side: T.DoubleSide }));

/* the button */
const stand = group(scene, 1.25, 0, 0.5), red = paint("#e02d22", { chip: 0.15, dirt: 0.15 }); mesh(stand, rbox(1.3, 1.5, 1.3, 0.12), paint("#f4ead6", { dirt: 0.25 }), 0, 0.75, 0);
mesh(stand, edged(new T.CylinderGeometry(0.5, 0.54, 0.12, 48)), black, 0, 1.55, 0); const cap = mesh(stand, edged(new T.LatheGeometry([[0, -0.15], [0.4, -0.15], [0.42, 0.02], [0.4, 0.08], [0.34, 0.13], [0.2, 0.155], [0, 0.16]].map(([x, y]) => new T.Vector2(x, y)), 64), 0.1), red, 0, 1.72, 0);
const label = new T.CanvasTexture(Object.assign(document.createElement("canvas"), { width: 512, height: 384 })); label.colorSpace = T.SRGBColorSpace;
{ const c = label.image.getContext("2d"); c.fillStyle = "#17110e"; c.textAlign = "center"; c.font = '900 118px "Arial Rounded MT Bold", Arial, sans-serif'; c.fillText("DO NOT", 256, 160); c.fillText("PRESS", 256, 300); }
const sign = mesh(stand, new T.PlaneGeometry(1.14, 0.855), new T.MeshStandardMaterial({ map: label, transparent: true, roughness: 0.8 }), 0, 0.78, 0.656); sign.castShadow = false;

/* the acting: numbers on a timeline. Small move the other way first, then the move, then a hold */
const bot = makeBot(scene), P = bot.P, X = { x: -1.05, hop: 0, zoom: 0 }; bot.root.rotation.y = 0.28; P.right = [1.35, 1.0, 0.5]; P.left = [-1.22, 0.95, 0.45];
const tl = gsap.timeline({ paused: true }), to = (o, t, d, v, ease = "power2.inOut") => tl.to(o, { ...v, duration: d, ease }, t), hand = (t, d, v, ease = "power2.inOut") => tl.to(P.right, { endArray: v, duration: d, ease }, t);
to(P, 0.0, 0.3, { lookX: 1, lookY: 0.5, rz: -0.06 }, "back.out(2)"); to(P, 0.55, 0.06, { lid: 0.95 }); to(P, 0.63, 0.1, { lid: 0 });
to(P, 0.95, 0.16, { lookX: -1, lookY: 0, rz: 0.05, ry: -0.35 }, "back.out(1.6)"); to(P, 1.4, 0.2, { lookX: 1, ry: 0.3 }, "back.out(1.6)");                         // anybody there?
hand(1.75, 0.35, [1.75, 2.75, 0.55], "back.out(1.4)"); to(P, 1.75, 0.35, { lookY: 0.3, rz: -0.1 }); to(X, 1.75, 1.1, { zoom: 1 });                                  // the hand goes up and waits
to(P, 2.35, 0.14, { lookX: 0, lookY: 0, ry: -0.12 }, "back.out(2)"); to(P, 2.68, 0.1, { lookX: 1, lookY: 0.5, ry: 0.2 });                                          // one look at us
hand(2.72, 0.1, [1.8, 3.0, 0.55], "power2.out"); hand(2.82, 0.08, [2.1, 1.98, 0.64], "power3.in"); to(X, 2.7, 0.1, { hop: 0.12 }); to(X, 2.81, 0.08, { hop: 0 }, "power2.in");
to(LIGHT, HIT + 0.1, 0.04, { k: 0.05 }, "none"); hand(3.1, 0.2, [1.15, 1.4, 0.95]); to(P, 3.0, 0.1, { lookX: 0, lookY: 0, rz: 0, ry: -0.25 }); to(P, 3.5, 0.06, { lid: 0.95 }); to(P, 3.58, 0.08, { lid: 0 });   // dark: only two eyes
to(P, 3.85, 0.12, { lookX: -1 }); to(P, 4.2, 0.12, { lookX: 1 }); to(P, 4.5, 0.12, { lookX: 0 });
TICK.push((t) => {
  tl.time(t); P.eyes = t < HIT ? (t < 0.5 ? "happy" : "dot") : "scared"; P.up = 0.05 * Math.sin(t * 6); bot.root.rotation.z = 0.02 * Math.sin(t * 3.1); bot.root.position.set(X.x, X.hop, 0.4); bot.pose();   // nobody stands dead still
  const down = smooth(HIT - 0.03, HIT, t); cap.position.y = 1.72 - 0.13 * down; const q = t - HIT, j = q > 0 ? 18 * smooth(0, 0.07, q) * Math.exp(-9 * q) : 0; CAM.shakeX = j * Math.sin(q * 71); CAM.shakeY = j * Math.sin(q * 93);
  CAM.at.set(-0.17, 2.1, 17.6 - 0.16 * t - 1.1 * X.zoom); CAM.look.set(-0.17, 2.35, 0); CAM.focus.copy(bot.eyes()); });

film_it(DUR, [{ from: 3.55, to: 5.1, text: "Not me.", x: 360, y: 490, tail: 360, color: "#ffd257" }]);
