import Link from "next/link";
import PageShell, { card, h2, p, linkStyle } from "../components/PageShell";
import { fetchAllVerifications, aggregateEatIn, chainOf, MAJOR_CHAINS, formatJaDate, canonicalPlaceId } from "../../lib/eatin-data";
import { getStoreStats } from "../../lib/stats";
import STORE_SUMMARY from "../../data/generated/store-summary.json";

// ============================================================
// データレポート：コンビニのイートインはどれくらいある？
// サイトに集まった投稿データを毎日自動集計する、このサイトだけの独自コンテンツ。
//
// 【数字の出し方の方針】
// ・冒頭の「掲載店舗数」はトップページの「○店舗のイートイン情報を掲載中」と同じ数字にそろえる
// ・チェーン同士の比較は「利用者が実際に確認した店」だけで行う（全チェーン同じ条件で比べられるのはこれだけ）
// ・推定情報はチェーンによって量が大きく違うため、件数でチェーンを並べない（ローソンが多く見えてしまう）
// ・ローソンだけは、全国の店舗に対する「イートインがあるとみられる割合」を補足で出す
// ・サイトの方針どおり、データの具体的な出どころは書かない（「推定情報」と表現する）
// ============================================================

export const revalidate = 86400; // 1日1回作り直す

export const metadata = {
  title: "コンビニのイートイン設置率レポート｜チェーン別・投稿データで調査｜コンビニイートインマップ",
  description: "コンビニイートインマップに掲載中の店舗と、利用者が実際に訪れて確認した投稿データから、コンビニのイートイン設置率をチェーン別（セブン-イレブン・ファミリーマート・ローソン・ミニストップ）に調べました。毎日自動更新。",
  alternates: { canonical: "https://www.eatin-map.jp/report" },
};

const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

function buildStats(rows) {
  const byPlace = {};
  for (const r of rows) {
    if (!r.placeId || typeof r.hasEatIn !== "boolean") continue;
    // 同じ店の投稿は、以前のIDのものも今のIDのものも1店としてまとめる
    (byPlace[canonicalPlaceId(r.placeId)] ||= []).push(r);
  }

  const stores = Object.values(byPlace).map(vers => {
    const { status, aiOnly } = aggregateEatIn(vers);
    const name = vers.find(v => v.placeName)?.placeName || "";
    const human = vers.filter(v => v.source !== "ai");
    const ai = vers.filter(v => v.source === "ai");
    // 人の投稿だけで判定した結果（AIとの比較用）
    const humanStatus = human.length ? aggregateEatIn(human).status : null;
    const aiStatus = ai.length ? aggregateEatIn(ai).status : null;
    return { status, aiOnly, chain: chainOf(name), humanStatus, aiStatus, hasHuman: human.length > 0 };
  });

  const known = stores.filter(s => s.status !== null);
  const yes = known.filter(s => s.status === true);
  const humanStores = stores.filter(s => s.hasHuman && s.humanStatus !== null);
  const humanYes = humanStores.filter(s => s.humanStatus === true);

  const chains = [...MAJOR_CHAINS, "その他"].map(c => {
    const list = known.filter(s => (MAJOR_CHAINS.includes(s.chain) ? s.chain : "その他") === c);
    const hum = list.filter(s => s.hasHuman && s.humanStatus !== null);
    return {
      chain: c,
      total: list.length,
      yes: list.filter(s => s.status === true).length,
      humanTotal: hum.length,
      humanYes: hum.filter(s => s.humanStatus === true).length,
    };
  }).filter(c => c.total > 0);

  // 人とAIの両方の情報がある店で、判定が一致した割合
  const both = stores.filter(s => s.humanStatus !== null && s.aiStatus !== null);
  const agree = both.filter(s => s.humanStatus === s.aiStatus).length;

  // 席数
  const seatList = rows.filter(r => r.source !== "ai" && typeof r.seats === "number" && r.seats > 0 && r.seats < 200).map(r => r.seats).sort((a, b) => a - b);
  const median = seatList.length ? seatList[Math.floor(seatList.length / 2)] : null;

  // 月別の投稿数（人の投稿のみ）
  const monthly = {};
  for (const r of rows) {
    if (r.source === "ai" || r.detailOnly || !r.createdAt) continue;
    const m = String(r.createdAt).slice(0, 7);
    monthly[m] = (monthly[m] || 0) + 1;
  }

  return {
    totalPosts: rows.filter(r => !r.detailOnly).length,
    humanPosts: rows.filter(r => r.source !== "ai" && !r.detailOnly).length,
    aiPosts: rows.filter(r => r.source === "ai").length,
    storeCount: known.length,
    yesCount: yes.length,
    humanStoreCount: humanStores.length,
    humanYesCount: humanYes.length,
    chains,
    bothCount: both.length,
    agreeCount: agree,
    seatCount: seatList.length,
    seatMedian: median,
    seatMin: seatList[0] ?? null,
    seatMax: seatList[seatList.length - 1] ?? null,
    outletPosts: rows.filter(r => r.source !== "ai" && r.outlet === true).length,
    monthly: Object.entries(monthly).sort(([a], [b]) => a.localeCompare(b)),
  };
}

