/* The film camera. Every frame is drawn PASSES times with the sun, the sky, the lens and the clock moved a tiny bit, then averaged.
   That one trick gives soft shadows, depth of field and motion blur at the same time, and it is why this does not look like WebGL. */
import * as T from "three";
export { T };
export const W = 1080, H = 1920, FPS = 30;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // never Math.random: frame 90 must look the same every time

const renderer = new T.WebGLRenderer({ canvas: document.querySelector("#gl"), preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.autoClear = false;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
export const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, W / H, 0.5, 200);

/* ---------- light: what the paint and the glass reflect, one warm sun, one wide sky ---------- */
const room = new T.Scene();
room.add(new T.Mesh(new T.SphereGeometry(60, 32, 24), new T.ShaderMaterial({ side: T.BackSide,
  vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: "varying vec3 p;void main(){vec3 k=mix(vec3(.62,.55,.62),vec3(.30,.34,.52),smoothstep(-.1,.8,p.y));gl_FragColor=vec4(k,1.);}" })));
const softbox = (w, h, at, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(...k), side: T.DoubleSide })); m.position.set(...at); m.lookAt(0, 0, 0); room.add(m); };
softbox(10, 6, [-9, 12, 8], [7, 6.4, 5.6]); softbox(2, 14, [14, 5, 6], [2.4, 2.8, 3.6]);
scene.environment = new T.PMREMGenerator(renderer).fromScene(room, 0.015).texture;
const lamp = (color, power, map) => { const l = new T.DirectionalLight(color, power); l.castShadow = true; l.shadow.mapSize.set(map, map); Object.assign(l.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 60 }); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.015; scene.add(l, l.target); l.target.position.set(0, 1.5, 0); return l; };
const sun = lamp(0xffe9c9, 3.3, 2048), sky = lamp(0xcfdcff, 1.2, 1024);
export const LIGHT = { k: 1 };                                                          // 1 = day, 0 = lights out. Animate it
const SUN = V(-0.6, 0.95, 0.65).normalize(), SU = V(0, 1, 0).cross(SUN).normalize(), SV = SUN.clone().cross(SU);

/* ---------- the pictures are added up here, then get glow, film contrast and a little grain ---------- */
const pass = (frag, uniforms, o = {}) => { const s = new T.Scene(), m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: "varying vec2 u;" + frag, ...o })); m.frustumCulled = false; s.add(m); return { s, u: uniforms }; };
const target = (w, h, depth) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: depth });
const one = target(W, H, true), sum = target(W, H, false), g1 = target(270, 480, false), g2 = target(270, 480, false), flat = new T.Camera();
const add = pass("uniform sampler2D m;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(m,u).rgb,vec3(7.))*k,1.);}", { m: { value: one.texture }, k: { value: 1 } }, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true });
const blur = pass("uniform sampler2D m;uniform vec2 d;uniform float cut;void main(){vec3 k=vec3(0.);float w=0.;for(int i=-14;i<=14;i++){float g=exp(-float(i*i)/70.);vec3 q=texture2D(m,u+d*float(i)).rgb;if(cut>0.)q*=smoothstep(1.15,2.6,max(q.r,max(q.g,q.b)));k+=q*g;w+=g;}gl_FragColor=vec4(k/w,1.);}", { m: { value: null }, d: { value: new T.Vector2() }, cut: { value: 0 } });
const soften = (from, to, x, y, cut = 0) => { blur.u.m.value = from.texture; blur.u.d.value.set(x, y); blur.u.cut.value = cut; renderer.setRenderTarget(to); renderer.render(blur.s, flat); };
const film = pass(`uniform sampler2D m,b;uniform float seed;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec3 k=texture2D(m,u).rgb+texture2D(b,u).rgb*.5;k=k*(1.+k*.10)/(1.+k*.42);k=pow(max(k,0.),vec3(1./2.2));k=mix(k,k*k*(3.-2.*k),.35);
  vec2 q=u-.5;k*=1.-.4*dot(q,q);vec2 g=gl_FragCoord.xy+seed;k+=(vec3(h(g),h(g+17.3),h(g+41.9))-.5)*.022;gl_FragColor=vec4(k,1.);}`, { m: { value: sum.texture }, b: { value: g1.texture }, seed: { value: 0 } });                       // coloured grain, new in every frame: without it a plain wall shows patches in the video file

