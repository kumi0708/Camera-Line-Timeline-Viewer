# Camera Line Timeline Viewer

## English

Camera Line Timeline Viewer is a web browser app that captures a webcam stream, extracts the center vertical and horizontal 1-pixel lines every frame, and stacks those lines over time as full-screen timeline artwork.

### Interface

The UI is built around the timeline artwork itself, gallery-style:

- The vertical and horizontal timelines render edge-to-edge as the main view. A `Both / Vert / Horiz` switch in the transport bar shows either both slices stacked, or either one full-screen
- The camera feed sits in a small picture-in-picture panel that can be minimized with `−`
- Everything else (camera device, capture mode, diff thresholds, scan line settings) lives in a `Settings` drawer that slides in from the left, so it never covers the camera PiP
- A floating transport bar at the bottom holds the primary actions; `Start Camera`/`Stop Camera` and `Capture`/`Pause` swap in place depending on state, with a pulsing dot while capturing

### Features

- Start and stop webcam preview with `getUserMedia()`
- Select the camera device to use
- The camera preview is mirrored left-right (like a mirror/selfie view), and the underlying capture buffer is mirrored the same way, so the timelines match what you see in the preview
- Draw a guide line on the camera preview at the exact position currently being sampled
- Start and pause timeline capture, with `Normal` and `Diff` (change-detection) capture modes and independent save thresholds for the vertical/horizontal lines
- Vertical center line timeline, appended from left to right
- Horizontal center line timeline, appended from top to bottom
- Either scan line can be `Fixed` at center or set to `Random`, drifting slowly on its own independently of the other, with a configurable speed (1-800 px/s)
- Clear timeline canvases
- Save the current preview and timelines as one PNG image

### Files

- `index.html` - app markup
- `styles.css` - dark, gallery-style UI
- `script.js` - camera, canvas, capture, scan line motion, clear, and save logic
- `server.js` - local static file server
- `start-app.bat` - Windows startup script

### Usage

Open the app through a local web server, then press `Start Camera`.
After the browser grants camera access, open `Settings` to pick the `Camera` device if needed, then use `Capture` on the transport bar to start recording the timelines.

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

- Browser camera preview is displayed, mirrored, in the PiP panel
- The center vertical line is sampled every frame and shown as a horizontal timeline
- The center horizontal line is sampled every frame and shown as a vertical timeline
- `Pause` stops timeline updates
- `Clear` clears timeline images
- `Save` downloads the current result as PNG
- `Settings` opens a drawer from the left with camera, capture mode, and scan line controls
- Setting a scan line to `Random` makes it drift on its own at the configured speed
- `Both / Vert / Horiz` switches which timeline(s) fill the screen

## 日本語

Camera Line Timeline Viewer は、Web カメラ映像から毎フレーム中央の縦 1 ピクセル線と横 1 ピクセル線を取り出し、時間方向に積み重ねて全画面のタイムライン作品として表示するブラウザアプリです。

### 画面構成

タイムライン作品そのものを主役にした、ギャラリー風の構成です。

- 縦・横のタイムラインが画面いっぱいに描画されるのがメインビュー。トランスポートバーの `Both / Vert / Horiz` で、両方を並べて表示するか、どちらか一方を全画面表示するかを切り替えられます
- カメラ映像は右下の小さなピクチャーインピクチャー(PiP)パネルに表示され、`−` で最小化できます
- それ以外の設定(カメラデバイス・キャプチャモード・差分しきい値・スキャンライン設定)はすべて左からスライドインする `Settings` ドロワーにまとめてあり、カメラPiPを隠しません
- 画面下部のフローティングなトランスポートバーに主要操作を配置。`Start Camera`/`Stop Camera`、`Capture`/`Pause` は状態に応じて入れ替わり、キャプチャ中はドットが点滅します

### 機能

- `getUserMedia()` による Web カメラプレビューの開始と停止
- 使用するカメラデバイスの選択
- カメラプレビューは鏡のように左右反転して表示され、実際にキャプチャされる元データも同じ向きにミラーリングされるため、タイムラインの内容はプレビューに映る見た目と一致します
- カメラプレビュー上に、現在サンプリングしている正確な位置を示すガイド線を表示
- タイムライン取得の開始と一時停止。`Normal` / `Diff`(変化検出)のキャプチャモードと、縦・横それぞれ独立した差分保存しきい値
- 中央の縦線を左から右へ積み重ねるタイムライン表示
- 中央の横線を上から下へ積み重ねるタイムライン表示
- 縦・横それぞれのスキャンラインを `Fixed`(中央固定)または `Random`(ゆっくりランダムに移動)に独立して設定可能。移動速度も調整可能(1〜800 px/秒)
- タイムラインキャンバスのクリア
- 現在のプレビューとタイムラインを 1 枚の PNG 画像として保存

### ファイル

- `index.html` - アプリの HTML
- `styles.css` - ダークなギャラリー風 UI スタイル
- `script.js` - カメラ、キャンバス、取得、スキャンラインの動き、クリア、保存の処理
- `server.js` - ローカル静的ファイルサーバー
- `start-app.bat` - Windows 用起動スクリプト

### 使い方

ローカル Web サーバー経由でアプリを開き、`Start Camera` を押します。
ブラウザでカメラアクセスを許可した後、必要であれば `Settings` を開いて `Camera` セレクターでデバイスを切り替え、トランスポートバーの `Capture` でタイムラインの記録を開始します。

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

- ブラウザにカメラプレビューがミラー表示された状態でPiPパネルに表示される
- 中央の縦線が毎フレーム取得され、横方向のタイムラインとして表示される
- 中央の横線が毎フレーム取得され、縦方向のタイムラインとして表示される
- `Pause` でタイムライン更新が停止する
- `Clear` でタイムライン画像が消去される
- `Save` で現在の結果が PNG としてダウンロードされる
- `Settings` を押すと左からドロワーが開き、カメラ・キャプチャモード・スキャンラインの設定ができる
- スキャンラインを `Random` にすると、設定した速度で自動的にゆっくり動く
- `Both / Vert / Horiz` でどのタイムラインを全画面表示するか切り替えられる
