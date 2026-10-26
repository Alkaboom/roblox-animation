// Gneef 10s clip, shot 2 (1.43-3.47 s): the cloud thread's hero shot, unchanged, with the clip's full word-by-word captions.
import { build as heroBuild } from './hero.js';
import { CAPTIONS } from './pc_kit.js';

export async function build(ctx) {
  const shot = await heroBuild(ctx);
  return { ...shot, captions: CAPTIONS };
}
