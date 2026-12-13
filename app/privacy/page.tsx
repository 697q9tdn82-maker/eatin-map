import Link from "next/link";

export default function PrivacyPolicy() {
  return (
    <div style={{ fontFamily: "'Noto Sans JP','Hiragino Sans',sans-serif", position: "fixed", inset: 0, overflowY: "auto", background: "#fff9f9", padding: "0 0 80px" }}>

      {/* ヘッダー */}
      <div style={{ background: "#e63946", padding: "28px 24px 24px" }}>
        <Link href="/" style={{ color: "rgba(255,255,255,0.7)", textDecoration: "none", fontSize: "13px" }}>← マップに戻る</Link>
        <h1 style={{ fontSize: "22px", fontWeight: 900, color: "#fff", margin: "12px 0 4px" }}>プライバシーポリシー</h1>
        <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.7)", margin: 0 }}>最終更新日：2026年12月13日</p>
      </div>

      {/* コンテンツ */}
      <div style={{ maxWidth: 680, margin: "0 auto", padding: "24px 20px" }}>

        <div style={{ background: "#fff", borderRadius: 12, padding: "20px 24px", marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <h2 style={{ fontSize: "15px", fontWeight: 800, color: "#e63946", marginBottom: 10, marginTop: 0 }}>1. 収集する情報</h2>
          <p style={{ fontSize: "14px", color: "#555", margin: "0 0 8px" }}>本アプリは以下の情報を収集します。</p>
          <ul style={{ fontSize: "14px", color: "#555", paddingLeft: 20, margin: 0, lineHeight: 2 }}>
            <li>位置情報（現在地から探す機能を使用した場合）</li>
            <li>投稿内容（イートインの有無・席数・コンセント・Wi-Fi・コメント）</li>
            <li>「助かった」のカウント</li>
            <li>お問い合わせフォームに入力された内容（お名前・メールアドレス・お問い合わせ内容）</li>
            <li>アクセス状況（閲覧ページ・参照元・端末の種類など。個人を特定しない統計情報）</li>
          </ul>
        </div>

        <div style={{ background: "#fff", borderRadius: 12, padding: "20px 24px", marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <h2 style={{ fontSize: "15px", fontWeight: 800, color: "#e63946", marginBottom: 10, marginTop: 0 }}>2. 情報の利用目的</h2>
          <ul style={{ fontSize: "14px", color: "#555", paddingLeft: 20, margin: 0, lineHeight: 2 }}>
            <li>コンビニのイートイン情報をユーザー間で共有するため</li>
            <li>アプリの機能改善・品質向上のため</li>
            <li>お問い合わせへの対応のため</li>
          </ul>
        </div>

        <div style={{ background: "#fff", borderRadius: 12, padding: "20px 24px", marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <h2 style={{ fontSize: "15px", fontWeight: 800, color: "#e63946", marginBottom: 10, marginTop: 0 }}>3. 位置情報について</h2>
          <p style={{ fontSize: "14px", color: "#555", margin: 0, lineHeight: 1.9 }}>位置情報は「現在地から探す」機能にのみ使用します。位置情報はサーバーに保存されません。ブラウザの設定からいつでも位置情報の利用を拒否できます。</p>
        </div>

        <div style={{ background: "#fff", borderRadius: 12, padding: "20px 24px", marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <h2 style={{ fontSize: "15px", fontWeight: 800, color: "#e63946", marginBottom: 10, marginTop: 0 }}>4. 第三者サービスの利用</h2>
          <ul style={{ fontSize: "14px", color: "#555", paddingLeft: 20, margin: "0 0 8px", lineHeight: 2 }}>
            <li>Google Maps Platform（地図表示・駅名検索）</li>
            <li>Firebase（投稿データの保存）</li>
            <li>Vercel Analytics（アクセス解析。Cookieを使わず、個人を特定しない形で閲覧状況を集計します）</li>
            <li>Google AdSense（広告配信）</li>
            <li>A8.netなどのアフィリエイトサービス（広告リンクの成果計測）</li>
          </ul>
          <p style={{ fontSize: "14px", color: "#555", margin: 0 }}>各サービスのプライバシーポリシーが適用されます。</p>
        </div>

        <div style={{ background: "#fff", borderRadius: 12, padding: "20px 24px", marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <h2 style={{ fontSize: "15px", fontWeight: 800, color: "#e63946", marginBottom: 10, marginTop: 0 }}>5. 広告の配信について</h2>
          <p style={{ fontSize: "14px", color: "#555", margin: "0 0 8px", lineHeight: 1.9 }}>当サイトでは第三者配信の広告サービス「Google AdSense」を利用しています。広告配信事業者は、ユーザーの興味に応じた広告を表示するためにCookie（クッキー）を使用することがあります。Cookieにより収集される情報に、氏名・住所・メールアドレス・電話番号は含まれません。</p>
          <p style={{ fontSize: "14px", color: "#555", margin: 0, lineHeight: 1.9 }}>パーソナライズ広告を無効にする方法やGoogle AdSenseの詳細は、<a href="https://policies.google.com/technologies/ads?hl=ja" target="_blank" rel="noopener noreferrer" style={{ color: "#e63946" }}>広告 – ポリシーと規約 – Google</a>をご確認ください。</p>
        </div>

        <div style={{ background: "#fff", borderRadius: 12, padding: "20px 24px", marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <h2 style={{ fontSize: "15px", fontWeight: 800, color: "#e63946", marginBottom: 10, marginTop: 0 }}>6. アフィリエイトプログラムについて</h2>
          <p style={{ fontSize: "14px", color: "#555", margin: "0 0 8px", lineHeight: 1.9 }}>当サイトでは、広告配信サービスや、A8.netなどのアフィリエイトプログラム（成果報酬型広告）を利用する場合があります。当サイト内の広告リンクを経由して商品・サービスの購入やお申し込みが行われた場合、運営者に報酬が支払われることがあります。</p>
          <p style={{ fontSize: "14px", color: "#555", margin: "0 0 8px", lineHeight: 1.9 }}>成果を計測するため、アフィリエイトサービス事業者がCookie（クッキー）を使用することがあります。Cookieにより収集される情報に、氏名・住所・メールアドレス・電話番号は含まれません。Cookieはブラウザの設定から無効にできます。</p>
          <p style={{ fontSize: "14px", color: "#555", margin: 0, lineHeight: 1.9 }}>広告を含む記事には、その旨を記事内に表示しています。紹介している商品・サービスの価格や内容は変わることがあるため、お申し込みの前に各提供事業者の公式サイトでご確認ください。商品・サービスに関するお問い合わせは、各提供事業者へ直接お願いいたします。</p>
        </div>

        <div style={{ background: "#fff", borderRadius: 12, padding: "20px 24px", marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <h2 style={{ fontSize: "15px", fontWeight: 800, color: "#e63946", marginBottom: 10, marginTop: 0 }}>7. 情報の第三者提供</h2>
          <p style={{ fontSize: "14px", color: "#555", margin: 0, lineHeight: 1.9 }}>法令に基づく場合を除き、収集した情報を第三者に提供することはありません。</p>
        </div>

        <div style={{ background: "#fff", borderRadius: 12, padding: "20px 24px", marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <h2 style={{ fontSize: "15px", fontWeight: 800, color: "#e63946", marginBottom: 10, marginTop: 0 }}>8. お問い合わせ</h2>
          <p style={{ fontSize: "14px", color: "#555", margin: 0, lineHeight: 1.9 }}>本ポリシーに関するお問い合わせは、<a href="/contact" style={{ color: "#e63946" }}>お問い合わせフォーム</a>または公式X（@Eatin_map）よりご連絡ください。</p>
        </div>

      </div>
    </div>
  );
}
