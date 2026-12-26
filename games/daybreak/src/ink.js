// One language of colour from start to end: positive is coral, negative is azure, magnetism is violet, energy and the way are gold
import * as T from 'three';
import { col, merge } from './gfx.js';
import { rbox } from './parts.js';
export const POS = '#ff4a2a', NEG = '#18a0ff', MAGC = '#8b45ff', AMB = '#ffb52e';
export const ease = (dt, r) => 1 - Math.exp(-dt * r);
export const cP = col(POS), cN = col(NEG), cM = col(MAGC), cA = col(AMB), cG = col('#ffd27a'), cD = col('#d9c6ae', .62), tmp = new T.Color();
export const tint = (c, k) => tmp.copy(c).multiplyScalar(k), pole = s => s > 0 ? cP : cN;
export const lit = k => k ? tmp.copy(cA).multiplyScalar(k) : tmp.copy(cD);      // a golden band, or the same band asleep
// A plus or a minus sign, s wide, standing upright
export const sign = (q, s, t = .24, d = .16) => { const L = [rbox(s, s * t, s * d, s * .03)]; if (q > 0) L.push(rbox(s * t, s, s * d, s * .03)); return merge(L); };
