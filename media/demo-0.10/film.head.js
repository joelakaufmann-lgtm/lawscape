import { WorldRenderer, actorDepth } from '../../js/engine/renderer.js';
import { Actor } from '../../js/entities/actor.js';
import { ZONES } from '../../js/world/zones.js';
import { state, setHomeView } from '../../js/state.js';
import { gridToScreen } from '../../js/engine/iso.js';
import { appearanceLook } from '../../js/data/appearance.js';
import { createTraffic } from '../../js/entities/vehicles.js';

const W = 1920, H = 1080, FPS = 30, DUR = 30;
const canvas = document.querySelector('#film'); let ctx = canvas.getContext('2d', { alpha: false }); const mainCtx = ctx;
const HOME = ['mattress', 'coffee', 'wardrobe_rack', 'homedesk', 'kitchen', 'cityview'];
state.upgrades = ['monitor', 'subscription', 'liz_chair', 'houseplants', 'paralegal', 'work_phone', 'artwork', 'espresso', 'snack_fridge', ...HOME];
state.name = 'Alex Barrister';

// ---------------------------------------------------------------- assets (real captures from the 0.10 build)
const pics = {};
for (const name of ['settings', 'zen-0', 'zen-1', 'zen-2', 'conflict', 'chat', 'desk-name', 'doorbell', 'residents', 'holmes-ask', 'inbox-chambers']) {
  const im = new Image(); im.src = `captures/${name}.png`; await im.decode(); pics[name] = im;
}
