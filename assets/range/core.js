/* Runtime of the browser exercises. The only thing kept is a tick for finished exercises, in this browser. */
(function () {
  "use strict";
  const KEY = "netsec-done", SRC = document.currentScript.src;
  const EHE = (window.EHE = { data: {}, widgets: {} });
  EHE.assetUrl = (rel) => new URL(rel, SRC).href;

  const h = (EHE.h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach((c) => { if (c != null && c !== false) el.append(c instanceof Node ? c : String(c)); });
    if (tag === "button" && !el.type) el.type = "button";
    return el;
  });
  EHE.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  EHE.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  EHE.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* a drawing from the icon sheet at the top of the page */
  EHE.icon = (name, size) => {
    const ns = "http://www.w3.org/2000/svg", u = document.createElementNS(ns, "use");
    u.setAttribute("href", "#i-" + name);
    for (const [k, v] of Object.entries({ x: -size / 2, y: -size / 2, width: size, height: size })) u.setAttribute(k, v);
    return u;
  };
  EHE.iconBox = (name) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "-20 -20 40 40"); s.setAttribute("class", "rg-icon"); s.setAttribute("aria-hidden", "true"); s.append(EHE.icon(name, 40)); return s; };

  /* finished exercises */
  let done = {};
  try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* private window */ }
  EHE.isDone = (id) => !!done[id];
  EHE.complete = (id) => {
    if (done[id]) return false;
    done[id] = 1;
    try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { /* private window */ }
    ticks(); return true;
  };
  const ticks = () => {
    document.querySelectorAll("details.ex").forEach((d) => d.classList.toggle("done", !!done[d.id] || Object.keys(done).some((k) => k.startsWith(d.id + "-") && !document.getElementById(k))));
    document.querySelectorAll("[data-count]").forEach((c) => {
      const ids = c.dataset.count.split(" "), n = ids.filter((i) => done[i] || Object.keys(done).some((k) => k.startsWith(i + "-") && !ids.includes(k))).length;
      c.textContent = n + " of " + ids.length;
    });
  };

  EHE.header = (el, _icon, _title, sub) => { if (sub) el.append(h("p", { class: "rg-sub", html: sub })); };
  EHE.flagReveal = () => null; // the older site handed out flags here
  let building = false;
  EHE.toast = (msg) => {
    if (building) return;
    document.querySelectorAll(".rg-toast").forEach((t) => t.remove());
    const t = h("div", { class: "rg-toast", role: "status", text: msg });
    document.body.append(t); setTimeout(() => t.remove(), 3200);
  };
  EHE.result = (box, ok, html) => {
    let r = box.querySelector(":scope > .rg-result");
    if (!r) { r = h("div", { class: "rg-result", "aria-live": "polite" }); box.append(r); }
    r.className = "rg-result " + (ok ? "ok" : "bad"); r.innerHTML = html;
    return r;
  };
  EHE.register = (name, fn) => { EHE.widgets[name] = fn; };

  /* an exercise is built when its row is opened */
  const build = (d) => {
    const el = d.querySelector("[data-widget]");
    if (!d.open || !el || el.dataset.ready) return;
    el.dataset.ready = 1; el.replaceChildren(); el.classList.add("rg-widget");
    building = true;
    EHE.widgets[el.dataset.widget](el, EHE.data[el.dataset.id] || null);
    building = false;
  };
  const start = () => {
    document.querySelectorAll("details.ex").forEach((d) => { d.addEventListener("toggle", () => build(d)); build(d); });
    const go = () => { const d = document.getElementById(location.hash.slice(1)); if (d && d.matches("details.ex")) { d.open = true; d.scrollIntoView(); } };
    addEventListener("hashchange", go); go(); ticks();
  };
  document.addEventListener("DOMContentLoaded", start);
})();
