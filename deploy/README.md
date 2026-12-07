# AWS Academy EC2 デプロイ手順

Ubuntu EC2 1台で Vite のビルド済み静的アプリを Nginx から HTTPS 配信します。
Node.js はビルド時に使用し、アプリ用の Node.js サービスや API サーバーはありません。
初回セットアップスクリプトが依存関係の導入、ビルド、Nginx の設定、
Let's Encrypt 証明書の取得を行います。

## 作業前の準備

- AWS Academy Learner Lab を開始し、Elastic IP `44.216.79.140` が割り当てられた
  リージョンを使用します。EC2 インスタンスにこの Elastic IP を関連付けます。
- Ubuntu Server 26.04 LTS（64-bit）を使います。インスタンスサイズは授業アカウント
  の制限に従ってください。インスタンス上でビルドするため、メモリは 2 GiB 以上を
  推奨します。セットアップ時に Node.js 22 系と npm 依存関係を導入します。
- セキュリティグループのインバウンドルールは、SSH（22）を自分の IP だけに制限し、
  HTTP（80）と HTTPS（443）を全体に許可します。ポート 3000 は開放しません。
- DuckDNS で `nichinan-travel.duckdns.org` の IP を `44.216.79.140` に設定します。
  セットアップスクリプトは証明書取得前に DNS を確認します。
- Let's Encrypt の更新通知に使うメールアドレスを用意します。

> **データに関する注意:** アプリの個人状態はブラウザーの localStorage に保存されます。
> サーバーへの同期やバックアップはありません。既存の `/opt/nichinan-travel/.data` と
> `.env` は更新時に削除されませんが、現在の静的アプリはこれらを使用しません。

## 初回デプロイ

Windows PowerShell から EC2 へ接続します（鍵ファイル名を置き換えてください）。

```powershell
ssh -i "$HOME\Downloads\<key-file>.pem" ubuntu@44.216.79.140
```

EC2 の SSH セッションで Git が使えることを確認します。

```bash
git --version
```

Git がインストールされていない場合は、先に次を実行します。

```bash
sudo apt update
sudo apt install -y git
```

Git がインストール済みの場合、事前の `sudo apt update` は不要です。
セットアップスクリプトが必要なパッケージの導入時に更新します。

リポジトリを取得し、必要に応じてファイルを確認・修正します。

```bash
git clone https://github.com/riri1113/pbl.git ~/nichinan-travel
cd ~/nichinan-travel
nano deploy/setup.sh
nano deploy/README.md
```

`update.sh` も修正する場合は `nano deploy/update.sh` を実行します。
README の編集はセットアップの実行には必須ではありません。nano では
`Ctrl+O`、`Enter` で保存し、`Ctrl+X` で終了します。
EC2 上で Git 管理ファイルを修正すると、後の `git pull --ff-only` で
変更が競合する場合があります。

修正を保存したら、セットアップを実行します。

```bash
sudo bash deploy/setup.sh
```

入力を求められたら Let's Encrypt 用メールアドレスを入力します（`sudo EMAIL="your@example.com" bash deploy/setup.sh` のように環境変数で事前指定することもできます）。
DNS が指定の Elastic IP に向いていることを確認してから、アプリのインストール／ビルド、
Nginx 設定、HTTPS 証明書の取得を行います。完了後、
<https://nichinan-travel.duckdns.org> を開いて確認します。

以前の設定で `server.ts` が見つからず 502 が発生した場合も、修正済みの
`deploy` ファイルを取得したうえで上記のセットアップを再実行してください。
旧 `nichinan-travel.service` が存在する場合は停止・無効化されます。

## アプリの更新

変更を GitHub へ push したあと、EC2 の SSH セッションで次の 1 行を実行します。

```bash
cd ~/nichinan-travel && git pull --ff-only && sudo bash deploy/update.sh
```

更新スクリプトはソースを `/opt/nichinan-travel` に同期し、npm 依存関係の導入、
フロントエンドの再ビルドを行います。Nginx の再起動は不要です。`.data/` と `.env` は同期の
削除対象から除外されるため、サーバー上の既存データや設定は保持されます。

## 運用・動作確認

```bash
sudo systemctl status nginx --no-pager
sudo journalctl -u nginx -n 100 --no-pager
curl -fsS -o /dev/null -w '%{http_code}\n' https://nichinan-travel.duckdns.org/
```

HTTP ステータス `200` が返れば正常です。インスタンスが稼働し、
HTTP ポート 80 に到達できる間は、Certbot の systemd タイマーが証明書を自動更新します。
Learner Lab のセッション終了時にインスタンスが停止するとサイトも停止します。
Lab 再開後、Elastic IP の関連付けが維持されていることを確認してください。