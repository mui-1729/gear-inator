# GEAR-INATOR（ギアネイター / AMP-9000）🎸🎛️

頭の中で思い浮かべた**ギターやエフェクター**を、喋るヴィンテージ真空管ギターアンプ AI「AMP-9000」が質問だけでズバリ特定する Web アプリケーションです。

## 特徴

- **全 350 機種収録（ギター 120 / エフェクター 230）**
  - エレキギター（Fender / Gibson / Squier / Epiphone / PRS / Ibanez / Yamaha / 国産名機 / ハイエンド / ヘッドレス / 多弦 / ビザール）、アコースティック、クラシック、特殊ギターまで網羅
  - 日本の現場でよく使われる定番エフェクター（BOSS / ZOOM / KORG / Vemuram / Limetone Audio / Vivie / KarDiaN / Leqtique / Xotic / Strymon / DigiTech / MXR / EHX / Line 6 / Neural DSP / Kemper 等）を網羅
- **強化ベイズ推論 × Cloudflare Workers AI ハイブリッドエンジン**
  - **序盤1問多択ショートカット**（ギター6択 / エフェクター7択）で「いいえ連打」を解消
  - **条件付き尤度・4段階厳格度・論理包含スキップ**により矛盾・異カテゴリ混入ゼロ
  - **絶対一致度（OOD検知）＆終盤 TOP-3 直接対決モード**を搭載
  - 収録外の疑いを検知した際やリトライ時は **Cloudflare Workers AI（`GEMINI_API_KEY` 設定時は Gemini 2.5 Flash）** へ自動切替し、当たった未収録機材は Supabase へ自動追加（自己増殖DB）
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

```bash
npm install
cp .env.example .env.local
# .env.local に Supabase URL と Publishable Key を設定
npm run dev
```

## 推論エンジン精度検証

```bash
npm run verify-engine
```

## デプロイ（Cloudflare Workers）

```bash
npm run build
npx wrangler deploy
# （任意）さらに高精度な Gemini 2.5 Flash を使う場合：
# npx wrangler secret put GEMINI_API_KEY
```
