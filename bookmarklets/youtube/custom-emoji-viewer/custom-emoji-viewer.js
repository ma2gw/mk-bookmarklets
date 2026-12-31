(()=>{
    const SIZE_SUFFIX_REGEX = /=w\d+-h\d+-c-k-nd$/;
    const VIEW_SIZE_PX = "48px";
    const MODAL_ID = "custom-emoji-viewer-modal";

    // すでに開いているモーダルを閉じる
    document.getElementById(MODAL_ID)?.remove();

    const chatDocument = document.querySelector("#chatframe")?.contentDocument;
    const images = [document, chatDocument]
        .filter(Boolean)
        .flatMap(d => [...d.querySelectorAll("#emoji .CATEGORY_TYPE_CUSTOM img, #emoji yt-emoji-picker-upsell-category-renderer img")]);

    if (images.length === 0) {
        alert("絵文字ピッカーを開いてから実行してください。");
        return;
    }

    // [バイト数, 値] の並びをリトルエンディアンのバイト列にする
    const pack = (...fields) => new Uint8Array(
        fields.flatMap(([size, value]) => Array.from({ length: size }, (_, i) => (value >>> (8 * i)) & 0xff))
    );

    const crc32 = data => {
        let crc = 0xffffffff;
        for (const byte of data) {
            crc ^= byte;
            for (let i = 0; i < 8; i++) {
                crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
            }
        }
        return ~crc >>> 0;
    };

    // 画像は圧縮済みなので、無圧縮の ZIP にまとめる
    const createZip = files => {
        const locals = [];
        const centrals = [];
        let offset = 0;
        let centralSize = 0;

        for (const [name, data] of files) {
            const nameBytes = new TextEncoder().encode(name);
            // バージョン, UTF-8 フラグ, 無圧縮, 時刻, 日付, CRC, 圧縮後サイズ, 元サイズ, 名前の長さ, 拡張の長さ
            const common = pack(
                [2, 20], [2, 0x0800], [2, 0], [2, 0], [2, 0x21],
                [4, crc32(data)], [4, data.length], [4, data.length], [2, nameBytes.length], [2, 0]
            );
            locals.push(pack([4, 0x04034b50]), common, nameBytes, data);
            centrals.push(pack([4, 0x02014b50], [2, 20]), common, pack([10, 0], [4, offset]), nameBytes);
            offset += 30 + nameBytes.length + data.length;
            centralSize += 46 + nameBytes.length;
        }

        const end = pack(
            [4, 0x06054b50], [2, 0], [2, 0], [2, files.size], [2, files.size],
            [4, centralSize], [4, offset], [2, 0]
        );
        return new Blob([...locals, ...centrals, end], { type: "application/zip" });
    };

    const modal = document.createElement("dialog");
    modal.id = MODAL_ID;
    modal.style.width = "50vw";
    modal.closedBy = "any"; // モーダルの外側のクリックでも閉じる

    const header = document.createElement("div");
    header.style.cssText = "position: sticky; top: 0; background: Canvas;";
    modal.appendChild(header);

    const buttons = document.createElement("div");
    buttons.style.cssText = "display: flex; justify-content: space-between; margin-bottom: 8px;";
    header.appendChild(buttons);

    const downloadAllButton = document.createElement("button");
    downloadAllButton.textContent = "download all";
    downloadAllButton.addEventListener("click", async () => {
        // sv-SE の日時は "yyyy-mm-dd hh:mm:ss" 形式になる
        const timestamp = new Date().toLocaleString("sv-SE").replace(/[-:]/g, "").replace(" ", "_");

        // 保存先の選択はクリック直後でないと許可されないため、画像の取得より先に行う
        const handle = await showSaveFilePicker({
            suggestedName: `${timestamp}_emoji.zip`,
            types: [{ accept: { "application/zip": [".zip"] } }],
        });

        const files = new Map();
        for (const [i, e] of images.entries()) {
            const response = await fetch(e.src.replace(SIZE_SUFFIX_REGEX, ""));
            const blob = await response.blob();
            const extension = blob.type.split("/")[1];
            const baseName = (e.alt || String(i + 1)).replace(/[\\/:*?"<>|]/g, "_");
            const name = files.has(`${baseName}.${extension}`) ? `${baseName}_${i + 1}` : baseName;
            files.set(`${name}.${extension}`, new Uint8Array(await blob.arrayBuffer()));
        }

        const writable = await handle.createWritable();
        await writable.write(createZip(files));
        await writable.close();
    });
    buttons.appendChild(downloadAllButton);

    const closeButton = document.createElement("button");
    closeButton.textContent = "close";
    closeButton.addEventListener("click", () => modal.close());
    buttons.appendChild(closeButton);

    const textBar = document.createElement("div");
    textBar.style.cssText = "display: flex;";
    header.appendChild(textBar);

    const textBox = document.createElement("input");
    textBox.type = "text";
    textBox.style.cssText = "flex: 1; min-width: 0;";
    textBar.appendChild(textBox);

    const clearButton = document.createElement("button");
    clearButton.textContent = "clear";
    clearButton.addEventListener("click", () => {
        textBox.value = "";
    });
    textBar.appendChild(clearButton);

    const copyButton = document.createElement("button");
    copyButton.textContent = "copy";
    copyButton.addEventListener("click", async event => {
        await navigator.clipboard.writeText(textBox.value);

        // クリック位置に一時的に表示する
        const message = document.createElement("span");
        message.textContent = "copied!";
        message.style.cssText = `position: fixed; left: ${event.clientX}px; top: ${event.clientY}px; padding: 4px 8px; background: #000; color: #fff; pointer-events: none;`;
        modal.appendChild(message);
        setTimeout(() => message.remove(), 1000);
    });
    textBar.appendChild(copyButton);

    images.forEach(e => {
        console.log(e.src);
        const item = document.createElement("div");
        item.style.cssText = "display: inline-flex; flex-direction: column; align-items: center; margin: 4px;";

        const image = document.createElement("img");
        image.src = e.src.replace(SIZE_SUFFIX_REGEX, "");
        image.style.width = VIEW_SIZE_PX;
        image.style.height = VIEW_SIZE_PX;
        item.appendChild(image);

        const label = document.createElement("button");
        label.textContent = e.getAttribute("aria-label");
        label.style.cursor = "pointer";
        label.addEventListener("click", () => {
            // カーソル位置に挿入し、カーソルを挿入した文字列の後ろに移す
            textBox.setRangeText(label.textContent, textBox.selectionStart, textBox.selectionEnd, "end");
        });
        item.appendChild(label);

        modal.appendChild(item);
    });

    document.body.appendChild(modal);
    modal.showModal();
})();