const th = { fontSize: "12px", fontWeight: 800, color: "#777", textAlign: "left", padding: "8px 6px", borderBottom: "2px solid #eee" };
const td = { fontSize: "13px", color: "#333", padding: "9px 6px", borderBottom: "1px solid #f2f2f2" };

export default async function ReportPage() {
  let s = null;
  try {
    s = buildStats(await fetchAllVerifications());
  } catch {
    s = null;
  }
  const today = formatJaDate(new Date().toISOString());
  // トップページと同じ掲載店舗数（取れなかったときは投稿がある店の数で代用）
  let listed = null;
  try { listed = (await getStoreStats()).count; } catch { listed = null; }
  // ローソン全店のうち、イートインがあるとみられる割合
  const lawsonTotal = STORE_SUMMARY?.counts?.lawson || 0;
  const lawsonEatIn = STORE_SUMMARY?.officialByChain?.lawson || 0;
  const lawsonRate = lawsonTotal >= 1000 && lawsonEatIn > 0 ? pct(lawsonEatIn, lawsonTotal) : null;

  if (!s || s.storeCount === 0) {
    return (
      <PageShell title="コンビニのイートイン設置率レポート" subtitle="投稿データから見るイートインの実態">
        <div style={card}><p style={{ ...p, margin: 0 }}>現在データを集計中です。しばらくしてから再度ご覧ください。</p></div>
      </PageShell>
    );
  }

  const shownListed = listed ?? s.storeCount;
  const estimated = Math.max(0, shownListed - s.humanStoreCount);
  const chainRows = s.chains.filter(c => c.humanTotal > 0);
  const humanRate = pct(s.humanYesCount, s.humanStoreCount);
  const maxMonthly = Math.max(...s.monthly.map(([, n]) => n), 1);
  const majorRows = s.chains.filter(c => c.chain !== "その他" && c.humanTotal >= 10);
  const bestHuman = [...majorRows].sort((a, b) => pct(b.humanYes, b.humanTotal) - pct(a.humanYes, a.humanTotal))[0];

  return (
    <PageShell
      title="コンビニのイートイン設置率レポート"
      subtitle="サイトに集まった投稿データで「座れるコンビニ」の実態を調べました"
      meta={`データ更新日：${today}（毎日自動更新）｜調査・執筆：コンビニイートインマップ運営`}
    >
      <div style={card}>
        <h2 style={h2}>この記事の結論</h2>
        <ul style={{ ...p, paddingLeft: 20, listStyleType: "disc", margin: 0 }}>
          <li>当サイトでイートイン情報を掲載しているのは<strong>{shownListed.toLocaleString()}店舗</strong>。このうち利用者が実際に訪れて確認したのは<strong>{s.humanStoreCount.toLocaleString()}店</strong>、残りの{estimated.toLocaleString()}店は推定情報です。</li>
          <li>利用者が確認した{s.humanStoreCount.toLocaleString()}店のうち、イートインがあったのは<strong>{s.humanYesCount.toLocaleString()}店（{humanRate}%）</strong>。{humanRate < 50 ? "都市部の駅前では、半分以上のコンビニに座る場所がありません。" : "都市部の駅前でも、座れない店は少なくありません。"}</li>
          {bestHuman && <li>利用者確認ベースで設置率が最も高かったのは<strong>{bestHuman.chain}（{pct(bestHuman.humanYes, bestHuman.humanTotal)}%）</strong>。ただしどのチェーンにも「ある店」と「ない店」があります。</li>}
          {lawsonRate && <li>ローソンは、全国約{(Math.round(lawsonTotal / 100) * 100).toLocaleString()}店のうち<strong>約{lawsonRate}%</strong>の店にイートインがあるとみられます。</li>}
          {s.seatMedian && <li>席数の投稿があった店の中央値は<strong>約{s.seatMedian}席</strong>。昼どきは満席になりやすい規模感。</li>}
        </ul>
      </div>

      <div style={card}>
        <h2 style={h2}>調査の方法</h2>
        <p style={p}>
          コンビニイートインマップには、利用者が店舗を訪れて「イートインあった／なかった」を投稿する仕組みがあります。
          このレポートでは、これまでに集まった利用者の投稿{s.humanPosts.toLocaleString()}件を店舗ごとにまとめ、チェーン別の設置率を計算しました。
          1つの店舗に複数の投稿がある場合は多数決で判定しています。
        </p>
        <p style={p}>
          サイトでは、まだ投稿がない店舗も推定情報で「たぶんあり（要確認）」などと表示しています。
          ただし推定情報はチェーンによって量や精度に差があるため、<strong>チェーン同士の比較には使わず、利用者が確認した店舗だけで比べています</strong>。
        </p>
        <p style={{ ...p, margin: 0 }}>
          利用者が確認した店舗は東京・大阪のオフィス街を中心とした都市部に偏っており、全国のコンビニ全体を代表する数字ではない点にご注意ください。
        </p>
      </div>

      <div style={card}>
        <h2 style={h2}>利用者が確認した店では、イートインがあるのは{humanRate}%</h2>
        <div style={{ display: "flex", height: 26, borderRadius: 8, overflow: "hidden", margin: "6px 0 10px" }}>
          <div style={{ width: `${humanRate}%`, background: "#0077b6", color: "#fff", fontSize: "12px", fontWeight: 800, display: "flex", alignItems: "center", paddingLeft: 8, whiteSpace: "nowrap" }}>あり {humanRate}%</div>
          <div style={{ flex: 1, background: "#ddd", color: "#555", fontSize: "12px", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 8 }}>なし {100 - humanRate}%</div>
        </div>
        <p style={p}>
          利用者が実際に訪れて確認した{s.humanStoreCount.toLocaleString()}店のうち、イートインありは{s.humanYesCount.toLocaleString()}店、なしは{(s.humanStoreCount - s.humanYesCount).toLocaleString()}店でした。
        </p>
        <p style={{ ...p, margin: 0 }}>
          {humanRate < 50 ? <><strong>駅前のコンビニに入っても、座れる店は半分以下</strong>というのが当サイトのデータから見える実態です。</> : <>駅前でも座れない店は少なくありません。</>}
          小型の駅前店やオフィスビル内の店は売り場面積が限られ、イートインを置かない（または撤去した）ケースが多いことが背景にありそうです。
          出かける前にマップで確認しておくと、「座れなかった」を減らせます。
        </p>
      </div>

      <div style={card}>
        <h2 style={h2}>チェーン別のイートイン設置率</h2>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 360 }}>
            <thead>
              <tr>
                <th style={th}>チェーン</th>
                <th style={th}>利用者が確認した店</th>
                <th style={th}>イートインあり</th>
              </tr>
            </thead>
            <tbody>
              {chainRows.map(c => (
                <tr key={c.chain}>
                  <td style={{ ...td, fontWeight: 700 }}>{c.chain}</td>
                  <td style={td}>{c.humanTotal}店</td>
                  <td style={td}>{c.humanYes}店（{pct(c.humanYes, c.humanTotal)}%）</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ ...p, marginTop: 12 }}>
          どのチェーンも、利用者が実際に訪れて確認した店舗だけで計算しています。確認した店舗が少ないチェーンは誤差が大きいため参考程度にご覧ください。
        </p>
        {lawsonRate && (
          <p style={{ ...p, marginTop: 0 }}>
            なお、ローソンについては全国の店舗の情報もあり、全国約{(Math.round(lawsonTotal / 100) * 100).toLocaleString()}店のうち約{(Math.round(lawsonEatIn / 100) * 100).toLocaleString()}店（<strong>約{lawsonRate}%</strong>）にイートインがあるとみられます。
            都市部の駅前に限った上の表の数字とは、対象の店舗が違う点にご注意ください。
          </p>
        )}
        <p style={{ ...p, margin: 0 }}>
          チェーンによって多少の差はあるものの、どのチェーンでも「ある店」と「ない店」が混在しています。
          イートインの有無は本部の方針だけでなく、店舗の広さや立地、オーナーの判断で決まるため、
          <strong>チェーン名で選ぶより、店舗単位で確認するのが確実</strong>です。チェーンごとの傾向は<Link href="/guide/chains" style={linkStyle}>セブン・ファミマ・ローソン イートイン比較</Link>でも解説しています。
        </p>
      </div>

      {s.bothCount >= 10 && (
        <div style={card}>
          <h2 style={h2}>推定情報はどれくらい当たる？</h2>
          <p style={{ ...p, margin: 0 }}>
            推定情報と利用者の投稿の両方がある{s.bothCount}店舗で判定を比べると、一致したのは{s.agreeCount}店（{pct(s.agreeCount, s.bothCount)}%）でした。
            推定は数年前の情報をもとにしていることがあり、イートインを撤去・休止した店では外れやすくなります。
            当サイトが推定の店を「たぶんあり（要確認）」のように区別し、利用者の投稿があればそちらを優先しているのはこのためです。
            推定の店に行ったら、ぜひ実際の状況を投稿してください。
          </p>
        </div>
      )}

      {(s.seatCount >= 5 || s.outletPosts > 0) && (
        <div style={card}>
          <h2 style={h2}>席数とコンセント</h2>
          {s.seatCount >= 5 && (
            <p style={p}>
              席数の投稿があった{s.seatCount}件では、最小{s.seatMin}席〜最大{s.seatMax}席、中央値は約{s.seatMedian}席でした。
              コンビニのイートインは窓際のカウンター数席という店が多く、12時台は満席になりがちです。
              昼どきに確実に座りたいなら、11時台や13時半以降にずらすのがおすすめです。
            </p>
          )}
          <p style={{ ...p, margin: 0 }}>
            コンセントが使えるという投稿は{s.outletPosts}件と、まだ少数です。充電目的なら、マップの🔌フィルターで投稿のある店を探すか、
            <Link href="/guide/work-in-eatin" style={linkStyle}>イートインで作業・充電するときのルール</Link>もあわせて読んでみてください。
          </p>
        </div>
      )}

      {s.monthly.length > 1 && (
        <div style={card}>
          <h2 style={h2}>月別の投稿数（利用者の投稿）</h2>
          {s.monthly.map(([m, n]) => (
            <div key={m} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <div style={{ width: 64, fontSize: "12px", color: "#777" }}>{`${m.slice(0, 4)}年${parseInt(m.slice(5), 10)}月`}</div>
              <div style={{ flex: 1, background: "#f3f3f3", borderRadius: 4 }}>
                <div style={{ width: `${Math.max(2, (n / maxMonthly) * 100)}%`, background: "#e63946", height: 14, borderRadius: 4 }} />
              </div>
              <div style={{ width: 44, fontSize: "12px", color: "#333", textAlign: "right" }}>{n}件</div>
            </div>
          ))}
        </div>
      )}

      <div style={card}>
        <h2 style={h2}>データの使い方と注意点</h2>
        <p style={p}>
          このレポートの数字は、当サイトの利用者が訪れた店舗に偏っており、都市部・オフィス街の比率が高くなっています。
          郊外のロードサイド店は売り場が広くイートインを置く店が多いとされるため、全国平均はこの数字より高い可能性があります。
        </p>
        <p style={{ ...p, margin: 0 }}>
          引用していただく場合は「コンビニイートインマップ調べ」と出典を明記してください。
          近くのイートインがあるコンビニは<Link href="/" style={linkStyle}>マップ</Link>や<Link href="/area" style={linkStyle}>エリア一覧</Link>から探せます。
        </p>
      </div>
    </PageShell>
  );
}
