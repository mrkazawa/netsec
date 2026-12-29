/* Shared parts of the browser exercises: sort, put in order, step by step, story, terminal, goals */
(function () {
  "use strict";
  const EHE = window.EHE;
  const h = EHE.h;

  const header = EHE.header;

  /* =====================================================================
   * CLASSIFY, data: {title, icon, prompt, buckets:[{id,label,icon,desc}],
   *   items:[{t, b, why}], pass}
   * ===================================================================== */
  EHE.register("classify", function (el, d) {
    const id = el.dataset.id;
    header(el, d.icon || "", d.title || "Sort it out", d.prompt || "Click a card, then click the box it belongs to (or drag it).");
    const pool = h("div", { class: "rg-pool" });
    const bucketsEl = h("div", { class: "rg-buckets", style: { "--cols": Math.min(d.buckets.length, d.cols || 4) } });
    const controls = h("div", { class: "rg-controls" });
    el.append(pool, bucketsEl, controls);
    let selected = null;

    function makeCard(item) {
      const c = h("div", { class: "rg-card", draggable: "true", tabindex: "0", html: item.t });
      c._item = item;
      c.addEventListener("click", () => {
        if (selected === c) { c.classList.remove("sel"); selected = null; return; }
        if (selected) selected.classList.remove("sel");
        selected = c; c.classList.add("sel");
      });
      c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); c.click(); } });
      c.addEventListener("dragstart", (e) => { selected = c; c.classList.add("sel"); e.dataTransfer.setData("text/plain", "x"); });
      return c;
    }
    function moveTo(zone) {
      if (!selected) return;
      selected.classList.remove("sel", "right", "wrong");
      selected.removeAttribute("title");
      zone.appendChild(selected);
      selected = null;
    }
    function dropZone(zone) {
      zone.addEventListener("click", (e) => { if (e.target === zone || e.target.closest(".rg-bucket__head")) moveTo(zone); });
      zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("over"); });
      zone.addEventListener("dragleave", () => zone.classList.remove("over"));
      zone.addEventListener("drop", (e) => { e.preventDefault(); zone.classList.remove("over"); moveTo(zone.querySelector(".rg-bucket__body") || zone); });
    }
    const zones = {};
    d.buckets.forEach((b) => {
      const body = h("div", { class: "rg-bucket__body" });
      const zone = h("div", { class: "rg-bucket" },
        h("div", { class: "rg-bucket__head" }, h("span", { text: (b.icon ? b.icon + " " : "") + b.label }), b.desc ? h("small", { text: b.desc }) : null),
        body);
      zone.addEventListener("click", (e) => { if (!e.target.closest(".rg-card")) moveTo(body); });
      zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("over"); });
      zone.addEventListener("dragleave", () => zone.classList.remove("over"));
      zone.addEventListener("drop", (e) => { e.preventDefault(); zone.classList.remove("over"); moveTo(body); });
      zones[b.id] = body;
      bucketsEl.appendChild(zone);
    });
    pool.addEventListener("click", (e) => { if (e.target === pool) moveTo(pool); });
    pool.addEventListener("dragover", (e) => e.preventDefault());
    pool.addEventListener("drop", (e) => { e.preventDefault(); moveTo(pool); });

    function reset() {
      pool.innerHTML = "";
      Object.values(zones).forEach((z) => (z.innerHTML = ""));
      EHE.shuffle(d.items).forEach((it) => pool.appendChild(makeCard(it)));
      const r = el.querySelector(".rg-result"); if (r) r.remove();
    }
    function check() {
      let ok = 0, placed = 0;
      const wrongs = [];
      for (const [bid, z] of Object.entries(zones)) {
        z.querySelectorAll(".rg-card").forEach((c) => {
          placed++;
          const good = [].concat(c._item.b).includes(bid);
          c.classList.toggle("right", good); c.classList.toggle("wrong", !good);
          if (good) ok++; else wrongs.push(c._item);
          if (c._item.why) c.title = c._item.why;
        });
      }
      const total = d.items.length;
      if (placed < total) { EHE.result(el, false, "Place all " + total + " cards first (" + (total - placed) + " left)."); return; }
      const pass = ok / total >= (d.pass || 0.8);
      const det = wrongs.length ? "<ul>" + wrongs.map((w) => "<li>" + w.t + (w.why ? ", <i>" + w.why + "</i>" : "") + "</li>").join("") + "</ul>" : "";
      const r = EHE.result(el, pass, (pass ? "" : "") + "<b>" + ok + "/" + total + "</b> correct. " + (pass ? "Done." : "Need " + Math.ceil((d.pass || 0.8) * total) + " to clear. Red cards are misplaced, hover them for a hint.") + det);
      if (pass) {
        EHE.complete(id);
      }
    }
    controls.append(
      h("button", { class: "md-button md-button--primary", text: "Check answers", onclick: check }),
      h("button", { class: "md-button", text: "Shuffle & reset", onclick: reset }));
    reset();
  });

  /* =====================================================================
   * ORDER, data: {title, icon, prompt, items:[correct order], notes:[]}
   * ===================================================================== */
  EHE.register("order", function (el, d) {
    const id = el.dataset.id;
    header(el, d.icon || "", d.title || "Put it in order", d.prompt || "Drag the steps (or use ▲▼) into the correct order.");
    const list = h("ol", { class: "rg-order" });
    el.append(list, h("div", { class: "rg-controls" },
      h("button", { class: "md-button md-button--primary", text: "Check order", onclick: check }),
      h("button", { class: "md-button", text: "Shuffle", onclick: reset })));
    let dragEl = null;
    function row(text, idx) {
      const li = h("li", { class: "rg-order__item", draggable: "true" },
        h("span", { class: "rg-order__grip", text: "⠿" }),
        h("span", { class: "rg-order__txt", html: text }),
        h("span", { class: "rg-order__btns" },
          h("button", { text: "▲", title: "Move up", onclick: () => { if (li.previousElementSibling) list.insertBefore(li, li.previousElementSibling); clear(); } }),
          h("button", { text: "▼", title: "Move down", onclick: () => { if (li.nextElementSibling) list.insertBefore(li.nextElementSibling, li); clear(); } })));
      li._idx = idx;
      li.addEventListener("dragstart", () => { dragEl = li; li.classList.add("drag"); });
      li.addEventListener("dragend", () => { li.classList.remove("drag"); clear(); });
      li.addEventListener("dragover", (e) => {
        e.preventDefault();
        if (!dragEl || dragEl === li) return;
        const r = li.getBoundingClientRect();
        list.insertBefore(dragEl, e.clientY < r.top + r.height / 2 ? li : li.nextSibling);
      });
      return li;
    }
    function clear() { list.querySelectorAll("li").forEach((li) => li.classList.remove("right", "wrong")); }
    function reset() {
      list.innerHTML = "";
      let order = EHE.shuffle(d.items.map((t, i) => i));
      if (order.every((v, i) => v === i)) order = order.reverse();
      order.forEach((i) => list.appendChild(row(d.items[i], i)));
      const r = el.querySelector(".rg-result"); if (r) r.remove();
    }
    function check() {
      let ok = 0;
      [...list.children].forEach((li, pos) => {
        const good = li._idx === pos; if (good) ok++;
        li.classList.toggle("right", good); li.classList.toggle("wrong", !good);
      });
      const all = ok === d.items.length;
      const r = EHE.result(el, all, all
        ? "Perfect order!" + (d.notes ? "<ol>" + d.items.map((t, i) => "<li><b>" + t + "</b>" + (d.notes[i] ? ": " + d.notes[i] : "") + "</li>").join("") + "</ol>" : "")
        : "" + ok + "/" + d.items.length + " in the right spot. Green ones are locked in correctly; keep shuffling the red ones.");
      if (all) { EHE.complete(id); }
    }
    reset();
  });

  /* =====================================================================
   * FLOW, animated messages between nodes.
   * data: {title, icon, intro, w, h, nodes:[{id,label,icon,x,y,sub}],
   *   steps:[{from,to,label,color,note,set:{nodeId:sub}, mark:{nodeId:'bad'|'good'|'warn'|''}, drop:true}]}
   * ===================================================================== */
  const SVGNS = "http://www.w3.org/2000/svg";
  function s(tag, attrs, text) {
    const e = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
    if (text != null) e.textContent = text;
    return e;
  }
  EHE.svg = s;
  const COLORS = { blue: "#4d7c98", red: "#d64f38", green: "#4a9973", amber: "#c2921d", purple: "#967087", cyan: "#4d7c98", gray: "#64748b", pink: "#ec4899" };
  EHE.COLORS = COLORS;
  const below = (n, d) => (d.links || []).some(([a, b]) => { const o = a === n.id ? b : b === n.id ? a : null, m = o && d.nodes.find((x) => x.id === o); return m && m.y > n.y + 40 && Math.abs(m.x - n.x) < 60; });

  EHE.register("flow", function (el, d) {
    const id = el.dataset.id;
    header(el, d.icon || "", d.title || "Animated walkthrough", d.intro || "Press Play to watch, or Step through it at your own pace.");
    const W = d.w || 760, H = Math.max(...d.nodes.map((n) => n.y + (n.r || 30) + 44));
    const svg = s("svg", { viewBox: "0 0 " + W + " " + H, class: "rg-flow__svg", role: "img", "aria-label": d.title || "flow" });
    const defs = s("defs");
    defs.innerHTML = '<marker id="arr-' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker>';
    svg.appendChild(defs);
    const linkLayer = s("g"), nodeLayer = s("g"), pktLayer = s("g");
    svg.append(linkLayer, nodeLayer, pktLayer);
    const nodes = {};
    (d.links || []).forEach(([a, b]) => {
      const A = d.nodes.find((n) => n.id === a), B = d.nodes.find((n) => n.id === b);
      linkLayer.appendChild(s("line", { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: "rg-flow__link" }));
    });
    d.nodes.forEach((n) => {
      const beside = below(n, d) && n.x < W - 130; // a line leaves downwards: keep the name clear of it
      const g = s("g", { class: "rg-flow__node", transform: "translate(" + n.x + "," + n.y + ")" });
      g.append(s("circle", { r: n.r || 30, class: "rg-flow__disc" }),
        EHE.icon(n.icon, (n.r || 30) * 1.45),
        s("text", beside ? { class: "rg-flow__label", x: 38, y: -2 } : { class: "rg-flow__label", y: (n.r || 30) + 18, "text-anchor": "middle" }, n.label));
      const sub = s("text", beside ? { class: "rg-flow__sub", x: 38, y: 14 } : { class: "rg-flow__sub", y: (n.r || 30) + 34, "text-anchor": "middle" }, n.sub || "");
      g.appendChild(sub);
      nodes[n.id] = { n, g, sub };
      nodeLayer.appendChild(g);
    });
    const caption = h("div", { class: "rg-flow__cap", html: d.start || "Ready." });
    const counter = h("span", { class: "rg-flow__count" });
    const playBtn = h("button", { class: "md-button md-button--primary", text: "Play" });
    const stepBtn = h("button", { class: "md-button", text: "Step" });
    const resetBtn = h("button", { class: "md-button", text: "↺ Reset" });
    const speed = h("select", { class: "rg-select", title: "speed" },
      h("option", { value: "1.6", text: "slow" }), h("option", { value: "1", text: "normal", selected: true }), h("option", { value: "0.5", text: "fast" }));
    let variant = null;
    const tabs = d.variants ? h("div", { class: "rg-tabs" }) : null;
    el.append(tabs || "", h("div", { class: "rg-flow" }, svg), caption, h("div", { class: "rg-controls" }, playBtn, stepBtn, resetBtn, speed, counter));

    let i = 0, busy = false, playing = false;
    const steps = () => (variant ? variant.steps : d.steps);

    function applyState(st) {
      if (st.set) for (const [k, v] of Object.entries(st.set)) nodes[k].sub.textContent = v;
      if (st.mark) for (const [k, v] of Object.entries(st.mark)) {
        nodes[k].g.classList.remove("bad", "good", "warn");
        if (v) nodes[k].g.classList.add(v);
      }
    }
    function resetAll() {
      playing = false; i = 0; pktLayer.innerHTML = "";
      playBtn.textContent = "Play";
      Object.values(nodes).forEach((o) => { o.sub.textContent = o.n.sub || ""; o.g.classList.remove("bad", "good", "warn"); o.g.style.opacity = variant && (variant.off || []).includes(o.n.id) ? 0.25 : 1; });
      caption.innerHTML = (variant && variant.start) || d.start || "Ready.";
      counter.textContent = "0/" + steps().length;
    }
    function animatePacket(st) {
      return new Promise((resolve) => {
        const A = nodes[st.from].n, B = nodes[st.to].n;
        const color = COLORS[st.color] || st.color || COLORS.blue;
        const g = s("g", { class: "rg-pkt" });
        const label = st.label || "";
        const w = Math.max(34, label.length * 7.2 + 16);
        g.append(s("rect", { x: -w / 2, y: -13, width: w, height: 26, rx: 13, fill: color }),
          s("text", { y: 5, "text-anchor": "middle", class: "rg-pkt__txt" }, label));
        pktLayer.appendChild(g);
        const trail = s("line", { x1: A.x, y1: A.y, x2: A.x, y2: A.y, stroke: color, class: "rg-flow__trail" + (st.dashed ? " dashed" : "") });
        pktLayer.insertBefore(trail, g);
        const dur = 1100 * parseFloat(speed.value);
        const t0 = performance.now();
        const stopAt = st.drop ? 0.55 : 1;
        (function tick(now) {
          let t = Math.min(1, (now - t0) / dur);
          const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const k = e * stopAt;
          const x = A.x + (B.x - A.x) * k, y = A.y + (B.y - A.y) * k;
          g.setAttribute("transform", "translate(" + x + "," + (y - 0) + ")");
          trail.setAttribute("x2", x); trail.setAttribute("y2", y);
          if (t < 1) requestAnimationFrame(tick);
          else {
            if (st.drop) { g.classList.add("dropped"); g.appendChild(s("text", { y: -18, "text-anchor": "middle", class: "rg-pkt__x" }, "✗ blocked")); }
            setTimeout(() => { g.classList.add("fade"); trail.classList.add("fade"); }, 350 * parseFloat(speed.value));
            setTimeout(() => { g.remove(); }, 900 * parseFloat(speed.value));
            resolve();
          }
        })(t0);
      });
    }
    async function step() {
      if (busy) return;
      const list = steps();
      if (i >= list.length) { if (!playing) resetAll(); return; }
      busy = true;
      const st = list[i++];
      counter.textContent = i + "/" + list.length;
      caption.innerHTML = '<span class="rg-flow__n">' + i + "</span> " + (st.note || st.label || "");
      if (st.from && st.to && st.from !== st.to) await animatePacket(st);
      applyState(st);
      busy = false;
      if (i >= list.length) {
        playing = false; playBtn.textContent = "Replay";
        if (d.xp !== 0) EHE.complete(id + (variant ? "-" + variant.key : ""));
      }
    }
    async function play() {
      if (playing) { playing = false; playBtn.textContent = "Play"; return; }
      if (i >= steps().length) resetAll();
      playing = true; playBtn.textContent = "Pause";
      while (playing && i < steps().length) {
        await step();
        await EHE.sleep(900 * parseFloat(speed.value));
      }
    }
    playBtn.onclick = play; stepBtn.onclick = () => { playing = false; playBtn.textContent = "Play"; step(); }; resetBtn.onclick = resetAll;
    if (d.variants) {
      d.variants.forEach((v, k) => {
        v.key = v.key || "v" + k;
        const b = h("button", { class: "rg-tab" + (k === 0 ? " on" : ""), text: v.name });
        b.onclick = () => { tabs.querySelectorAll(".rg-tab").forEach((x) => x.classList.remove("on")); b.classList.add("on"); variant = v; resetAll(); };
        tabs.appendChild(b);
      });
      variant = d.variants[0];
    }
    resetAll();
  });

  /* =====================================================================
   * SCENARIO, branching story.
   * data: {title, intro, start, meter:"Security", nodes:{id:{who, text, choices:[{t,next,score,fb}], end:'win'|'lose'|'meh'}}}
   * ===================================================================== */
  EHE.register("scenario", function (el, d) {
    const id = el.dataset.id;
    header(el, d.icon || "", d.title || "", d.intro);
    const meterName = d.meter || "Security posture";
    const box = h("div", { class: "rg-scn" });
    el.appendChild(box);
    let score, log;
    function start() { score = 50; log = []; show(d.start); }
    function meter() {
      return h("div", { class: "rg-meter" }, h("span", { text: meterName }),
        h("div", { class: "rg-meter__bar" }, h("span", { style: { width: Math.max(0, Math.min(100, score)) + "%", background: score >= 60 ? "#4a9973" : score >= 35 ? "#c2921d" : "#d64f38" } })),
        h("b", { text: Math.max(0, Math.min(100, score)) }));
    }
    function show(key, fb) {
      const n = d.nodes[key];
      box.innerHTML = "";
      box.appendChild(meter());
      if (fb) box.appendChild(h("div", { class: "rg-scn__fb " + (fb.score >= 0 ? "ok" : "bad"), html: (fb.score > 0 ? "" : fb.score < 0 ? "" : "") + fb.fb }));
      box.appendChild(h("div", { class: "rg-scn__msg" }, n.who ? h("div", { class: "rg-scn__who", text: n.who }) : null, h("div", { html: n.text })));
      if (n.end) {
        const good = n.end === "win" || (n.end !== "lose" && score >= 60);
        box.appendChild(h("div", { class: "rg-end " + (good ? "win" : "lose") },
          h("div", { class: "rg-end__big", text: good ? "✓ Done well (" + meterName + ": " + score + ")" : "✗ Not yet (" + meterName + ": " + score + ")" }),
          log.length ? h("ol", { class: "rg-scn__log" }, log.map((l) => h("li", { html: l }))) : null));
        if (good) { EHE.complete(id); }
        box.appendChild(h("button", { class: "md-button", text: "↺ Play again", onclick: start }));
        return;
      }
      const ch = h("div", { class: "rg-scn__choices" });
      n.choices.forEach((c) => ch.appendChild(h("button", {
        class: "rg-opt", html: c.t, onclick: () => {
          score += c.score || 0;
          log.push(c.t.replace(/<[^>]+>/g, "") + ' <span class="' + ((c.score || 0) >= 0 ? "ok" : "bad") + '">(' + ((c.score || 0) >= 0 ? "+" : "") + (c.score || 0) + ")</span>");
          show(c.next, c.fb ? c : null);
        }
      })));
      box.appendChild(ch);
    }
    start();
  });

  /* =====================================================================
   * TERMINAL, reusable fake shell
   * ===================================================================== */
  class Terminal {
    constructor(container, opts) {
      this.opts = opts;
      this.commands = opts.commands || {};
      this.history = []; this.hi = 0;
      this.out = h("div", { class: "rg-term__out" });
      this.input = h("input", { class: "rg-term__in", spellcheck: "false", autocomplete: "off", autocapitalize: "off", "aria-label": "terminal input" });
      this.promptEl = h("span", { class: "rg-term__prompt", text: opts.prompt || "$ " });
      this.el = h("div", { class: "rg-term" },
        h("div", { class: "rg-term__bar" }, h("i"), h("i"), h("i"), h("span", { text: opts.title || "terminal" })),
        this.out, h("div", { class: "rg-term__line" }, this.promptEl, this.input));
      container.appendChild(this.el);
      this.el.addEventListener("click", (e) => { if (!window.getSelection().toString()) this.input.focus({ preventScroll: true }); });
      this.input.addEventListener("keydown", (e) => this.key(e));
      if (opts.banner) this.print(opts.banner, "dim");
    }
    setPrompt(p) { this.promptEl.textContent = p; }
    print(text, cls) {
      const line = h("div", { class: "rg-term__row" + (cls ? " " + cls : "") });
      line.textContent = text;
      this.out.appendChild(line); this.scroll(); return line;
    }
    html(markup, cls) {
      const line = h("div", { class: "rg-term__row" + (cls ? " " + cls : ""), html: markup });
      this.out.appendChild(line); this.scroll(); return line;
    }
    scroll() { this.out.scrollTop = this.out.scrollHeight; }
    async slow(lines, delay) {
      this.input.disabled = true;
      for (const l of lines) {
        if (typeof l === "string") this.print(l); else this.html(l.html, l.cls);
        await EHE.sleep(delay || 120);
      }
      this.input.disabled = false; this.input.focus({ preventScroll: true });
    }
    clear() { this.out.innerHTML = ""; }
    async run(raw) {
      const line = raw.trim();
      this.print((this.promptEl.textContent) + raw, "cmd");
      if (!line) return;
      this.history.push(line); this.hi = this.history.length;
      const parts = line.match(/"[^"]*"|'[^']*'|\S+/g).map((p) => p.replace(/^["']|["']$/g, ""));
      const name = parts[0];
      if (name === "clear") return this.clear();
      if (name === "help") {
        const cmds = Object.entries(this.commands).filter(([k, v]) => !v.hidden);
        this.print("Available commands:", "ok");
        cmds.forEach(([k, v]) => this.print("  " + k.padEnd(12) + (v.help || "")));
        this.print("  clear       clear the screen");
        return;
      }
      const c = this.commands[name];
      if (!c) {
        if (this.opts.onUnknown) return this.opts.onUnknown(parts, this);
        return this.print(name + ": command not found (type 'help')", "err");
      }
      try { await c.run(parts.slice(1), this, line); } catch (err) { this.print("error: " + err.message, "err"); }
    }
    key(e) {
      if (e.key === "Enter") { const v = this.input.value; this.input.value = ""; this.run(v); }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (this.hi > 0) this.input.value = this.history[--this.hi]; }
      else if (e.key === "ArrowDown") { e.preventDefault(); if (this.hi < this.history.length - 1) this.input.value = this.history[++this.hi]; else { this.hi = this.history.length; this.input.value = ""; } }
      else if (e.key === "Tab") {
        e.preventDefault();
        const v = this.input.value;
        const m = Object.keys(this.commands).concat(["help", "clear"]).filter((k) => k.startsWith(v));
        if (m.length === 1) this.input.value = m[0] + " ";
        else if (m.length > 1) this.print(m.join("  "), "dim");
      }
    }
    type(cmd) { this.input.value = cmd; this.input.focus({ preventScroll: true }); }
  }
  EHE.Terminal = Terminal;

  /* Helper: "Goals" checklist used by simulations */
  EHE.objectives = function (el, list, onAll) {
    const box = h("div", { class: "rg-obj" }, h("div", { class: "rg-obj__title", text: "Goals" }));
    const items = {};
    list.forEach((o) => { items[o.id] = h("div", { class: "rg-obj__item", html: "<span>☐</span> " + o.t }); box.appendChild(items[o.id]); });
    el.appendChild(box);
    const done = new Set();
    return {
      el: box,
      hit(oid) {
        if (done.has(oid) || !items[oid]) return false;
        done.add(oid);
        items[oid].classList.add("on");
        items[oid].querySelector("span").textContent = "✓";
        EHE.toast("One goal reached", "win");
        if (done.size === list.length && onAll) onAll();
        return true;
      },
      has: (oid) => done.has(oid),
    };
  };
})();
