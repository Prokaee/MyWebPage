// Nur für den Entwurf zum Ansehen: ein Hinweis, dass alle Texte noch vorläufig sind, und rechts ein großer
// Knopf zum Anmerken. Stelle aufziehen oder anklicken, Notiz schreiben. Die Notizen bleiben im Browser
// (localStorage), bis man sie mit "Alle senden" als E-Mail abschickt: es gibt keinen Server dahinter.
// Die Seite selbst (index.html) bindet diese Datei nicht ein; das macht erst die Kopie zum Herzeigen.
(() => {
  const TO = "michael.prokop@smartaccounting.at";
  const KEY = "schwaizer-entwurf-anmerkungen";
  const RED = "#e11d1d";
  const load = () => JSON.parse(localStorage.getItem(KEY) || "[]");
  const save = (list) => localStorage.setItem(KEY, JSON.stringify(list));

  const root = document.createElement("div");
  root.dataset.entwurf = "";
  root.innerHTML = `
    <style>
      [data-entwurf] { font: 15px/1.4 system-ui, sans-serif; color: #111; }
      [data-entwurf] [hidden] { display: none; }
      [data-entwurf] button { font: inherit; cursor: pointer; border: 0; border-radius: 10px; }
      .e-hinweis { position: fixed; left: 16px; bottom: 16px; z-index: 99997; max-width: min(70vw, 26rem); padding: 10px 14px;
        border-radius: 10px; background: #111; color: #fff; box-shadow: 0 4px 16px rgba(0,0,0,.3); }
      .e-hinweis b { color: #ffd84d; }
      .e-leiste { position: fixed; right: 16px; top: 50%; transform: translateY(-50%); z-index: 99999; display: grid; gap: 8px;
        justify-items: stretch; width: 17rem; }
      [data-entwurf] .e-btn { padding: 30px 20px; background: ${RED}; color: #fff; font-size: 28px; font-weight: 800; line-height: 1.15; border: 4px solid #fff; border-radius: 18px;
        box-shadow: 0 6px 20px rgba(0,0,0,.35); }
      [data-entwurf] .e-senden { padding: 18px 16px; background: #111; color: #fff; font-size: 19px; font-weight: 700; border: 3px solid ${RED}; border-radius: 14px; }
      .e-layer { position: fixed; inset: 0; z-index: 99998; cursor: crosshair; background: rgba(0,0,0,.14); }
      .e-layer p { position: fixed; left: 50%; top: 16px; transform: translateX(-50%); margin: 0; padding: 10px 16px;
        border-radius: 10px; background: #111; color: #fff; pointer-events: none; }
      .e-rect { position: fixed; border: 3px solid ${RED}; background: rgba(225,29,29,.08); pointer-events: none; }
      .e-panel { position: fixed; z-index: 99999; width: 320px; box-sizing: border-box; padding: 12px; background: #fff;
        border-radius: 12px; box-shadow: 0 8px 32px rgba(0,0,0,.35); }
      .e-panel textarea { width: 100%; box-sizing: border-box; margin-bottom: 8px; font: inherit; }
      .e-panel button { padding: 8px 14px; }
      .e-panel button[type=submit] { background: ${RED}; color: #fff; }
      .e-toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 99999; padding: 10px 16px;
        border-radius: 10px; background: #111; color: #fff; }
      @media (max-width: 40rem) { .e-leiste { top: auto; bottom: 84px; transform: none; width: 12rem; } [data-entwurf] .e-btn { padding: 18px 14px; font-size: 20px; } }
    </style>
    <p class="e-hinweis"><b>Entwurf.</b> TODO: ALLE TEXTE ÄNDERN. Die Texte sind Platzhalter von Michael.</p>
    <div class="e-leiste">
      <button class="e-btn" type="button">✎ Hier klicken und anmerken</button>
      <button class="e-senden" type="button" hidden></button>
    </div>
    <div class="e-layer" hidden><p>Stelle anklicken oder mit der Maus einen Rahmen ziehen. Esc bricht ab.</p><div class="e-rect" hidden></div></div>
    <form class="e-panel" hidden>
      <textarea rows="4" required placeholder="Was soll hier anders sein?"></textarea>
      <button type="submit">Merken</button>
      <button type="button" class="e-cancel">Abbrechen</button>
    </form>
    <div class="e-toast" role="status" hidden></div>`;
  document.body.append(root);

  const $ = (s) => root.querySelector(s);
  const [btn, senden, layer, rect, panel, toast] = [".e-btn", ".e-senden", ".e-layer", ".e-rect", ".e-panel", ".e-toast"].map($);
  const note = panel.querySelector("textarea");
  let from = null;
  let mark = null;

  function count() {
    const n = load().length;
    senden.hidden = n === 0;
    senden.textContent = `${n} ${n === 1 ? "Anmerkung" : "Anmerkungen"} senden`;
  }
  function show(m) {
    mark = m;
    Object.assign(rect.style, { left: m.x + "px", top: m.y + "px", width: m.w + "px", height: m.h + "px" });
    rect.hidden = false;
  }
  function reset() {
    from = mark = null;
    layer.hidden = rect.hidden = panel.hidden = true;
    $(".e-leiste").hidden = false;
    note.value = "";
  }
  function say(text) {
    toast.textContent = text;
    toast.hidden = false;
    setTimeout(() => (toast.hidden = true), 3500);
  }
  /** Die Überschrift des Abschnitts, in dem die Stelle liegt: damit findet man sie wieder. */
  function section(el) {
    const s = el.closest("section, footer, header");
    const h = s && s.querySelector("h1, h2");
    return (h ? h.getAttribute("aria-label") || h.innerText : s ? s.className : "Seite").replace(/\s+/g, " ").trim().slice(0, 60);
  }

  btn.onclick = () => {
    $(".e-leiste").hidden = true;
    layer.hidden = false;
  };
  $(".e-cancel").onclick = reset;
  addEventListener("keydown", (e) => e.key === "Escape" && reset());

  layer.onpointerdown = (e) => {
    layer.setPointerCapture(e.pointerId);
    from = { x: e.clientX, y: e.clientY };
    panel.hidden = true;
  };
  layer.onpointermove = (e) => {
    if (!from) return;
    show({ x: Math.min(from.x, e.clientX), y: Math.min(from.y, e.clientY), w: Math.abs(e.clientX - from.x), h: Math.abs(e.clientY - from.y) });
  };
  layer.onpointerup = (e) => {
    if (!from) return;
    const dragged = Math.hypot(e.clientX - from.x, e.clientY - from.y) >= 8;
    from = null;
    const centre = dragged ? [mark.x + mark.w / 2, mark.y + mark.h / 2] : [e.clientX, e.clientY];
    const element = document.elementsFromPoint(...centre).find((el) => !root.contains(el));
    if (!element) return reset();
    if (!dragged) {
      const r = element.getBoundingClientRect();
      show({ x: r.x, y: r.y, w: r.width, h: r.height });
    }
    mark.abschnitt = section(element);
    mark.text = (element.innerText || element.getAttribute("alt") || "").replace(/\s+/g, " ").trim().slice(0, 140);
    const below = mark.y + mark.h + 12;
    panel.style.left = Math.max(16, Math.min(mark.x, innerWidth - 336)) + "px";
    panel.style.top = (innerHeight - below > 190 ? below : Math.max(16, mark.y - 190)) + "px";
    panel.hidden = false;
    note.focus();
  };

  panel.onsubmit = (e) => {
    e.preventDefault();
    save([...load(), { abschnitt: mark.abschnitt, text: mark.text, notiz: note.value.trim() }]);
    reset();
    count();
    say("Gemerkt. Wenn Sie fertig sind: rechts auf „Anmerkungen senden“.");
  };

  senden.onclick = () => {
    const list = load();
    const body = list
      .map((a, i) => `${i + 1}. Abschnitt: ${a.abschnitt}\n   Stelle: ${a.text || "(Bild oder Fläche)"}\n   Anmerkung: ${a.notiz}`)
      .join("\n\n");
    navigator.clipboard?.writeText(body).catch(() => {});
    location.href = `mailto:${TO}?subject=${encodeURIComponent("Anmerkungen zur Homepage")}&body=${encodeURIComponent(body)}`;
    say("Ihr Mailprogramm öffnet sich. Der Text liegt auch in der Zwischenablage.");
  };

  count();
})();
