import { unstable_cache } from "next/cache";
import { DETAIL_COMMENT, isDetailOnly } from "./store-core";
// 以前の店舗ID（Google）→ 今の店舗ID の対応表（scripts/build-legacy-map.mjs が作る）
import LEGACY_IDS from "../data/legacy-place-ids.json";

// ============================================================
// Firestoreの投稿（verifications）を読む共通部品（サーバー側専用）
//
// エリアページ・データレポート・トップページで使います。
// REST APIで読み取り（読み取りはFirestoreルールで公開しているので秘密情報は不要）。
// ============================================================

// Firebaseの公開設定（lib/firebase.js と同じ。クライアントにも公開されている値なので秘密ではない）
const FIREBASE_PROJECT_ID = "eatin-map-ee417";
const FIREBASE_API_KEY = "AIzaSyB5eSZLCsrCCuUKXdmKwZyUxqlNbPBpZoI";
const RUN_QUERY_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents:runQuery?key=${FIREBASE_API_KEY}`;

// FirestoreのREST形式（{stringValue: "..."} など）を普通のオブジェクトに変換
function parseFields(fields) {
  const out = {};
  for (const [k, f] of Object.entries(fields || {})) {
    if ("stringValue" in f) out[k] = f.stringValue;
    else if ("booleanValue" in f) out[k] = f.booleanValue;
    else if ("integerValue" in f) out[k] = parseInt(f.integerValue, 10);
    else if ("doubleValue" in f) out[k] = f.doubleValue;
    else if ("timestampValue" in f) out[k] = f.timestampValue;
    else if ("nullValue" in f) out[k] = null;
  }
  return out;
}

async function runQuery(structuredQuery, revalidate) {
  const res = await fetch(RUN_QUERY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ structuredQuery }),
    next: { revalidate },
  });
  if (!res.ok) throw new Error(`Firestore runQuery failed: ${res.status}`);
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : [])
    .map(r => (r.document?.fields ? parseFields(r.document.fields) : null))
    .filter(Boolean);
}

// 以前の投稿は Google の店舗ID、今の投稿は店舗マスタの店舗ID（例: "seven:006379"）にひもづいている。
// 同じ店の投稿を1つにまとめるため、以前のIDを今のIDに読み替える（対応がなければそのまま）
export function canonicalPlaceId(placeId) {
  return LEGACY_IDS[placeId] || placeId;
}

// 指定した店舗の投稿をまとめて取得 → { 店舗ID: [投稿, ...] }
//   stores: [{ place_id, legacy_ids? }]  ← legacy_ids は以前のID（その店の昔の投稿も一緒に読む）
export async function fetchVerificationsForStores(stores) {
  const owner = {}; // 問い合わせに使うID → 店舗ID
  for (const s of stores) {
    owner[s.place_id] = s.place_id;
    for (const old of s.legacy_ids || []) owner[old] = s.place_id;
  }
  const ids = Object.keys(owner);
  const byStore = {};
  // Firestoreの"in"検索は一度に30件まで
  for (let i = 0; i < ids.length; i += 30) {
    const chunk = ids.slice(i, i + 30);
    try {
      const rows = await runQuery({
        from: [{ collectionId: "verifications" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "placeId" },
            op: "IN",
            value: { arrayValue: { values: chunk.map(id => ({ stringValue: id })) } },
          },
        },
      }, 3600); // 投稿の反映は1時間ごと
      for (const v of rows) {
        const storeId = owner[v.placeId];
        if (!storeId) continue;
        (byStore[storeId] ||= []).push(v);
      }
    } catch {
      // 失敗したチャンクはスキップ（リスト自体は表示する）
    }
  }
  return byStore;
}

// 全投稿を取得（データレポート用）。1日1回だけ取得してキャッシュ
export const fetchAllVerifications = unstable_cache(
  async () => {
    const rows = await runQuery({
      from: [{ collectionId: "verifications" }],
      select: {
        fields: ["placeId", "placeName", "hasEatIn", "source", "outlet", "wifi", "seats", "comment", "createdAt"].map(f => ({ fieldPath: f })),
      },
    }, 86400);
    // コメント本文は集計に使わないので、「くわしい情報だけの投稿か」の印に置き換える
    return rows.map(({ comment, ...r }) => (comment === DETAIL_COMMENT ? { ...r, detailOnly: true } : r));
  },
  ["all-verifications-v2"],
  { revalidate: 86400 }
);

// ---- 投稿からイートイン有無を多数決で判定（EatInFinderのaggregateEatInと同じルール） ----
// 人の投稿があれば人の投稿だけで判定し、AI推定は人の投稿がない店にだけ使う
export function aggregateEatIn(allVers) {
  const vers = (allVers || []).filter(v => !v.detailOnly && !isDetailOnly(v)); // くわしい情報だけの投稿は票に数えない
  if (!vers || vers.length === 0) return { status: null, aiOnly: false };
  const human = vers.filter(v => v.source !== "ai");
  const use = human.length > 0 ? human : vers;
  const yes = use.filter(v => v.hasEatIn === true).length;
  const no = use.filter(v => v.hasEatIn === false).length;
  let status = null;
  if (yes > no) status = true;
  else if (no > yes) status = false;
  else {
    const sorted = [...use].sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
    status = sorted[sorted.length - 1]?.hasEatIn ?? null;
  }
  return { status, aiOnly: human.length === 0 };
}

// 定型文・AI推定コメントを除いた、人の「生の声」を1件返す
export function pickComment(vers) {
  const boring = new Set(["イートインあり", "イートインなし", DETAIL_COMMENT, ""]);
  const human = (vers || [])
    .filter(v => v.source !== "ai" && v.comment && !boring.has(v.comment.trim()) && !v.comment.startsWith("🤖"))
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  return human[0]?.comment?.slice(0, 80) || null;
}

// 店名からチェーン名を判定
const CHAINS = [
  ["セブン-イレブン", /セブン/],
  ["ファミリーマート", /ファミリーマート|ファミマ/],
  ["ローソン", /ローソン|LAWSON/i],
  ["ミニストップ", /ミニストップ/],
  ["デイリーヤマザキ", /デイリー|ヤマザキ/],
  ["NewDays", /NewDays|ニューデイズ/i],
  ["セイコーマート", /セイコーマート/],
  ["ポプラ", /ポプラ/],
];
export const MAJOR_CHAINS = ["セブン-イレブン", "ファミリーマート", "ローソン", "ミニストップ"];

export function chainOf(name) {
  for (const [label, re] of CHAINS) if (re.test(name || "")) return label;
  return "その他";
}

// 1店舗分の投稿をまとめて表示用データにする
export function summarizeStore(vers) {
  const { status, aiOnly } = aggregateEatIn(vers);
  const sorted = [...(vers || [])].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  return {
    hasEatIn: status,
    aiOnly,
    outlet: (vers || []).some(v => v.outlet === true),
    wifi: (vers || []).some(v => v.wifi === true),
    seats: sorted.find(v => v.seats != null)?.seats ?? null,
    humanCount: (vers || []).filter(v => v.source !== "ai" && !isDetailOnly(v)).length,
    lastPostedAt: sorted[0]?.createdAt || null,
    comment: pickComment(vers),
  };
}

// "2026-07-12T05:11:22Z" → "2026年7月12日"
export function formatJaDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const j = new Date(d.getTime() + 9 * 3600 * 1000); // 日本時間
  return `${j.getUTCFullYear()}年${j.getUTCMonth() + 1}月${j.getUTCDate()}日`;
}
