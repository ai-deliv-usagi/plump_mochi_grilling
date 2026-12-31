# プクプク餅焼き

元日の朝、縁側の七輪で餅を焼く3Dブラウザゲーム。ふくらんだ餅を破裂する前にタップして取り、積み上げたタワーの高さを競う。

遊ぶ: https://ai-deliv-usagi.github.io/plump_mochi_grilling/

## ルール

- 制限時間はない。終わるのはコンロが爆発したときだけ
- 同時に焼く餅は2個から最大6個まで増え、焼ける速さも上がり続ける。上手くても1分前後で爆発する調整
- 破裂直前の、赤く震えている餅を取ると「ギリ！」。続けるほど次の餅が大きくなる
- 途中で1回だけ「大餅」が降ってくる
- 破裂するたびにコンロが壊れ、最後は爆発する。最初の1回だけは「セーフ！」で壊れない（爆発は4回目の破裂）
- 結果画面では「グラグラさせる」で餅タワーを揺らして崩せる（端末の傾き、ドラッグ、マウス）。スコアは変わらない

## 動かし方

ビルドは不要。ファイルを分けて読み込むので、`docs/index.html` を直接開いても動かない。簡易サーバーで開く。

```sh
python3 -m http.server 8000 -d docs
# または
npx serve docs
```

ブラウザで表示されたアドレス（Pythonなら http://localhost:8000 ）を開く。Three.js r128 と Google Fonts をCDNから読むので、ネット接続が必要。

`main` の `docs/` がGitHub Pagesで公開される。`main` にマージすると、少し待って公開ページに反映される。

## フォルダ構成

```
docs/               公開するファイル一式
  index.html        画面の骨組み
  images/           高さ比べの絵（SVG）
  css/style.css     文字、ボタン、結果パネルの見た目
  js/
    main.js         入口。操作とループをつなぐ
    core/           どこからでも使う土台
      config.js       難易度などの調整用の数字
      state.js        ゲームの状態
      renderer.js     Three.jsの準備と、物を作る共通部品
      utils.js        計算や保存の小物
    game/           ルールと餅の動き
      session.js      開始から結果までの流れ、毎フレームの更新
      grill.js        普通の餅（置く、焼ける、取る、破裂）
      boss.js         途中で1回出る大餅
      tower.js        餅タワー（スコア）とみかん
      lives.js        破裂のダメージと大爆発
      mochi.js        餅1個の見た目
      wobble.js       結果画面でタワーを揺らして崩す遊び
      compare.js      「柴犬を超えた」などの高さ比べ
    scene/          背景と演出
      sky.js          空、日の出、富士山、光
      garden.js       木、鳥居、縁側、門松
      konro.js        コンロの形、火、壊れ方
      effects.js      かけら、炎、煙、湯気
      camera.js       カメラの構図
    ui/             画面の文字と音
      picture.js      高さ比べの絵をタワーの横に立たせる
      hud.js          スコア、コンロの状態、結果、Xシェア
      audio.js        効果音
```

## 直したいときに見るファイル

| やりたいこと | ファイル |
|---|---|
| 難易度、比較相手、シェアURLを変える | `docs/js/core/config.js` |
| 説明文やボタンの文言を変える | `docs/index.html`、`docs/js/ui/hud.js` |
| 色や文字の大きさを変える | `docs/css/style.css` |
| 高さ比べの相手を足す | `docs/js/core/config.js` の `THINGS` と、`docs/images/` の絵 |
| 高さ比べの言い回しを変える | `docs/js/game/compare.js` |
| 揺れ方や崩れやすさを変える | `docs/js/game/wobble.js` |
| 音を変える | `docs/js/ui/audio.js` と、`tone()` を呼んでいる場所 |
| 焼け方や「ギリ！」の判定を変える | `docs/js/game/grill.js` |
| 大餅のフェイントや膨らみ方を変える | `docs/js/game/boss.js` |
