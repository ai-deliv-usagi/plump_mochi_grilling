# プクプク餅焼き

元日の朝、縁側の七輪で餅を焼く3Dブラウザゲーム。ふくらんだ餅を破裂する前にタップして取り、積み上げたタワーの高さを競う。

遊ぶ: https://ai-deliv-usagi.github.io/plump_mochi_grilling/

## ルール

- 制限時間は60秒。同時に焼く餅は2個から始まり、最大4個まで増える
- 破裂直前の、赤く震えている餅を取ると「ギリ！」。続けるほど次の餅が大きくなる
- 残り10秒で「大餅」が1個だけ降ってくる。取っても破裂してもそこで終わり
- 破裂するたびにコンロが壊れ、3回で爆発して終わる。最初の1回だけは「セーフ！」で壊れない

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
      boss.js         締めの大餅
      tower.js        餅タワー（スコア）とみかん
      lives.js        破裂のダメージと大爆発
      mochi.js        餅1個の見た目
    scene/          背景と演出
      sky.js          空、日の出、富士山、光
      garden.js       木、鳥居、縁側、門松
      konro.js        コンロの形、火、壊れ方
      effects.js      かけら、炎、煙、湯気
      camera.js       カメラの構図
    ui/             画面の文字と音
      hud.js          スコア、残り時間、結果、Xシェア
      audio.js        効果音
```

## 直したいときに見るファイル

| やりたいこと | ファイル |
|---|---|
| 難易度、制限時間、比較相手、シェアURLを変える | `docs/js/core/config.js` |
| 説明文やボタンの文言を変える | `docs/index.html`、`docs/js/ui/hud.js` |
| 色や文字の大きさを変える | `docs/css/style.css` |
| 音を変える | `docs/js/ui/audio.js` と、`tone()` を呼んでいる場所 |
| 焼け方や「ギリ！」の判定を変える | `docs/js/game/grill.js` |
| 大餅のフェイントや膨らみ方を変える | `docs/js/game/boss.js` |
