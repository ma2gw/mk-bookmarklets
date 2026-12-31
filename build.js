const fs = require("fs");
const path = require("path");
const { minify } = require("terser");

const TARGETS = [
    "youtube/emoji-resizer-fixed/emoji-resizer-fixed.js",
];

(async () => {
    for (const target of TARGETS) {
        const inputPath = path.resolve(target);
        const outputPath = path.join(
            path.dirname(inputPath),
            "bookmarklet.txt"
        );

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

        console.log(`Built: ${target}`);
    }
})();