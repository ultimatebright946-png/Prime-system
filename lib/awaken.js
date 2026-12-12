'use strict';
// The old awakening paths were retired. Hunters now awaken through ranks, classes and Monarch possession (see lib/hunter.js).
const no = () => ({ ok: false, msg: 'Awakening is now handled by the System: level up to rank up.' });
module.exports = { PATHS: {}, PATH_LIST: [], MAX_STAGE: 0, view: () => ({ path: null, stage: 0, maxStage: 0, paths: [], cooldownMs: 0 }), banner: () => null, abilities: () => [], bonus: () => ({}), discover: () => {}, choosePath: no, trial: no };
