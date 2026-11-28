// Exact hash/engine identity used by NORMAL; no legacy fixture imports.
import {createHash} from 'node:crypto';
export const ENGINE='f565e88af3404c84328a6cd035d2f21df3ea49dc';
export const sha=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
