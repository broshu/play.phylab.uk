// Two looks of the same level: a, bright and clear; b, softer, every island in one colour and the light low in front (?look=b)
export const SOFT = typeof location !== 'undefined' && /[?&]look=b\b/.test(location.search);
