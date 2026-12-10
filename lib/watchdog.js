'use strict';
// Watchdog: if the bot stays disconnected from WhatsApp for too long, restart it, and optionally trigger a fresh Render deploy.
//   WATCHDOG_MINUTES     minutes offline before recovery starts (default 6, minimum 2)
//   RENDER_DEPLOY_HOOK   optional: Render dashboard > Settings > Deploy Hook URL. When set, a failed bot is redeployed.
// It never fires while waiting for a first login (QR / pairing code), after a logout, or while another host holds the login.
function start(STATE) {
  const LIMIT = Math.max(2, Number(process.env.WATCHDOG_MINUTES || 6)) * 60000;
  const hook = () => (process.env.RENDER_DEPLOY_HOOK || '').trim();
  let lastOk = Date.now(), acting = false;
  setInterval(async () => {
    try {
      const creds = STATE.sock && STATE.sock.authState && STATE.sock.authState.creds;
      if (STATE.connected || !creds || !creds.registered || STATE.replaced > 0) { lastOk = Date.now(); return; }
      const down = Date.now() - lastOk;
      if (down < LIMIT || acting) return;
      acting = true;
      console.log('[watchdog] offline for ' + Math.round(down / 60000) + ' min, recovering');
      if (hook()) {
        try { const r = await fetch(hook(), { method: 'POST', signal: AbortSignal.timeout(15000) }); console.log('[watchdog] redeploy requested, Render answered ' + r.status); }
        catch (e) { console.log('[watchdog] redeploy request failed: ' + e.message); }
      }
      console.log('[watchdog] restarting the process');
      setTimeout(() => process.exit(1), 1500);
    } catch (e) { console.log('[watchdog] ' + e.message); }
  }, 60000).unref();
  console.log('[watchdog] on: recovers after ' + LIMIT / 60000 + ' min offline' + (hook() ? ', with Render redeploy' : ', restart only (set RENDER_DEPLOY_HOOK to also redeploy)'));
}
module.exports = { start };
