// Turm-Training: Abgleich über eine Datei in einem privaten GitHub-Repository.
// Der Schlüssel (fein abgestufter Token, nur dieses Repository, nur Inhalte) liegt nur auf dem Gerät.
import { mergeTicks, mergeLevels } from './logic.js?v=2-24';

export class SyncError extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind; // 'auth' | 'offline' | 'other'
  }
}

export function encodeContent(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data, null, 1));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function decodeContent(b64) {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

/** Liest den Schlüssel aus einem Verbindungslink (…/#sync=<token>). */
export function readLinkToken(hash) {
  const m = /^#sync=([A-Za-z0-9_]+)$/.exec(hash || '');
  return m ? m[1] : null;
}

const sameIds = (a, b) => a.length === b.length && a.every((t, i) => t.id === b[i].id && !!t.deleted === !!b[i].deleted && JSON.stringify(t.feel ?? null) === JSON.stringify(b[i].feel ?? null));

const sameLevels = (a, b) => a.length === b.length && a.every((l, i) => l.id === b[i].id && l.at === b[i].at && l.level === b[i].level && l.peak === b[i].peak);

export function createSync({ token, repo = 'cedrikbrhl/turm-training-daten', path = 'striche.json', fetch = globalThis.fetch.bind(globalThis) }) {
  const url = `https://api.github.com/repos/${repo}/contents/${path}`;
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };

  async function call(opts = {}) {
    let res;
    try {
      res = await fetch(opts.method === 'PUT' ? url : `${url}?t=${Date.now()}`, { ...opts, headers: { ...headers, ...(opts.headers || {}) }, cache: 'no-store' });
    } catch (err) {
      throw new SyncError('offline', 'Keine Verbindung');
    }
    return res;
  }

  async function pull() {
    const res = await call();
    if (res.status === 404) return { ticks: [], levels: [], sha: null };
    if (res.status === 401 || res.status === 403) throw new SyncError('auth', 'Schlüssel ungültig oder abgelaufen');
    if (!res.ok) throw new SyncError('other', `GitHub antwortet mit ${res.status}`);
    const body = await res.json();
    const data = decodeContent(body.content || '');
    return { ticks: Array.isArray(data.ticks) ? data.ticks : [], levels: Array.isArray(data.levels) ? data.levels : [], sha: body.sha };
  }

  /** Lädt, führt zusammen, schreibt zurück. Gibt {ticks, levels} zusammengeführt zurück. */
  async function push(localTicks, localLevels = []) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const remote = await pull();
      const ticks = mergeTicks(remote.ticks, localTicks);
      const levels = mergeLevels(remote.levels, localLevels);
      const unchanged = remote.sha && sameIds(ticks, mergeTicks(remote.ticks, [])) && sameLevels(levels, mergeLevels(remote.levels, []));
      if (unchanged) return { ticks, levels };
      const body = { message: `Striche (${ticks.length})`, content: encodeContent({ version: 2, ticks, levels }) };
      if (remote.sha) body.sha = remote.sha;
      const res = await call({ method: 'PUT', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
      if (res.ok) return { ticks, levels };
      if (res.status === 409 || res.status === 422) continue; // jemand war schneller: neu laden und nochmal
      if (res.status === 401 || res.status === 403 || res.status === 404) throw new SyncError('auth', 'Schlüssel ungültig oder ohne Schreibrecht');
      throw new SyncError('other', `GitHub antwortet mit ${res.status}`);
    }
    throw new SyncError('other', 'Zu viele gleichzeitige Änderungen, bitte später nochmal');
  }

  return { pull, push };
}
