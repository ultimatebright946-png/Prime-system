'use strict';
// Per-group welcome text. Placeholders: {user} {group} {count}
const DEFAULT = '👋 Welcome {user} to *{group}*!\nType *{prefix}menu* to see what I can do. ⚔️';
const render = (cfg, id, meta) => String(cfg.welcomeText || DEFAULT)
  .replace(/\{user\}/gi, () => '@' + String(id).split('@')[0].split(':')[0])
  .replace(/\{group\}/gi, () => (meta && meta.subject) || 'the group')
  .replace(/\{count\}/gi, () => String((meta && meta.participants && meta.participants.length) || ''))
  .replace(/\{prefix\}/gi, () => process.env.PREFIX || '.');
module.exports = { DEFAULT, render };