/* ---------- the camera. focus = the point that is sharp. Put it on the eyes of whoever acts, and move it with them ---------- */
export const CAM = { at: V(0, 2, 12), look: V(0, 1.6, 0), focus: V(0, 1.6, 0), fov: 30, lens: 0.05, shakeX: 0, shakeY: 0 };
export const TICK = [];                                                                // functions of t: put everything where it is at second t. No state from the frame before
const disc = (i, n, turn = 0) => { const r = Math.sqrt((i + 0.5) / n), a = i * 2.39996 + turn; return [r * Math.cos(a), r * Math.sin(a)]; };
const right = V(), up = V(), ahead = V();
export function frame(t, PASSES = 24) {
  add.u.k.value = 1 / PASSES; renderer.setRenderTarget(sum); renderer.setClearColor(0, 1); renderer.clear();
  for (let i = 0; i < PASSES; i++) {
    const [a, b] = disc(i, PASSES), [c, d] = disc((i * 7) % PASSES, PASSES, 1.7), [p, q] = disc((i * 5) % PASSES, PASSES, 0.6);
    const now = Math.max(0, t + ((i + 0.5) / PASSES - 0.5) * 0.55 / FPS); TICK.forEach((f) => f(now));                      // the shutter is open for half a frame
    sun.position.copy(SUN).addScaledVector(SU, a * 0.05).addScaledVector(SV, b * 0.05).multiplyScalar(24).add(sun.target.position);
    sky.position.set(c, Math.sqrt(Math.max(0.04, 1 - (c * c + d * d) * 0.94)), d).multiplyScalar(24).add(sky.target.position);
    sun.intensity = 3.3 * LIGHT.k; sky.intensity = 1.2 * LIGHT.k; scene.environmentIntensity = 0.02 + 0.6 * LIGHT.k;
    cam.fov = CAM.fov; cam.position.copy(CAM.at); cam.lookAt(CAM.look); cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(right, up, ahead);
    const far = CAM.focus.clone().sub(CAM.at).dot(ahead.negate()), px = H / (2 * Math.tan((cam.fov * Math.PI) / 360) * far);   // pixels per unit where it is sharp
    cam.position.addScaledVector(right, a * CAM.lens).addScaledVector(up, b * CAM.lens);
    cam.setViewOffset(W, H, p * 0.6 - a * CAM.lens * px + CAM.shakeX, q * 0.6 + b * CAM.lens * px + CAM.shakeY, W, H);
    renderer.setRenderTarget(one); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(sum); renderer.render(add.s, flat);
  }
  soften(sum, g1, 1 / 270, 0, 1); soften(g1, g2, 0, 1 / 480); soften(g2, g1, 1.5 / 270, 0); soften(g1, g2, 0, 1.5 / 480); soften(g2, g1, 0.5 / 270, 0);
  film.u.seed.value = 61 * rnd(Math.round(t * FPS)); renderer.setRenderTarget(null); renderer.render(film.s, flat);
}

/* ---------- speech bubbles: drawn flat on the finished picture, so they stay sharp ---------- */
const out = Object.assign(document.createElement("canvas"), { width: W, height: H }), c2 = out.getContext("2d");
const bubble = (t, { from, to, text, x, y, tail, color = "#ffffff" }) => {
  if (t < from || t >= to) return; const q = clamp((t - from) / 0.16) - 1, z = Math.max(0.01, (1 + 2.4 * q ** 3 + 1.4 * q ** 2) * clamp((to - t) / 0.08));
  c2.save(); c2.font = '900 76px "Arial Rounded MT Bold", "Nunito", Arial, sans-serif'; const w = c2.measureText(text).width + 92, h = 146, foot = y + h / 2 + 46, root = clamp(tail, x - w / 2 + 92, x + w / 2 - 92);   // the tail grows out of the bubble, also when it points to the side
  c2.translate(tail, foot); c2.scale(z, z); c2.translate(-tail, -foot); c2.shadowColor = "rgba(20,15,40,.35)"; c2.shadowBlur = 26; c2.shadowOffsetY = 8; c2.fillStyle = color;
  c2.beginPath(); c2.roundRect(x - w / 2, y - h / 2, w, h, 56); c2.moveTo(root + 34, y + h / 2 - 4); c2.lineTo(tail, foot); c2.lineTo(root - 34, y + h / 2 - 4); c2.fill();
  c2.shadowColor = "transparent"; c2.fillStyle = "#17110e"; c2.textAlign = "center"; c2.textBaseline = "middle"; c2.fillText(text, x, y + 6); c2.restore(); };
export const film_it = (seconds, say = []) => {                                         // render.py asks for one frame at a time through window.shot
  window.DUR = seconds; window.shot = (t, passes) => { frame(t, passes); c2.drawImage(renderer.domElement, 0, 0); say.forEach((s) => bubble(t, s)); return out.toDataURL("image/jpeg", 0.97).split(",")[1]; };
  document.fonts.ready.then(() => { window.ready = true; }); };
