const fs = require("fs");
const path = require("path");
const { minify } = require("terser");

const ROOT = "bookmarklets";

(async () => {
    const builtPaths = new Set();

    for (const file of fs.readdirSync(ROOT, { recursive: true })) {
        if (path.extname(file) !== ".js") continue;

        const inputPath = path.join(ROOT, file);
        const outputPath = path.join(
            path.dirname(inputPath),
            "bookmarklet.txt"
        );

        // 出力名が固定なので、同じフォルダに .js が複数あると上書きになる
        if (builtPaths.has(outputPath)) {
            throw new Error(`同じフォルダに .js が複数あります: ${path.dirname(inputPath)}`);
        }
        builtPaths.add(outputPath);

        const source = fs.readFileSync(inputPath, "utf8");

        const result = await minify(source, {
            compress: false,
            mangle: false,
            format: {
                comments: false
            }
        });

        const bookmarklet = "javascript:" + result.code;

        fs.writeFileSync(outputPath, bookmarklet);

        console.log(`Built: ${inputPath}`);
    }
})();