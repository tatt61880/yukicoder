# yukicoder で提出したコードのまとめ

tatt61880 が yukicoder に提出して AC したコードを、各問題の最新の AC 提出に絞ってまとめています。一部の問題には解説もあります。

[AC 提出一覧を開く](https://tatt61880.github.io/yukicoder/) ・ [tatt61880 - yukicoder](https://yukicoder.me/users/5112)

## コードと解説の探し方

一覧は初めに問題番号順で表示されます。「提出ID」「言語」「問題番号」「問題タイトル」の列見出しを押すと並べ替えられます。提出IDを選ぶと yukicoder の提出ページに、問題番号か問題タイトルを選ぶとこのサイトの詳細ページに移動します。

公開ページでは、解説のある問題のタイトルに「解説あり」の印が付きます。「解説のある問題のみ表示」で絞り込めます。

たとえば [No.104 国道](https://tatt61880.github.io/yukicoder/?no=104) では、解説と Kuin のコードを続けて読めます。「Copy」でコードをコピーできます。

## ファイルの構成

| ファイル | 役割 |
| --- | --- |
| [index.html](index.html)、[src/main.js](src/main.js)、[css/](css/) | GitHub Pages で一覧と詳細ページを表示します。ページ切り替えと並べ替えは [lib/](lib/) が担当します。 |
| [yukicoder.php](yukicoder.php) | 詳細ページをサーバ側で生成する PHP 版です。`cebe/markdown` を使って解説の Markdown を HTML に変換します。 |
| [md/](md/) | 問題番号ごとの解説を Markdown で書きます。たとえば No.104 は [md/104.md](md/104.md) です。 |
| [submissions/](submissions/) | 問題番号ごとのフォルダに、提出コード、提出ページへのリンク `submission.url`、問題名の `title.txt` を保存します。 |
| [submissions/newestSubmissions.json](submissions/newestSubmissions.json) | 公開ページが読み込む提出一覧です。提出データの更新時に生成します。 |

詳細ページは `submissions/問題番号/main.kn` と、解説があれば `md/問題番号.md` を読み込みます。GitHub Pages では、コードの色分けに [kuin-web](https://github.com/tatt61880/kuin-web/blob/main/src/ace-loader.js) から読み込む Ace Editor を、解説の表示に markdown-it と KaTeX を使います。

## 提出データの更新

Windows で Kuin コンパイラの `kuincl.exe` を使えるようにし、リポジトリのルートで次のコマンドを実行します。

```bat
kuincl.exe -i yukicoder.kn -o yukicoder.exe
yukicoder.exe
```

[yukicoder.kn](yukicoder.kn) は AC 提出の一覧を取得し、問題ごとに保存済みの提出IDと比較します。言語と拡張子の対応は [extensions.csv](extensions.csv) にあります。提出一覧の HTML は `html/` にキャッシュし、集計結果を `submissions/` 内の `newestSubmissions.json`、`times.txt`、`bytes.txt` に書き出します。

**新しい提出を取り込むと、その問題のフォルダを作り直します。** 解説を追加・修正するときは `md/` を編集してください。

## ローカルでの確認と公開

Python 3 を使う場合は、リポジトリのルートで `python -m http.server 8000 --bind 127.0.0.1` を実行し、ブラウザで <http://127.0.0.1:8000/> を開きます。

公開版のヘッダーには、配信用のHTMLを生成した日付を日本時間で表示します。日付にマウスを合わせるかタップすると、時刻も確認できます。ローカル版は `LOCAL` と表示します。

解説の有無を示す一覧は公開時に `md/` のファイル名から生成されるため、リポジトリの `index.html` をそのまま開いた場合は印と絞り込み欄は表示されません。

画面側の検査と自動整形には Node.js を使います。`npm ci` の後に `npm run lint` と `npm test` を実行してください。
`npm run lint:check` はファイルを書き換えずに検査します。GitHub Pages には、整形チェックを含む検査に合格したコミットだけを公開します。

[`make`](Makefile) は `npm run lint` と `npm test` に続いて `yukicoder.exe` を実行し、提出データも更新します。`vendor/` がない場合は、PHP 版で使う `cebe/markdown` も Composer で自動的に導入します。

`main` にプッシュすると [GitHub Actions](.github/workflows/pages-hash.yml) が公開用ファイルを選び、GitHub Pages に公開します。

## 作者欄のロゴ

[X](https://about.x.com/ja/who-we-are/brand-toolkit)、[Bluesky](https://bsky.social/about/support/icons)、[GitHub](https://brand.github.com/foundations/logo) のロゴの権利は各社に帰属します。
