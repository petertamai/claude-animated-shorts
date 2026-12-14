/* Parts for building characters and props: round boxes, worn paint, tubes. Nothing downloaded, everything is code */
import { T, V, clamp } from "./engine.js";
const NOISE = `float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`;
let seed = 0;
/* Painted metal that has been used: chips on the edges, dirt, small bumps. Flat plastic colour is what makes 3D look cheap */
export const paint = (color, { chip = 0.4, dirt = 0.3, ...o } = {}) => {
  const m = new T.MeshPhysicalMaterial({ color, roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.3, ...o }), s0 = (seed += 3.7).toFixed(1);
  m.customProgramCacheKey = () => "paint" + chip + dirt + s0;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float edge;varying vec3 o;varying float eg;").replace("#include <begin_vertex>", "#include <begin_vertex>\no=position;eg=edge;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 o;varying float eg;${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\nvec3 q=o+${s0};float n1=fb(q*3.1),n2=fb(q*13.);float ch=smoothstep(.665,.69,n1*.45+n2*.42+eg*${(0.26 * chip).toFixed(3)}+${(0.07 * chip).toFixed(3)});
        diffuseColor.rgb*=mix(1.,.42+.85*n1,${dirt.toFixed(2)});diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.095,.09)*(.7+n2),ch);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(n2-.5)*.35+ch*.12,.08,1.);")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{float hh=(n2-.5)*.004-ch*.010;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2));}"); };
  return m; };
export const edged = (g, e = 0.25) => { g.setAttribute("edge", new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(e), 1)); return g; };   // paint() needs "edge" on every shape
/* Box with round edges. bend(v) changes its shape: that is how an egg, a head or a shoe is made from a box */
export const rbox = (w, h, d, r, { n = 20, bend } = {}) => {
  const g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, N = p.count, E = new Float32Array(N), half = [w / 2, h / 2, d / 2], v = V(), c = V();
  const f = (a, k) => { const s = Math.sign(a), u = Math.abs(a) * 2; return s * (u < 0.4 ? (u / 0.4) * (k - r) : k - r + r * Math.tan(((u - 0.4) / 0.6) * Math.PI / 4)); };
  for (let i = 0; i < N; i++) { v.set(f(p.getX(i), half[0]), f(p.getY(i), half[1]), f(p.getZ(i), half[2])); c.set(...half.map((k, j) => clamp(v.getComponent(j), r - k, k - r))); v.sub(c).normalize(); E[i] = clamp((1 - Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z))) / 0.3); v.multiplyScalar(r).add(c); if (bend) bend(v); p.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute("edge", new T.BufferAttribute(E, 1)); g.computeVertexNormals();
  const nn = g.attributes.normal, M = new Map(), key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((x) => Math.round(x * 1e4)).join();      // join the normals of the six sides: no seams
  for (let i = 0; i < N; i++) { const k = key(i), a = M.get(k) || V(); a.x += nn.getX(i); a.y += nn.getY(i); a.z += nn.getZ(i); M.set(k, a); }
  for (let i = 0; i < N; i++) { v.copy(M.get(key(i))).normalize(); nn.setXYZ(i, v.x, v.y, v.z); } return g; };
export const mesh = (parent, geometry, material, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geometry, material); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
export const group = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
export const tube = (parent, points, r, m) => mesh(parent, edged(new T.TubeGeometry(new T.CatmullRomCurve3(points.map((q) => V(...q))), 40, r, 10)), m);
export const black = paint("#17181b", { chip: 0.35, dirt: 0.4, roughness: 0.5, metalness: 0.35 }), steel = paint("#a9a9a6", { dirt: 0.6, metalness: 0.85 });
export const glass = new T.MeshPhysicalMaterial({ color: 0x06080c, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04 });
