/* Opens the student's own copy of the EHE book at a page. The file stays in this browser. */
(() => {
  "use strict";
  const root = document.getElementById("reader");
  if (!root) return;
  const base = new URL("../assets/vendor/pdfjs/", location.href).href, TOTAL = +root.dataset.pages;
  const store = (mode, f) => new Promise((ok, no) => {
    const r = indexedDB.open("ehe-book", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("f");
    r.onerror = () => no(r.error);
    r.onsuccess = () => { const t = r.result.transaction("f", mode), q = f(t.objectStore("f")); t.oncomplete = () => { ok(q.result); r.result.close(); }; t.onerror = t.onabort = () => no(t.error); };
  });
  const want = () => Math.max(1, Math.min(TOTAL, +(new URLSearchParams(location.hash.slice(1)).get("p")) || 1));
  let doc = null, job = 0, task = null;

  const ask = msg => {
    const p = want();
    root.innerHTML = `<div class="drop"><p><b>${location.hash.includes("p=") ? `You want page ${p}.` : "Choose your copy of the book."}</b> ${msg || "Choose your EHE v2 PDF once. After that, every link opens at the right page."}</p><p><label class="md-button md-button--primary">Choose the PDF<input type="file" accept="application/pdf,.pdf" hidden></label></p><p>The file stays in this browser. It is not uploaded.</p></div>`;
    const d = root.firstChild, inp = d.querySelector("input");
    d.querySelector("label").tabIndex = 0;
    d.querySelector("label").onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inp.click(); } };
    inp.onchange = () => inp.files[0] && take(inp.files[0]);
    d.ondragover = e => { e.preventDefault(); d.classList.add("over"); };
    d.ondragleave = () => d.classList.remove("over");
    d.ondrop = e => { e.preventDefault(); if (e.dataTransfer.files[0]) take(e.dataTransfer.files[0]); };
  };
  const take = async file => {
    let kept = true;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); await store("readwrite", s => s.put(file, "pdf")); } catch (e) { kept = false; }
    open(file, kept ? "" : "Your browser could not keep the file, so it will ask again next time.");
  };
  const open = async (file, note) => {
    root.innerHTML = '<p role="status">Opening the book…</p>';
    try {
      const lib = await import(base + "pdf.min.mjs");
      lib.GlobalWorkerOptions.workerSrc = base + "pdf.worker.min.mjs";
      const head = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
      const tr = new lib.PDFDataRangeTransport(file.size, head);
      tr.requestDataRange = (a, b) => file.slice(a, b).arrayBuffer().then(x => tr.onDataRange(a, new Uint8Array(x)));
      doc = await lib.getDocument({ range: tr, disableAutoFetch: true, disableStream: true, rangeChunkSize: 262144 }).promise;
    } catch (e) { return ask("This file could not be opened as a PDF. Please choose another one."); }
    root.innerHTML = `<div class="bar"><button type="button" class="md-button" data-d="-1">Previous</button><label>Page <input type="number" min="1" max="${doc.numPages}"> of ${doc.numPages}</label><button type="button" class="md-button" data-d="1">Next</button><button type="button" class="md-button" data-x>Use another file</button></div><p class="note"></p><canvas role="img"></canvas>`;
    root.querySelector(".note").textContent = [note, doc.numPages !== TOTAL ? `This file has ${doc.numPages} pages. The links on this site are made for the edition with ${TOTAL} pages, so the page may be different.` : ""].join(" ").trim();
    root.querySelectorAll("[data-d]").forEach(b => { b.onclick = () => { location.hash = "p=" + Math.max(1, Math.min(doc.numPages, want() + +b.dataset.d)); }; });
    root.querySelector("input").onchange = e => { location.hash = "p=" + e.target.value; };
    root.querySelector("[data-x]").onclick = async () => { await store("readwrite", s => s.delete("pdf")).catch(() => {}); doc = null; ask(); };
    show();
  };
  const show = async () => {
    if (!doc) return;
    const n = Math.min(want(), doc.numPages), id = ++job, c = root.querySelector("canvas");
    root.querySelector("input").value = n; document.title = `EHE book, page ${n}`;
    const page = await doc.getPage(n); if (id !== job) return;
    if (task) { task.cancel(); await task.promise.catch(() => {}); if (id !== job) return; }
    const w = Math.min(root.clientWidth, 900) * Math.min(devicePixelRatio || 1, 2), v = page.getViewport({ scale: w / page.getViewport({ scale: 1 }).width });
    c.width = v.width; c.height = v.height; c.setAttribute("aria-label", `Page ${n} of the EHE book`);
    task = page.render({ canvasContext: c.getContext("2d"), viewport: v });
    await task.promise.catch(() => {});
    if (id === job) root.scrollIntoView({ block: "start" });
  };
  addEventListener("hashchange", () => doc ? show() : ask());
  document.addEventListener("keydown", e => { if (!doc || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === "ArrowRight" || e.key === "ArrowLeft") location.hash = "p=" + Math.max(1, Math.min(doc.numPages, want() + (e.key === "ArrowRight" ? 1 : -1))); });
  store("readonly", s => s.get("pdf")).then(f => f ? open(f) : ask()).catch(() => ask());
})();
