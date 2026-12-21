# GEAR-INATOR（ギアネイター / AMP-9000）🎸🎛️

頭の中で思い浮かべた**ギターやエフェクター**を、喋るヴィンテージ真空管ギターアンプ AI「AMP-9000」が質問だけでズバリ特定する Web アプリケーションです。

## 特徴

<!-- catalog:start -->
- **全 578 機種収録（ギター 247 / エフェクター 331）**
<!-- catalog:end -->
  - 図鑑で `MIJ` と検索すると、Fender Made in Japan の12機種を表示します。ブランド発祥国とは別に製造国を確認し、ブリッジ、指板、スイッチなどから仕様を絞ります。
  - エレキギター（Fender / Gibson / Squier / Epiphone / PRS / Ibanez / Yamaha / 国産名機 / ハイエンド / ヘッドレス / 多弦 / ビザール）、アコースティック、クラシック、特殊ギターまで網羅
  - 日本の現場でよく使われる定番エフェクター（BOSS / ZOOM / KORG / Vemuram / Limetone Audio / Vivie / KarDiaN / Leqtique / Xotic / Strymon / DigiTech / MXR / EHX / Line 6 / Neural DSP / Kemper 等）を網羅
- **強化ベイズ推論 × Cloudflare Workers AI ハイブリッドエンジン**
  - ギターまたはエフェクターを選び、5段階で回答。情報利得と答えやすさ、実測の「わからない」率から次の質問を選びます。
  - 候補が絞られたら上位3機種の違いを優先し、通常対戦では最大3回まで推理します。
  - 通常対戦で特定できなかった場合は、利用可能なら任意で Workers AI または Gemini に追加推理を依頼できます。追加推理の結果は通常の勝敗を変えません。
  - 追加推理では最大4問の追加質問でモデルを絞り込みます。シリーズだけでは区別できない場合は、特定を保留して登録フォームを表示します。
  - 追加推理で正解した未収録機材は端末へ保存し、Supabase 設定時はクラウドにも登録します。登録失敗時は同じページから再試行できます。
- **Supabase クラウド集合知データベース**
  - プレイ戦績・Liveトレンド・実測 `unknown` 率・動的人気度ブーストを自動同期（`absolute` / `hard` の客観特徴は誤投票から保護）
- **演出・SNSシェア・収録機材図鑑**
  - Web Audio API によるフットスイッチ音＆的中時ギターコード音
  - X（Twitter）ワンタップシェア（アクセス中URLを動的取得）＆ 1200×630 PNGリザルトカード生成
  - 収録機材図鑑での検索＆発見コレクション機能

## 技術スタック

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 + Lucide Icons
- **Worker / AI**: Cloudflare Workers (Static Assets + Workers AI / optional Gemini API)
- **Database**: Supabase (PostgreSQL + Row Level Security + Atomic RPC)

## ローカル開発

CI と同じ Node.js 24 を推奨します。Supabase の設定は任意です。Vite 単体では Worker の API は起動しません。

```bash
npm ci
cp .env.example .env.local
# .env.local に Supabase URL と Publishable Key を設定
npm run dev
```

## 検証

```bash
npm run build              # アプリ・Worker・検証コードの型チェックと本番ビルド
npm test                   # 画面とゲーム進行の回帰テスト（外部通信はモック）
npm run verify-engine      # カテゴリ別の全機種と、条件を変えたサンプル検証
npm run verify-engine -- --mixed  # 全機種混合の検証も追加
npm run update-catalog     # 機材追加後にこのファイルの収録数を更新
```

理想回答は機材データから生成します。実際のプレイヤーの正答率を示す数値ではありません。
カテゴリ別では3回以内の全件正解、初回95%以上、平均12.5問以下を回帰テストの基準にしています。
追加のサンプル検証は不明回答、誤回答、曖昧回答、収録外、人気度・不明率補正を対象にしています。
収録外の場合は対象機材を除いて推理し、初回推理前に収録外と判定できた件数を記録します。

## デプロイ（Cloudflare Workers）

```bash
npm run build
npx wrangler deploy
# （任意）さらに高精度な Gemini 2.5 Flash を使う場合：
# npx wrangler secret put GEMINI_API_KEY
```
