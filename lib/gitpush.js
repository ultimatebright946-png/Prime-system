'use strict';
// Force-push the bot's own source files to a GitHub repository, using only the GitHub REST API (no git program needed).
// Needs a token in GITHUB_TOKEN (a fine-grained token with "Contents: read and write" on that one repo). The token is never stored or printed.
// Secrets and live data are NEVER uploaded: .env, auth/, data/, database files, backups, node_modules, logs.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const REPO = () => (process.env.GITHUB_REPO || 'ultimatebright946-png/Byroxia-x-Solo-levling').replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '');
const BRANCH = () => process.env.GITHUB_BRANCH || 'main';
const SKIP_DIR = new Set(['node_modules', '.git', 'auth', 'data', 'database', 'backups', 'backups-offsite', 'corrupt', 'uploads', 'tmp', 'logs']);
const SKIP_FILE = /^(\.env(\..*)?|.*\.log|.*\.tmp|db\.json.*|creds\.json|\.DS_Store)$/;
const KEEP = /^\.env\.example$/;
const MAX_BYTES = 8 * 1024 * 1024;

function collect(dir, rel, out) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name), r = rel ? rel + '/' + name : name; let st; try { st = fs.lstatSync(full); } catch (e) { continue; }
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) { if (!SKIP_DIR.has(name)) collect(full, r, out); continue; }
    if (SKIP_FILE.test(name) && !KEEP.test(name)) continue;
    if (st.size > MAX_BYTES) { out.skipped.push(r + ' (too big)'); continue; }
    out.files.push({ path: r, full });
  }
  return out;
}
async function gh(token, method, url, body) {
  const r = await fetch((process.env.GITHUB_API || 'https://api.github.com') + url, { method, headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'malfoy-md', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
  if (!r.ok) { const e = new Error((j && j.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
  return j;
}
async function pool(items, n, fn) { const out = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } })); return out; }

// Replaces the branch with a single new commit holding exactly the current files (a true force push).
async function push(message, onStep) {
  const token = process.env.GITHUB_TOKEN; if (!token) return { ok: false, msg: 'GITHUB_TOKEN is not set. Create a fine-grained token with "Contents: Read and write" on the repo and put it in .env.' };
  const repo = REPO(), branch = BRANCH(), step = t => { try { onStep && onStep(t); } catch (e) {} };
  const set = collect(ROOT, '', { files: [], skipped: [] });
  if (!set.files.length) return { ok: false, msg: 'No files found to upload.' };
  try {
    step('Uploading ' + set.files.length + ' files…');
    const tree = await pool(set.files, 6, async f => { const b = await gh(token, 'POST', '/repos/' + repo + '/git/blobs', { content: fs.readFileSync(f.full).toString('base64'), encoding: 'base64' }); return { path: f.path, mode: /\.sh$/.test(f.path) ? '100755' : '100644', type: 'blob', sha: b.sha }; });
    step('Building the commit…');
    const t = await gh(token, 'POST', '/repos/' + repo + '/git/trees', { tree });
    let parent = null; try { parent = (await gh(token, 'GET', '/repos/' + repo + '/git/ref/heads/' + branch)).object.sha; } catch (e) { if (e.status !== 404 && e.status !== 409) throw e; }
    const c = await gh(token, 'POST', '/repos/' + repo + '/git/commits', { message: String(message || 'Update from Architect bot').slice(0, 200), tree: t.sha, parents: [] });   // no parents: history is replaced
    if (parent) await gh(token, 'PATCH', '/repos/' + repo + '/git/refs/heads/' + branch, { sha: c.sha, force: true });
    else await gh(token, 'POST', '/repos/' + repo + '/git/refs', { ref: 'refs/heads/' + branch, sha: c.sha });
    return { ok: true, files: set.files.length, skipped: set.skipped, sha: c.sha.slice(0, 7), url: 'https://github.com/' + repo + '/tree/' + branch, msg: 'Force-pushed ' + set.files.length + ' files to ' + repo + ' (' + branch + ') as ' + c.sha.slice(0, 7) + '.' };
  } catch (e) {
    const hint = e.status === 401 ? ' The token is wrong or expired.' : e.status === 403 || e.status === 404 ? ' Check the token has "Contents: Read and write" on ' + repo + ' and that the repo exists (it must have at least one commit or be initialised).' : '';
    return { ok: false, msg: 'GitHub said: ' + e.message + '.' + hint };
  }
}
module.exports = { push, collect, REPO, BRANCH, ROOT };
