// The sky: gradient, moon or sun, stars, thin clouds, distant towers of cloud, aurora. One set of colours per mood, blended
import * as T from 'three';
import { U, LIB, shared, col, lerp, sm } from './gfx.js';
import { SOFT } from './look.js';
const D = Math.PI / 180, dir = (az, el) => new T.Vector3(Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), -Math.cos(az * D) * Math.cos(el * D));
//          zenith     middle     horizon    below      light from      light           haze       haze to sun  [haze, falloff, base, limit]  ambient up/down          cloud lit         cloud shade       [cloud top, relief, depth, density]  accent   [stars, aurora, storm, cirrus]  exposure  tint of everything that grows
const MOON = dir(214, 41), GLOW = dir(50, 27), P = { ...(SOFT ? {      // GLOW: a soft light from low in the north-east, so that one always walks towards it
  leap: ['#3f9ff2', '#a2d6fb', '#ffedd2', '#ffdcc6', GLOW, ['#ffe6c4', 6.4], '#c3dafa', '#ffe4c0', [.0012, .013, 0, .92], ['#b8d2ff', .80], ['#ffdcc6', .52], ['#fff0da', 1.7], ['#a5b0ee', .92], [-13, 36, 27, .080], ['#ffd98a', 1], [.10, 0, 0, .40], .98, '#ffffff'],
  storm: ['#6684f2', '#c0b2f6', '#ffcfda', '#f6c0d6', GLOW, ['#ffe0d4', 6.2], '#d0bef0', '#ffc8cc', [.0012, .013, 0, .92], ['#dcd4fa', .80], ['#ffd2d8', .54], ['#fff0f2', 1.7], ['#b898ea', .92], [-10, 38, 27, .085], ['#ffd0dc', 1], [.06, 0, 0, .40], .97, '#ffffff'],
  rail: ['#45a8d8', '#aee0d8', '#fff0b4', '#ffe4a8', GLOW, ['#fff0c0', 6.3], '#c4e2d8', '#ffe8aa', [.0012, .013, 0, .92], ['#dcdcf2', .78], ['#ffe8c0', .54], ['#fff6da', 1.75], ['#98bdea', .98], [-13, 36, 27, .080], ['#ffe08a', 1], [.05, 0, 0, .40], .97, '#ffffff'],
  spiral: ['#2f9ccc', '#8edbdc', '#ecfadc', '#ccf2e0', GLOW, ['#fff4d8', 6.2], '#b4e4ea', '#ecfad8', [.0012, .013, 0, .92], ['#bce4f4', .80], ['#def4dc', .52], ['#f8fff4', 1.8], ['#84beea', 1.0], [-14, 38, 27, .080], ['#d9ffe6', 1], [.05, 0, 0, .40], .97, '#ffffff'],
  fountain: ['#6f92f0', '#e0bcd8', '#ffd6b4', '#ffc8ae', GLOW, ['#ffe0ba', 6.2], '#e8c0d6', '#ffcfa6', [.0012, .013, 0, .92], ['#d2ccfc', .80], ['#ffd6c0', .54], ['#ffeeda', 1.7], ['#c49ce4', .94], [-12, 38, 27, .080], ['#ffd27a', 1], [.05, 0, 0, .40], .97, '#ffffff'],
  ring: ['#5062da', '#a68cea', '#ffbccc', '#eeaad6', GLOW, ['#ffdcd2', 6.2], '#c0a4f0', '#ffbcc2', [.0012, .013, 0, .92], ['#d0c8fc', .80], ['#f8d2e0', .54], ['#ffeaf0', 1.7], ['#9a7ee8', .92], [-14, 38, 27, .085], ['#ffc4e0', 1], [.10, 0, 0, .40], .98, '#ffffff']
} : {
  leap: ['#2f8df0', '#86cbfa', '#ffe6c4', '#ffd9c0', MOON, ['#fff0da', 5.9], '#c3dcf0', '#ffe8cc', [.00042, .013, 0, .93], ['#9cc6ff', .74], ['#f0d2bc', .46], ['#fff2e2', 1.7], ['#7fa4ea', .74], [-13, 36, 27, .080], ['#ffd98a', 1], [.10, 0, 0, .75], .95, '#ffffff'],
  storm: ['#3f8af6', '#9dbcfd', '#ffd3de', '#f8c6da', MOON, ['#fff1ea', 5.7], '#dccdf0', '#ffd6de', [.00044, .013, 0, .93], ['#b0bcff', .78], ['#f4c4d4', .48], ['#fff4f4', 1.7], ['#aaa2f0', .80], [-10, 38, 27, .085], ['#ffd0dc', 1], [.06, 0, 0, .8], .95, '#f8fcff'],
  rail: ['#1f9ede', '#7fdce0', '#fff0ae', '#ffe3a4', MOON, ['#fff3d2', 5.9], '#c6e4da', '#fff0c2', [.00040, .013, 0, .93], ['#96d2f2', .72], ['#f2dcae', .46], ['#fff8e6', 1.85], ['#84bce8', .90], [-13, 36, 27, .080], ['#ffe08a', 1], [.05, 0, 0, .8], .94, '#fffbe6'],
  spiral: ['#1f86e0', '#6fd6ec', '#eefbd8', '#d0f2e0', MOON, ['#fff6e2', 5.8], '#c4e8ee', '#f4fade', [.00042, .013, 0, .93], ['#8fd6f4', .76], ['#d6ecd0', .46], ['#fbfff8', 1.95], ['#86c8ee', .95], [-14, 38, 27, .080], ['#d9ffe6', 1], [.05, 0, 0, .8], .94, '#ecfff4'],
  fountain: ['#4a9af8', '#a6cffc', '#ffd6c6', '#ffcdb8', MOON, ['#ffeed6', 5.7], '#efd0dc', '#ffdcc4', [.00044, .013, 0, .93], ['#a4c0ff', .74], ['#ffccb4', .48], ['#fff3ea', 1.7], ['#b9a6ec', .80], [-12, 38, 27, .080], ['#ffd27a', 1], [.05, 0, 0, .85], .95, '#fff8ee'],
  ring: ['#4f7cf8', '#b0b0fd', '#ffcadc', '#f6bedf', MOON, ['#fff0f0', 5.8], '#dcc2f4', '#ffd0dc', [.00044, .013, 0, .93], ['#b4b8ff', .80], ['#f6c0d6', .50], ['#fff4f6', 1.7], ['#a89cf0', .82], [-14, 38, 27, .085], ['#ffc4e0', 1], [.10, 0, 0, .8], .97, '#f8f8ff']
}),
  dawn: ['#3f6cc4', '#c99ad0', '#ffa878', '#e88a86', dir(4, 7), ['#ffb878', 5.0], '#d79aa4', '#ffbe88', [.00042, .013, 0, .93], ['#93a0ea', .70], ['#e0989a', .42], ['#ffd8a8', 1.6], ['#7a74c4', .72], [-12, 34, 25, .078], ['#ffb45a', 1], [.10, 0, 0, .85], .98, '#fff4ee'],
  morning: ['#1f66cf', '#7cb6f2', '#ffeccb', '#f0dcc4', dir(4, 13), ['#ffe6bc', 6.8], '#c8d6e6', '#ffeac2', [.00030, .013, 0, .93], ['#92bcfa', .68], ['#e6d0ac', .42], ['#fff0d6', 1.8], ['#6a93da', .68], [-13, 37, 27, .080], ['#ffd98a', 1], [0, 0, 0, .8], .94, '#ffffff']
};
const KEY = [[0, 'leap'], [1, 'storm'], [2, 'rail'], [3, 'spiral'], [4, 'fountain'], [5, 'ring'], [6, 'dawn'], [7, 'morning'], [99, 'morning']], TOP = 7;
const ENV = Object.keys(P);
for (const k of ENV) { const p = P[k]; for (const i of [0, 1, 2, 3, 6, 7, 17]) p[i] = col(p[i], i < 4 ? 1.36 : i < 8 ? 1.2 : 1); for (const i of [5, 9, 10, 11, 12, 14]) p[i] = col(p[i][0], p[i][1]); }
export const cloudU = { uCLit: { value: new T.Color() }, uCSh: { value: new T.Color() }, uCl: { value: new T.Vector4() } };
export let exposure = 1;
const near = b => { let i = 1; while (KEY[i][0] < b) i++; const a = KEY[i - 1], c = KEY[i]; return [P[a[1]], P[c[1]], a[0] === c[0] ? 1 : sm(a[0], c[0], b), a[1], c[1]]; };
// The light does not swing from moon to sun: one fades, then the other comes up
export function setSky(b) {
  const [p, q, t] = near(b), C = (u, i) => u.value.copy(p[i]).lerp(q[i], t);
  C(U.uZen, 0); C(U.uMid, 1); C(U.uHor, 2); C(U.uGnd, 3); { const turn = p[4] !== q[4] && p[4].distanceTo(q[4]) > .6, m = MOON; U.uSun.value.copy(turn ? t < .45 ? p[4] : q[4] : p[4].clone().lerp(q[4], t).normalize()); C(U.uSunC, 5); if (turn) U.uSunC.value.multiplyScalar(.25 + .75 * sm(.02, .34, Math.abs(t - .45))); U.uMoon.value.set(m.x, m.y, m.z, 1 - sm(5, 6.4, b)); U.uDisc.value = 0; C(U.uGt, 17); } C(U.uFogA, 6); C(U.uFogB, 7); C(U.uAmbTop, 9); C(U.uAmbBot, 10); C(cloudU.uCLit, 11); C(cloudU.uCSh, 12); C(U.uAcc, 14);
  const v = (i, k) => lerp(p[i][k], q[i][k], t); U.uFog.value.set(v(8, 0), v(8, 1), v(8, 2), v(8, 3)); cloudU.uCl.value.set(v(13, 0), v(13, 1), v(13, 2), v(13, 3)); U.uSky.value.set(v(15, 0), v(15, 1), v(15, 2), v(15, 3)); exposure = lerp(p[16], q[16], t);
}
export const SKYFN = /* glsl */`
uniform vec3 uZen,uMid,uHor,uGnd; uniform vec4 uSky,uMoon; uniform float uDisc;
float F2(vec2 p,float l){return textureLod(tFbm,p,l).r;}
vec3 skyBase(vec3 d){float h=d.y;vec3 c=h>0.?mix(uHor,mix(uMid,uZen,smoothstep(.12,.85,h)),1.-exp(-h*7.5)):mix(uHor,uGnd,1.-exp(h*9.));
  float s=SAT(dot(d,uSun));c+=uSunC*(${SOFT ? 'pow(s,3.)*.016+pow(s,9.)*.034' : 'pow(s,6.)*.022'}+pow(s,48.)*.06+pow(s,420.)*.30)*(1.-uSky.z*.85);return c;}
vec3 sky(vec3 d,float hq){
  vec3 c=skyBase(d);float up=max(d.y,0.);
  // stars
  if(uSky.x>.01&&hq>.5){vec3 a=abs(d);vec2 q=a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.zy/a.x+7.:d.xy/a.z+13.;for(int i=0;i<2;i++){vec2 g=q*(i==0?95.:210.);vec2 id=floor(g),f=fract(g)-.5;float r=h21(id+float(i)*17.);vec2 o=vec2(h21(id+3.1),h21(id+9.7))-.5;float m=length(f-o*.7);float b=smoothstep(i==0?.10:.13,0.,m)*step(i==0?.86:.8,r)*(.35+.65*h21(id+5.))*(.75+.25*sin(uTime*(1.+r*4.)+r*40.));c+=mix(vec3(.7,.82,1.),vec3(1.,.88,.7),h21(id+1.7))*b*uSky.x*smoothstep(.02,.35,d.y)*(i==0?2.4:1.);}
    // Milky Way
    vec3 ax=normalize(vec3(.55,.35,.76));float mw=dot(d,ax);float band=exp(-mw*mw*14.);vec2 mp=vec2(atan(d.x,d.z)*.5,mw*1.4);float n=F2(mp*1.1,1.)*.7+F2(mp*3.7+.3,0.)*.5;c+=mix(vec3(.22,.32,.75),vec3(.75,.5,.8),n)*band*smoothstep(.45,1.05,n)*uSky.x*.24*smoothstep(0.,.4,d.y);}
  // sun or moon
  float s=dot(d,uSun);
  if(uMoon.w>.01){float r=acos(clamp(dot(d,uMoon.xyz),-1.,1.))/.052;if(r<1.){vec3 t=normalize(cross(uMoon.xyz,vec3(0,1,0))),b2=cross(t,uMoon.xyz);vec2 m=vec2(dot(d,t),dot(d,b2))/.052;float cr=textureLod(tFbm,m*.16+.2,0.).b*.6+textureLod(tFbm,m*.5+.6,0.).g*.4;c=mix(c,vec3(.93,.96,1.)*(1.35-.75*smoothstep(.35,.8,cr))*(1.-.35*r*r),uMoon.w*smoothstep(1.,.96,r));}c+=vec3(.45,.62,1.)*(exp(-max(r-1.,0.)*.55)*.28+exp(-max(r-1.,0.)*.12)*.10)*uMoon.w*step(1.,r);}
  c+=uSunC*smoothstep(.99955,.99985,s)*6.*uDisc;
  // cirrus
  if(uSky.w>.01&&d.y>.015){vec2 q=d.xz/(d.y+.12);float a=F2(q*vec2(.055,.11)+uTime*.0012,0.),b=F2(q*vec2(.21,.37)+a*.25,0.);float m=smoothstep(.5,.86,a*.62+b*.42)*smoothstep(.015,.16,d.y);vec3 lit=mix(uHor*1.15,uSunC*.16+uMid*.5,smoothstep(.0,.6,d.y))+uSunC*pow(SAT(s),9.)*.13;c=mix(c,lit,m*uSky.w*.8);}
  // three rows of cumulus on the horizon
  if(d.y>-.05&&d.y<.5&&uSky.z<.98){float az=atan(d.x,-d.z);for(int i=0;i<3;i++){float fi=float(i),sc=1.6+fi*1.1;vec2 q=vec2(az*sc*.16+fi*.37+uTime*.0004*(3.-fi),fi*.31);float H=(.05+.115*(2.-fi)*.5)*(.25+1.25*smoothstep(.38,.72,texture(tFbm,q*vec2(1.,1.)).r));float bl=texture(tFbm,vec2(az*sc*.42+fi,d.y*sc*.9)).g,b2=texture(tFbm,vec2(az*sc*1.2,d.y*sc*2.6)+fi*.3).g;float e=H+(bl-.5)*.06*(H/.08)+(b2-.5)*.018;float m=smoothstep(0.,.006,e-d.y)*smoothstep(-.05,.0,d.y);
      vec2 g=vec2(texture(tFbm,vec2(az*sc*.42+fi+.012*sign(uSun.x*d.z*-1.-uSun.z*d.x*-1.),d.y*sc*.9+.012)).g-bl,0.);float li=SAT(.5-g.x*3.2+(bl-.45)*.9)*smoothstep(-.2,1.2,(d.y/max(e,.01)));vec3 cl=mix(mix(uFogA,uMid,.45)*.90,uSunC*.135+uHor*.62,li)+uSunC*pow(SAT(s),12.)*.10*li;cl=mix(cl,mix(uFogA,uFogB,pow(SAT(s),5.)),.38+.16*fi);c=mix(c,cl,m*(1.-uSky.z)*(1.-uSky.y*.45));}}
  // aurora
  if(uSky.y>.01&&d.y>.04){vec3 A=vec3(0.);float j_=dth_(gl_FragCoord.xy);for(int i=0;i<14;i++){float fi=(float(i)+j_)/14.,h=1.1+fi*1.5;vec2 q=d.xz/d.y*h;float w=F2(q*.028+vec2(uTime*.0022,0.),1.),l=F2(vec2(q.x*.045+w*.55,q.y*.02+w*.3+uTime*.0011),0.);float rb=smoothstep(.055,0.,abs(l-.52))*smoothstep(.32,.62,F2(q*.017+.4,2.));float ray=.55+.75*F2(vec2(q.x*.34+w*2.,q.y*.10),0.);A+=mix(vec3(.12,1.,.55),vec3(.45,.25,1.),smoothstep(.12,.85,fi))*rb*ray*exp(-fi*2.1);}c+=A*.19*uSky.y*smoothstep(.04,.3,d.y)*(1.-smoothstep(.75,1.,d.y)*.4);}
  return c;}
`;
export const skyU = { uZen: U.uZen, uMid: U.uMid, uHor: U.uHor, uGnd: U.uGnd, uSky: U.uSky, uMoon: U.uMoon, uDisc: U.uDisc };
export function makeSky(renderer) {
  const mk = hq => new T.ShaderMaterial({ uniforms: shared(skyU), side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(position*50.),1.);gl_Position=vec4(p.xy,p.w*.999999,p.w);}', fragmentShader: LIB + SKYFN + `varying vec3 vD;void main(){gl_FragColor=vec4(sky(normalize(vD),${hq ? '1.' : '0.'}),1.);}` });
  const mesh = new T.Mesh(new T.BoxGeometry(2, 2, 2), mk(true)); mesh.frustumCulled = false; mesh.renderOrder = 900;
  // one baked reflection map per mood
  const pm = new T.PMREMGenerator(renderer), sc = new T.Scene(), m2 = new T.Mesh(mesh.geometry, mk(false)); m2.frustumCulled = false; sc.add(m2); const maps = {};
  const NE = TOP; for (let i = 0; i <= NE; i++) { setSky(i / NE * TOP); maps[i] = pm.fromScene(sc, 0, .1, 100).texture; }
  pm.dispose();
  return { mesh, env: b => maps[Math.max(0, Math.min(NE, Math.round(b / TOP * NE)))] };
}
