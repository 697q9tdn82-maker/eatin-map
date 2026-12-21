// ============================================================
// 全国の駅名と位置の一覧（data/station-master.json）を作るスクリプト
// 駅が増えたとき・データの年度を上げるときだけ、手で実行すればOKです。
//
//   node scripts/build-station-master.mjs
//
// 元データ: 国土数値情報（鉄道データ N02・2024年版）（国土交通省）／ CC BY 4.0
//   ※ 使うときは「国土数値情報（鉄道データ）（国土交通省）を加工して作成」の表記が必要
//     （サイトでは利用規約のページに載せています。消さないこと）
//   JSONに整形したもの: https://github.com/antfu/mlit-json
// ============================================================

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { distanceMeters } from "../lib/store-core.js";

const SOURCE = "https://raw.githubusercontent.com/antfu/mlit-json/8e19627dc5db492ea4a3d9fd8501d5ccb862ef28/data/stations.json";
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "station-master.json");
const SAME_STATION = 800; // 同じ名前でこの距離（m）以内なら、路線が違っても1つの駅とみなす

const res = await fetch(SOURCE);
if (!res.ok) { console.error(`駅データを取得できませんでした（HTTP ${res.status}）`); process.exit(1); }
const rows = await res.json();

// 路線ごとに分かれている同じ駅を1つにまとめる（位置は各路線の平均）
const groups = new Map(); // 駅名 → [{ points }]
for (const r of rows) {
  const name = String(r.name || "").normalize("NFKC").replace(/\(.*\)$/, "").trim(); // 「神代(鍋島邸前)」の副駅名は省く
  if (!name || !Number.isFinite(r.lat) || !Number.isFinite(r.lng)) continue;
  if (!groups.has(name)) groups.set(name, []);
  const list = groups.get(name);
  const hits = list.filter(g => g.points.some(p => distanceMeters(p.lat, p.lng, r.lat, r.lng) <= SAME_STATION));
  const merged = { points: [...hits.flatMap(g => g.points), { lat: r.lat, lng: r.lng }] };
  groups.set(name, [...list.filter(g => !hits.includes(g)), merged]);
}
const stations = [];
for (const [name, list] of groups) {
  for (const { points } of list) {
    const uniq = [...new Map(points.map(p => [`${p.lat},${p.lng}`, p])).values()];
    const avg = k => Math.round(uniq.reduce((a, p) => a + p[k], 0) / uniq.length * 1e5) / 1e5;
    stations.push([name, avg("lat"), avg("lng")]);
  }
}
stations.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
if (stations.length < 8000) { console.error(`駅が${stations.length}件しかありません。取得失敗とみなして保存しません`); process.exit(1); }

fs.writeFileSync(OUT, `{"source":"国土数値情報（鉄道データ N02・2024年版）（国土交通省）を加工して作成","license":"CC BY 4.0","stations":[\n${stations.map(s => JSON.stringify(s)).join(",\n")}\n]}\n`);
console.log(`駅 ${stations.length}件を保存しました`);
