# Camera Line Timeline Viewer

## English

Camera Line Timeline Viewer is a web browser app that captures a webcam stream, extracts the center vertical and horizontal 1-pixel lines every frame, and stacks those lines over time as timeline images.

### Features

- Start and stop webcam preview with `getUserMedia()`
- Select the camera device to use
- Draw center vertical and horizontal guide lines on the camera preview
- Start and pause timeline capture
- Vertical center line timeline, appended from left to right
- Horizontal center line timeline, appended from top to bottom
- Clear timeline canvases
- Save the current preview and timelines as one PNG image

### Files

- `index.html` - app markup
- `styles.css` - simple analysis-tool style UI
- `script.js` - camera, canvas, capture, clear, and save logic
- `server.js` - local static file server
- `start-app.bat` - Windows startup script

### Usage

Open the app through a local web server, then press `Start Camera`.
After the browser grants camera access, use the `Camera` selector to switch devices.

The easiest way on Windows is to double-click:

```text
start-app.bat
```

Then open:

```text
http://127.0.0.1:5173/
```

Alternatively, run the Node server manually from this directory:

```powershell
node server.js
```

Then open:

```text
http://127.0.0.1:5173/
```

Camera access requires a secure browser context. `localhost` and `127.0.0.1` are accepted by modern browsers.

### Completion Criteria

- Browser camera preview is displayed
- The center vertical line is sampled every frame and shown as a horizontal timeline
- The center horizontal line is sampled every frame and shown as a vertical timeline
- `Pause Capture` stops timeline updates
- `Clear` clears timeline images
- `Save Image` downloads the current result as PNG

## 日本語

Camera Line Timeline Viewer は、Web カメラ映像から毎フレーム中央の縦 1 ピクセル線と横 1 ピクセル線を取り出し、時間方向に積み重ねてタイムライン画像として表示するブラウザアプリです。

### 機能

- `getUserMedia()` による Web カメラプレビューの開始と停止
- 使用するカメラデバイスの選択
- カメラプレビュー上に中央の縦線と横線のガイドを表示
- タイムライン取得の開始と一時停止
- 中央の縦線を左から右へ積み重ねるタイムライン表示
- 中央の横線を上から下へ積み重ねるタイムライン表示
- タイムラインキャンバスのクリア
- 現在のプレビューとタイムラインを 1 枚の PNG 画像として保存

### ファイル

- `index.html` - アプリの HTML
- `styles.css` - 解析ツール風のシンプルな UI スタイル
- `script.js` - カメラ、キャンバス、取得、クリア、保存の処理
- `server.js` - ローカル静的ファイルサーバー
- `start-app.bat` - Windows 用起動スクリプト

### 使い方

ローカル Web サーバー経由でアプリを開き、`Start Camera` を押します。
ブラウザでカメラアクセスを許可した後、`Camera` セレクターで使用するデバイスを切り替えられます。

Windows では、次のファイルをダブルクリックするのが簡単です。

```text
start-app.bat
```

その後、ブラウザで次の URL を開きます。

```text
http://127.0.0.1:5173/
```

または、このディレクトリで Node サーバーを手動起動します。

```powershell
node server.js
```

その後、ブラウザで次の URL を開きます。

```text
http://127.0.0.1:5173/
```

カメラアクセスには安全なブラウザコンテキストが必要です。現代的なブラウザでは `localhost` と `127.0.0.1` が許可されます。

### 完了条件

- ブラウザにカメラプレビューが表示される
- 中央の縦線が毎フレーム取得され、横方向のタイムラインとして表示される
- 中央の横線が毎フレーム取得され、縦方向のタイムラインとして表示される
- `Pause Capture` でタイムライン更新が停止する
- `Clear` でタイムライン画像が消去される
- `Save Image` で現在の結果が PNG としてダウンロードされる
