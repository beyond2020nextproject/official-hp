# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript and enable type-aware lint rules. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
# 会員ログインのローカル開発

会員ログイン v1 は開発時に `demo-beyond-login` の Firebase エミュレーターへ接続します。実Firebaseへ接続する設定は、このリポジトリに含めません。

```bash
npm ci
npm run emulators
```

別のターミナルで `npm run dev` を実行し、表示されたローカルURLの `/#/login` を開きます。会員資格のテストデータはエミュレーターの Firestore `memberStatusByEmail/{小文字メール}` に `{ active: true }` を作成します。確認メール・再設定メールのリンクはエミュレーターのコンソールまたはログで確認できます。エミュレーター停止時にテストデータは失われます。

`npm run test:rules` は会員資格の読取権限をエミュレーターで検証します。旧会員ページのソースは後で移行できるように残していますが、公開アプリからは読み込みません。旧URLは新しいログイン・会員ページへ移動します。旧会員名簿JSONと会員画像は公開ビルドとリポジトリの現在の作業ツリーから外し、ローカルの非公開フォルダへ退避しています。過去のGit履歴には残るため、公開済みデータの扱いは別途確認が必要です。

GitHub Actionsの公開ビルドには、Repository Secretsの `VITE_FIREBASE_API_KEY`、`VITE_FIREBASE_AUTH_DOMAIN`、`VITE_FIREBASE_PROJECT_ID`、`VITE_FIREBASE_APP_ID` が必要です。対象Webアプリの `VITE_FIREBASE_AUTH_DOMAIN` は `beyond-official-hp01.firebaseapp.com`、`VITE_FIREBASE_PROJECT_ID` は `beyond-official-hp01`、`VITE_FIREBASE_APP_ID` は `1:813540256573:web:ddf05c39621cca5345b354` です。APIキーはFirebase Consoleの同じWebアプリの設定から取得します。これらが欠けるか対象アプリと一致しなければ `npm run build:release` は失敗し、公開は進みません。`VITE_OBOG_WEBSITE_USER_KEY` と `VITE_OBOG_WEBSITE_PASSWORD_KEY` は公開ビルドへ渡しません。Viteの `VITE_*` 値は公開JSに含まれるため、Firebase Web設定とmicroCMS APIキーにはサービス側の適切な権限制限が必要です。Firebase用の4つのRepository Secretsは2026-12-11に登録し、再読込後に名称を確認しました。値はGitHubで再表示できないため、公開ジョブと実サイトでの確認が残っています。

本番設定を行う前に、既存Firebaseアカウント・Firestoreの会員資格・公開ルールを照合してください。このリポジトリの `firestore.rules` は v1 の最小ローカル検証用で、既存Firebaseプロジェクトへそのまま公開すると他の機能の権限を変えます。
