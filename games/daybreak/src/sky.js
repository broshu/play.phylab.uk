// The sky: gradient, moon or sun, stars, thin clouds, distant towers of cloud, aurora. One set of colours per mood, blended
import * as T from 'three';
import { U, LIB, shared, col, lerp, sm } from './gfx.js';
const D = Math.PI / 180, dir = (az, el) => new T.Vector3(Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), -Math.cos(az * D) * Math.cos(el * D));
//          zenith     middle     horizon    below      light from      light           haze       haze to sun  [haze, falloff, base, limit]  ambient up/down          cloud lit         cloud shade       [cloud top, relief, depth, density]  accent   [stars, aurora+moon, storm, cirrus]  exposure
const P = {
  night: ['#060c26', '#112763', '#2f72ad', '#10265a', dir(-62, 38), ['#c4dcff', 3.9], '#15356a', '#3f80b8', [.00044, .012, 0, .9], ['#5580d6', .50], ['#22608a', .36], ['#9cc8ff', .66], ['#0d1f50', .66], [-14, 34, 24, .075], ['#5fe0ff', 1.2], [1, .8, 0, .15], 1.16],
  storm: ['#0a0c22', '#1d2350', '#4a5a92', '#1a2048', dir(-62, 38), ['#bccdf6', 3.6], '#232c5c', '#4d6096', [.00056, .012, 0, .92], ['#5a70c4', .57], ['#30466f', .42], ['#93a8e0', .60], ['#141a3e', .66], [-12, 34, 24, .080], ['#b9a6ff', 1.2], [.5, .25, 0, .3], 1.16],
  aurora: ['#040a22', '#0d2660', '#2b7f9e', '#0d2a55', dir(-62, 38), ['#cfe6ff', 3.9], '#12406a', '#3f90a8', [.00038, .012, 0, .9], ['#4f8cd0', .54], ['#1f6f86', .38], ['#a8e0ff', .70], ['#0b244c', .62], [-16, 34, 24, .075], ['#5fffd0', 1.2], [1, 1.35, 0, .1], 1.16],
  dawn: ['#22408c', '#8a78c0', '#ff9a6a', '#a4607e', dir(4, 7), ['#ffb070', 4.6], '#b87a94', '#ffb27a', [.00040, .013, 0, .93], ['#7c8ada', .58], ['#c98494', .34], ['#ffcf9c', 1.5], ['#5a5fa8', .62], [-12, 32, 24, .075], ['#ffb45a', 1], [.18, 0, 0, .8], 1.0],
  morning: ['#2c6bcb', '#8fbaf0', '#ffe6bc', '#f0d2b8', dir(4, 12), ['#ffdca6', 6.2], '#d2cfd2', '#ffe2b0', [.00032, .013, 0, .93], ['#92b6f6', .62], ['#e2c8a0', .37], ['#ffeccb', 1.8], ['#6a87d2', .64], [-13, 37, 27, .080], ['#ffd98a', 1], [0, 0, 0, .8], .96]
};
const KEY = [[0, 'night'], [1, 'storm'], [2, 'aurora'], [3, 'dawn'], [4, 'morning'], [99, 'morning']], TOP = 4;
const ENV = Object.keys(P);
for (const k of ENV) { const p = P[k]; for (const i of [0, 1, 2, 3, 6, 7]) p[i] = col(p[i]); for (const i of [5, 9, 10, 11, 12, 14]) p[i] = col(p[i][0], p[i][1]); }
export const cloudU = { uCLit: { value: new T.Color() }, uCSh: { value: new T.Color() }, uCl: { value: new T.Vector4() } };
export let exposure = 1;
const near = b => { let i = 1; while (KEY[i][0] < b) i++; const a = KEY[i - 1], c = KEY[i]; return [P[a[1]], P[c[1]], a[0] === c[0] ? 1 : sm(a[0], c[0], b), a[1], c[1]]; };
// The light does not swing from moon to sun: one fades, then the other comes up
export function setSky(b) {
  const [p, q, t] = near(b), C = (u, i) => u.value.copy(p[i]).lerp(q[i], t);
  C(U.uZen, 0); C(U.uMid, 1); C(U.uHor, 2); C(U.uGnd, 3); { const turn = p[4] !== q[4] && p[4].distanceTo(q[4]) > .6, m = P.night[4]; U.uSun.value.copy(turn ? t < .45 ? p[4] : q[4] : p[4].clone().lerp(q[4], t).normalize()); C(U.uSunC, 5); if (turn) U.uSunC.value.multiplyScalar(sm(.02, .30, Math.abs(t - .45))); U.uMoon.value.set(m.x, m.y, m.z, 1 - sm(2, 2.55, b)); U.uDisc.value = 0; } C(U.uFogA, 6); C(U.uFogB, 7); C(U.uAmbTop, 9); C(U.uAmbBot, 10); C(cloudU.uCLit, 11); C(cloudU.uCSh, 12); C(U.uAcc, 14);
  const v = (i, k) => lerp(p[i][k], q[i][k], t); U.uFog.value.set(v(8, 0), v(8, 1), v(8, 2), v(8, 3)); cloudU.uCl.value.set(v(13, 0), v(13, 1), v(13, 2), v(13, 3)); U.uSky.value.set(v(15, 0), v(15, 1), v(15, 2), v(15, 3)); exposure = lerp(p[16], q[16], t);
}
export const SKYFN = /* glsl */`
uniform vec3 uZen,uMid,uHor,uGnd; uniform vec4 uSky,uMoon; uniform float uDisc;
float F2(vec2 p,float l){return textureLod(tFbm,p,l).r;}
vec3 skyBase(vec3 d){float h=d.y;vec3 c=h>0.?mix(uHor,mix(uMid,uZen,smoothstep(.12,.85,h)),1.-exp(-h*7.5)):mix(uHor,uGnd,1.-exp(h*9.));
  float s=SAT(dot(d,uSun));c+=uSunC*(pow(s,6.)*.022+pow(s,48.)*.06+pow(s,420.)*.30)*(1.-uSky.z*.85);return c;}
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
      vec2 g=vec2(texture(tFbm,vec2(az*sc*.42+fi+.012*sign(uSun.x*d.z*-1.-uSun.z*d.x*-1.),d.y*sc*.9+.012)).g-bl,0.);float li=SAT(.5-g.x*3.2+(bl-.45)*.9)*smoothstep(-.2,1.2,(d.y/max(e,.01)));vec3 cl=mix(mix(uFogA,uMid,.45)*.62,uSunC*.115+uHor*.55,li)+uSunC*pow(SAT(s),12.)*.10*li;cl=mix(cl,mix(uFogA,uFogB,pow(SAT(s),5.)),.38+.16*fi);c=mix(c,cl,m*(1.-uSky.z)*(1.-uSky.y*.45));}}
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
  const NE = 8; for (let i = 0; i <= NE; i++) { setSky(i / NE * TOP); maps[i] = pm.fromScene(sc, 0, .1, 100).texture; }
  pm.dispose();
  return { mesh, env: b => maps[Math.max(0, Math.min(NE, Math.round(b / TOP * NE)))] };
}
