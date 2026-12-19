# GEAR-INATOR（ギアネイター）🎸🎛️

頭の中で思い浮かべた**ギターやエフェクター**を、魔人が質問だけでズバリ当てる Web アプリケーションです。

- **ライブデモ (Cloudflare Workers)**: https://gear-inator.s1f102503015.workers.dev

## 特徴

- **圧倒的な収録数（270機種以上）**
  - エレキギター（Fender / Gibson / PRS / Ibanez / Yamaha / 国産名機 / ハイエンド / ヘッドレス / 多弦 / ビザール）、アコースティック、クラシック、特殊ギターまで網羅
  - オーバードライブ / ディストーション / ファズ / ブースター / ディレイ / リバーブ / モジュレーション / ワウ / ピッチ / コンプ / EQ / ユーティリティ / マルチ＆アンププロファイラーまで完全網羅
- **本格的なベイズ推論 × 情報エントロピーエンジン**
  - 5択回答（「はい / たぶんはい / わからない / たぶんいいえ / いいえ」）の曖昧さ・勘違いにも強いソフト尤度ベイズ更新
  - 毎ターン期待情報利得（Expected Information Gain）が最大となる最適な質問を動的選定
  - 「魔人の思考をのぞく」インスペクターで、ベイズ事後確率と情報エントロピー（bits）をリアルタイム可視化
- **Supabase クラウド集合知データベース**
  - 当てられなかった新機種をユーザーが登録すると Supabase に共有され、世界中のプレイヤーとデータベースが育つ
  - 正解セッションの回答傾向をベイズ平滑化でオンライン学習し、使うほど推論精度が向上
- **SNSシェア機能**
  - X（Twitter）ワンタップシェアボタン
  - 1200×630 OGPサイズのリザルトカード画像（PNG）をクライアント側 Canvas で即時生成＆保存
- **収録機材図鑑**
  - ブランド・カテゴリ・ギタリスト名での検索＆魔人に当てられた機材のコレクション解放機能

## 技術スタック

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 + Lucide Icons
- **Backend / DB**: Supabase (PostgreSQL + Row Level Security + Global Stats View)
- **Hosting**: Cloudflare Workers (Static Assets)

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
```
