// 마스터 보고서 스키마 관리 도구.
//   node tools/update-schema.mjs build   : reference/ 의 스냅샷(md) → src/core/schema/master/spec.generated.js
//   node tools/update-schema.mjs check   : gist 최신 리비전이 스냅샷과 다른지 확인 (네트워크)
//   node tools/update-schema.mjs diff    : gist 최신 내용을 받아 스냅샷과 표 단위로 비교 (네트워크, 쓰지 않음)
//   node tools/update-schema.mjs apply   : diff 를 확인한 뒤 스냅샷·SNAPSHOT.json·spec 을 갱신 (네트워크)
import { readFile, writeFile } from 'node:fs/promises';

const GIST_ID = '186ca42e1e8596b0e3dcf74e3a86c04f';
const GIST_API = `https://api.github.com/gists/${GIST_ID}`;
const ROOT = new URL('..', import.meta.url);
const REF_MD = new URL('reference/naver-master-report/master-reports-spec.md', ROOT);
const REF_META = new URL('reference/naver-master-report/SNAPSHOT.json', ROOT);
const OUT_JS = new URL('src/core/schema/master/spec.generated.js', ROOT);

export function parseSpec(md) {
  const masters = {};
  const lines = md.split(/\r?\n/);
  let cur = null;
  for (const raw of lines) {
    const line = raw.trim();
    const h = line.match(/^###\s+(.+?)\s*\(([A-Za-z]+)\)\s*$/);
    if (h) { cur = { key: h[2], title: h[1].trim(), fields: [] }; masters[h[2]] = cur; continue; }
    if (!cur || !line.includes('|')) continue;
    const cells = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
    if (!/^\d+$/.test(cells[0])) continue; // 헤더·구분선 제외
    const [no, name, type, maxLength, ...rest] = cells;
    cur.fields.push({
      no: Number(no),
      name: name.replace(/\s+/g, ' '),
      type: (type || '').replace(/\s+/g, ' '),
      maxLength: maxLength ? Number(maxLength) || null : null,
      desc: rest.join('|').replace(/<br\s*\/?>/gi, ' ').replace(/\s+/g, ' ').trim(),
    });
  }
  for (const m of Object.values(masters)) {
    m.fields.sort((a, b) => a.no - b.no);
    m.fields.forEach((f, i) => { if (f.no !== i + 1) throw new Error(`${m.key}: 열 번호가 연속이 아님 (${f.no})`); });
  }
  return masters;
}

function render(masters, meta) {
  const body = JSON.stringify(masters, null, 2);
  return `// 자동 생성 파일. 손으로 고치지 말 것. 갱신: node tools/update-schema.mjs build\n` +
    `// 원본: ${meta.source}\n// 리비전: ${meta.latest_revision} (${meta.latest_revision_at}), 가져온 날: ${meta.fetched_at}\n` +
    `export const MASTER_SPEC_META = ${JSON.stringify(meta, null, 2)};\n\nexport const MASTER_SPEC = ${body};\n`;
}

function diffMasters(a, b) {
  const out = [];
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of [...keys].sort()) {
    if (!a[k]) { out.push(`+ 마스터 추가: ${k}`); continue; }
    if (!b[k]) { out.push(`- 마스터 삭제: ${k}`); continue; }
    const fa = a[k].fields, fb = b[k].fields;
    if (fa.length !== fb.length) out.push(`! ${k}: 열 수 ${fa.length} → ${fb.length}`);
    const n = Math.max(fa.length, fb.length);
    for (let i = 0; i < n; i++) {
      const x = fa[i], y = fb[i];
      if (!x) out.push(`  + ${k} ${i + 1}: ${y.name}`);
      else if (!y) out.push(`  - ${k} ${i + 1}: ${x.name}`);
      else if (x.name !== y.name || x.type !== y.type || x.maxLength !== y.maxLength) out.push(`  ~ ${k} ${i + 1}: ${x.name}(${x.type},${x.maxLength}) → ${y.name}(${y.type},${y.maxLength})`);
    }
  }
  return out;
}

async function fetchGist() {
  const meta = await (await fetch(GIST_API, { headers: { Accept: 'application/vnd.github+json' } })).json();
  const file = Object.values(meta.files)[0];
  const latest = meta.history?.[0];
  const md = file.truncated ? await (await fetch(file.raw_url)).text() : file.content;
  return { md, revision: latest?.version?.slice(0, 8) ?? '', revisionAt: latest?.committed_at ?? '', updatedAt: meta.updated_at, fileName: file.filename };
}

const cmd = process.argv[2] || 'build';
const localMeta = JSON.parse(await readFile(REF_META, 'utf8'));

if (cmd === 'build') {
  const masters = parseSpec(await readFile(REF_MD, 'utf8'));
  await writeFile(OUT_JS, render(masters, localMeta));
  console.log(`생성: ${Object.keys(masters).length}개 마스터 → src/core/schema/master/spec.generated.js`);
} else if (cmd === 'check') {
  const g = await fetchGist();
  const same = g.revision === localMeta.latest_revision;
  console.log(same ? `변경 없음 (리비전 ${g.revision})` : `변경 있음: 스냅샷 ${localMeta.latest_revision} → gist ${g.revision} (${g.revisionAt}). diff 로 내용을 확인하세요.`);
  process.exitCode = same ? 0 : 2;
} else if (cmd === 'diff' || cmd === 'apply') {
  const g = await fetchGist();
  const local = parseSpec(await readFile(REF_MD, 'utf8'));
  const remote = parseSpec(g.md);
  const d = diffMasters(local, remote);
  console.log(d.length ? d.join('\n') : '표 내용 동일');
  if (cmd === 'apply') {
    const meta = { ...localMeta, fetched_at: new Date().toISOString().slice(0, 10), gist_updated_at: g.updatedAt, latest_revision: g.revision, latest_revision_at: g.revisionAt };
    await writeFile(REF_MD, g.md);
    await writeFile(REF_META, JSON.stringify(meta, null, 2) + '\n');
    await writeFile(OUT_JS, render(remote, meta));
    console.log('스냅샷·SNAPSHOT.json·spec.generated.js 갱신 완료');
  }
} else {
  console.error('사용법: build | check | diff | apply'); process.exitCode = 1;
}
