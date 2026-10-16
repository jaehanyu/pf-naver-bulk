// 하루 1회 gist 리비전 확인. 바뀌었으면 띠로 알린다. 반영은 tools/update-schema.mjs 로만.
import { MASTER_SPEC_META } from '../core/schema/master/index.js';

const GIST_API = 'https://api.github.com/gists/186ca42e1e8596b0e3dcf74e3a86c04f';
const KEY = 'pf-naver-bulk.schemaCheck';
const DAY = 864e5; // 하루(ms)

export async function checkSchemaRevision({ force = false } = {}) {
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { cached = null; }
  if (!force && cached && Date.now() - cached.checkedAt < DAY) return cached;
  try {
    const res = await fetch(GIST_API, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error(`GitHub ${res.status}`);
    const meta = await res.json();
    const latest = meta.history?.[0];
    const result = {
      checkedAt: Date.now(), remoteRevision: latest?.version?.slice(0, 8) ?? '', remoteAt: latest?.committed_at ?? '',
      localRevision: MASTER_SPEC_META.latest_revision, changed: !!latest && latest.version.slice(0, 8) !== MASTER_SPEC_META.latest_revision, error: null,
    };
    try { localStorage.setItem(KEY, JSON.stringify(result)); } catch { /* 저장 못 해도 동작 */ }
    return result;
  } catch (e) {
    return { checkedAt: Date.now(), error: String(e.message || e), changed: false, localRevision: MASTER_SPEC_META.latest_revision };
  }
}
