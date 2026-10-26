// r25: assettest wearing our procedural 'sh:long' (for the import comparison board)
import { build as b } from './assettest.js';
export async function build(a) { globalThis.TESTHAIR = 'sh:long'; return b(a); }
