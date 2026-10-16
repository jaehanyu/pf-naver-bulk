// 소재 요약: 표의 한 줄(캠페인·광고그룹·소재)에 "어떤 소재가 걸려 있는지" 를 ID 대신 글로 보여 주기 위한 재료.
//  - 광고그룹 줄: 그 그룹의 소재 수와 제목(파워링크) 또는 상품명(쇼핑) 몇 개
//  - 캠페인 줄: 광고그룹 수와 소재 수
//  - 소재 줄: 제목과 설명(파워링크), 노출 상품명과 원래 상품명(쇼핑)
// 삭제된 소재는 세지 않는다. 색인은 스냅샷마다 한 번만 만든다.

export const CREATIVE_PREVIEW = 2; // 광고그룹 줄에 보여 줄 소재 이름 수

const cache = new WeakMap();

function index(snapshot) {
  let ix = cache.get(snapshot);
  if (ix) return ix;
  const byGroup = new Map();
  const push = (gid, c) => { if (!byGroup.has(gid)) byGroup.set(gid, []); byGroup.get(gid).push(c); };
  for (const a of snapshot.ads.values()) {
    if (a.delTm) continue;
    push(a.adgroupId, { kind: 'powerlink', id: a.adId, title: a.subject, detail: a.description, on: a.onOff !== '1' });
  }
  for (const a of snapshot.shoppingAds.values()) {
    if (a.delTm) continue;
    push(a.adgroupId, { kind: 'shopping', id: a.adId, title: a.adProductName || a.productName, detail: a.productName, on: a.onOff !== '1' });
  }
  const byCampaign = new Map();
  for (const g of snapshot.adgroups.values()) {
    if (g.delTm) continue;
    const c = byCampaign.get(g.campaignId) ?? { groups: 0, ads: 0, adsOn: 0 };
    const list = byGroup.get(g.adgroupId) ?? [];
    c.groups += 1; c.ads += list.length; c.adsOn += list.filter((x) => x.on).length;
    byCampaign.set(g.campaignId, c);
  }
  ix = { byGroup, byCampaign };
  cache.set(snapshot, ix);
  return ix;
}

// row 는 actions.js 의 TARGETS / TAG_TARGETS 가 만드는 줄 ({ id, adgroupId?, campaignId, name, detail })
export function rowKind(row) {
  if (row.adgroupId && row.id === row.adgroupId) return 'adgroup';
  if (!row.adgroupId && row.id === row.campaignId) return 'campaign';
  return 'creative';
}

export function creativesOfGroup(snapshot, adgroupId) {
  if (!snapshot) return [];
  return index(snapshot).byGroup.get(adgroupId) ?? [];
}

// 표 한 칸에 들어갈 요약
//  adgroup  → { kind, count, on, titles:[…최대 CREATIVE_PREVIEW], more, all:[…] }
//  campaign → { kind, groups, ads, adsOn }
//  creative → { kind, title, detail }
export function creativeSummary(snapshot, row) {
  const kind = rowKind(row);
  if (kind === 'adgroup') {
    const list = creativesOfGroup(snapshot, row.id);
    // 같은 제목은 하나로 합치고 "×2" 를 붙인다 (설명만 다른 소재가 흔함)
    const uniq = new Map();
    for (const x of list) uniq.set(x.title, (uniq.get(x.title) ?? 0) + 1);
    const labels = [...uniq].map(([t, n]) => (n > 1 ? `${t} ×${n}` : t));
    const titles = labels.slice(0, CREATIVE_PREVIEW);
    return { kind, count: list.length, on: list.filter((x) => x.on).length, titles, more: labels.length - titles.length, all: list.map((x) => x.title) };
  }
  if (kind === 'campaign') {
    const c = snapshot ? index(snapshot).byCampaign.get(row.id) : null;
    return { kind, groups: c?.groups ?? 0, ads: c?.ads ?? 0, adsOn: c?.adsOn ?? 0 };
  }
  return { kind, title: row.name ?? '', detail: row.detail && row.detail !== row.name ? row.detail : '' };
}
