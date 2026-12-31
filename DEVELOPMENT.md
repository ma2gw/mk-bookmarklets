# 開発用 README

## セットアップ

```sh
npm install
```

## 構成

```
bookmarklets/
  <サイト名>/
    <ブックマークレット名>/
      <ブックマークレット名>.js   ソース
      bookmarklet.txt             ビルドで生成される
      readme.md
build.js
```

`.js` は1フォルダに1つだけ置く。複数あるとビルドがエラーになる。

## ビルド

`bookmarklets/` 内の `.js` から、同じフォルダに `bookmarklet.txt` を生成する。

```sh
node build.js                   # すべて
node build.js <名前>            # 1つだけ (拡張子なしのファイル名)
node build.js <名前> --debug    # console.debug() を含める
```

`console.debug()` は、`--debug` を付けないと除外される。`--debug` でビルドした後は、コミット前に付けずにビルドし直す。

## ブックマークレットの追加

1. `bookmarklets/<サイト名>/<ブックマークレット名>/<ブックマークレット名>.js` を作る
2. `node build.js` を実行する
3. [README.md](README.md) の Index に行を追加する
