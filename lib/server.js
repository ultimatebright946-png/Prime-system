'use strict';
// Shared HTTP bootstrap used by every platform entry point: website + API + (optionally) the Discord interactions endpoint.
const mini = require('./mini');
const db = require('./db');

function start(opts) {
  opts = opts || {};
  const app = mini();
  if (opts.routes) opts.routes(app);                     // platform specific routes (e.g. WhatsApp /qr) go first
  app.get('/health', (q, r) => r.send('ok'));
  require('./web').mount(app);
  const PORT = process.env.PORT || 3000;
  const server = app.listen(PORT, '0.0.0.0', () => console.log('HTTP on ' + PORT + ' | data dir ' + db.store.paths.DATA_DIR));
  try { require('./duel').attach(server, require('./web').userFromReq); } catch (e) { console.log('[duel] websocket duels disabled: ' + e.message); }
  // Render's free plan puts a service to sleep after ~15 minutes without web traffic, which kills the WhatsApp connection.
  // The bot calls its own public /health page every 4 minutes. (An outside pinger such as UptimeRobot is still the safest backup.)
  const SELF = (process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL || '').replace(/\/$/, '');
  if (SELF) {
    const ping = () => fetch(SELF + '/health', { signal: AbortSignal.timeout(20000) }).then(r => { if (!r.ok) console.log('[keepalive] /health answered ' + r.status); }).catch(e => console.log('[keepalive] ping failed: ' + e.message));
    setTimeout(ping, 30000).unref(); setInterval(ping, 4 * 60 * 1000).unref();
    console.log('[keepalive] pinging ' + SELF + '/health every 4 minutes');
  } else console.log('[keepalive] no RENDER_EXTERNAL_URL or PUBLIC_URL set, so the bot cannot keep itself awake');
  process.on('unhandledRejection', e => console.log('UNHANDLED', e && e.message || e));
  process.on('uncaughtException', e => console.log('UNCAUGHT', e && e.message || e));
  return { app, server };
}
module.exports = { start };
