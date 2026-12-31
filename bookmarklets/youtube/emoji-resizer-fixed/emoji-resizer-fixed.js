(()=>{
    const RESIZED_SIZE_PX = 48;
    const ORIGINAL_SIZE_PX = 24;
    const STATE_ID = "emoji-resizer-fixed-state";

    const chatDocument = document.querySelector("#chatframe")?.contentDocument;
    const images = [document, chatDocument]
        .filter(Boolean)
        .flatMap(d => [...d.querySelectorAll("#emoji img")]);

    if (images.length === 0) {
        return;
    }

    const state = document.getElementById(STATE_ID);
    const currentSize = state ? ORIGINAL_SIZE_PX : RESIZED_SIZE_PX;

    if (state) {
        state.remove();
    } else {
        const e = document.createElement("div");
        e.id = STATE_ID;
        e.hidden = true;
        document.body.appendChild(e);
    }

    images.forEach(e => {
        e.style.width = currentSize + "px";
        e.style.height = currentSize + "px";

        const largeSrc = e.src.replace(/w\d+-h\d+/, `w${RESIZED_SIZE_PX}-h${RESIZED_SIZE_PX}`);
        if (!state && e.src !== largeSrc) {
            e.src = largeSrc;
        }
    });
})();