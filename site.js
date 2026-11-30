// Shared interactions: landing stamps, opening folders, briefing archive,
// "Make the call" quiz, and the SpendSense calculator.
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 5. stamps that land ---------- */
  const stamps = $$(".filed, .stamp, .sticker");
  if (!calm && "IntersectionObserver" in window && stamps.length) {
    document.documentElement.classList.add("stamps-armed");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        el.style.animationDelay = (el.dataset.delay || 0) + "ms";
        el.classList.add("landed");
        io.unobserve(el);
      });
    }, { threshold: 0.6 });
    $$(".folder .sticker").forEach((el, i) => (el.dataset.delay = 120 + i * 140));
    stamps.forEach((el) => io.observe(el));
  }

  /* ---------- 4. folders that open ---------- */
  $$(".folder").forEach((folder) => {
    const link = $("h3 a", folder);
    if (!link) return;
    link.addEventListener("click", (e) => {
      if (calm || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      folder.classList.add("opening");
      setTimeout(() => { window.location.href = link.href; }, 430);
    });
  });
  // coming back via the back button: reset any opened folder
  window.addEventListener("pageshow", () => $$(".folder.opening").forEach((f) => f.classList.remove("opening")));

  /* ---------- 3. briefing archive ---------- */
  const archive = $(".archive");
  if (archive) {
    const frame = $("iframe", archive), open = $(".open-full", archive);
    $$(".day", archive).forEach((btn) => {
      btn.addEventListener("click", () => {
        $$(".day", archive).forEach((b) => b.setAttribute("aria-pressed", b === btn));
        btn.scrollIntoView({ block: "nearest", inline: "nearest" });
        frame.src = btn.dataset.src;
        open.href = btn.dataset.src;
      });
    });
  }

  /* ---------- 2. make the call ---------- */
  const quiz = $("[data-quiz]");
  const dataEl = $("#scenarios");
  if (quiz && dataEl) {
    const S = JSON.parse(dataEl.textContent);
    const CLS = { "Addressed": "c-add", "Partially Addressed": "c-part", "Not Addressed": "c-not", "Requires Human Judgment": "c-hj" };
    let i = 0, score = 0;
    const results = [];
    const q = (k) => $("[data-q-" + k + "]", quiz);
    const pips = q("pips");
    pips.innerHTML = S.map(() => "<i></i>").join("");

    function show() {
      const s = S[i];
      q("count").textContent = `Scenario ${i + 1} of ${S.length}`;
      q("type").textContent = s.type;
      q("original").textContent = s.original;
      q("feedback").textContent = s.feedback;
      q("revised").textContent = s.revised;
      q("verdict").hidden = true;
      q("final").hidden = true;
      $$(".choice", quiz).forEach((b) => { b.disabled = false; b.className = "choice"; b.removeAttribute("aria-pressed"); });
      $$(".passages, .ask, .choices, .q-type", quiz).forEach((el) => (el.hidden = false));
      [...pips.children].forEach((p, k) => (p.className = k < results.length ? (results[k] ? "hit" : "miss") : k === i ? "now" : ""));
    }

    $$(".choice", quiz).forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = S[i], pick = btn.dataset.c, hit = pick === s.answer;
        if (hit) score++;
        results.push(hit);
        $$(".choice", quiz).forEach((b) => {
          b.disabled = true;
          if (b.dataset.c === s.answer) b.classList.add("is-answer", CLS[s.answer]);
          if (b === btn && !hit) b.classList.add("is-wrong");
        });
        btn.setAttribute("aria-pressed", "true");
        q("score").textContent = `Matched the tool: ${score}`;
        [...pips.children][i].className = hit ? "hit" : "miss";
        const last = i === S.length - 1;
        const v = q("verdict");
        v.innerHTML = `
          <p class="label">${hit ? "You and the tool agree" : "The tool saw it differently"}</p>
          <p class="call"><span class="badge ${CLS[s.answer]}">${s.answer}</span><span class="label">Tool’s call · matched my answer key</span></p>
          <p>${s.why}</p>
          <p class="aside">${s.note}</p>
          <button type="button" class="btn primary" data-next>${last ? "See your result" : "Next scenario →"}</button>`;
        v.hidden = false;
        $("[data-next]", v).addEventListener("click", next);
        if (!calm) v.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });

    function next() {
      if (i < S.length - 1) { i++; show(); quiz.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" }); return; }
      $$(".passages, .ask, .choices, .q-type", quiz).forEach((el) => (el.hidden = true));
      q("verdict").hidden = true;
      q("count").textContent = "Case closed";
      const f = q("final");
      f.innerHTML = `
        <span class="stamp landed">Reviewed</span>
        <p class="tally"><b>${score}</b> of ${S.length}</p>
        <p>You matched the tool on ${score} of ${S.length} scenarios. In my testing, the tool matched my answer key on all six.</p>
        <p class="aside">The two “Requires Human Judgment” calls are the point: when feedback is vague or a citation can’t be verified, the tool hands the decision back to a person.</p>
        <button type="button" class="btn" data-restart>Start over</button>`;
      f.hidden = false;
      $("[data-restart]", f).addEventListener("click", () => { i = 0; score = 0; results.length = 0; q("score").textContent = "Matched the tool: 0"; show(); });
    }
    show();
  }

  /* ---------- 1. SpendSense calculator ---------- */
  const calc = $("[data-calc]");
  if (calc) {
    const fmt = (n) => (n < 0 ? "−" : "") + "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const num = (name) => { const v = parseFloat(String(calc.elements[name].value).replace(/[^0-9.]/g, "")); return isFinite(v) ? v : 0; };
    const out = (k) => $(`[data-o="${k}"]`, calc);

    function update() {
      const budget = num("budget"), fixed = num("fixed"), savings = num("savings"), spent = num("spent"), today = num("today");
      const days = Math.max(1, parseInt(calc.elements.days.value, 10) || 1);
      $("[data-days-out]", calc).textContent = days;
      const left = budget - fixed - savings - spent;
      const allow = left / days;
      const remain = allow - today;
      out("budget").textContent = fmt(budget);
      out("fixed").textContent = fmt(fixed);
      out("savings").textContent = fmt(savings);
      out("spent").textContent = fmt(spent);
      out("left").textContent = fmt(left);
      out("days").textContent = days;
      out("allow").textContent = fmt(allow);
      out("remain").textContent = fmt(remain);
      out("remain").classList.toggle("neg", remain < 0);
      out("tomorrow").textContent = days > 1
        ? `Tomorrow’s allowance: ${fmt((left - today) / (days - 1))}`
        : "Last day of the month";
      const warn = out("warn");
      if (left < 0) { warn.hidden = false; warn.textContent = "Fixed costs and savings already exceed the budget, so there is nothing left to spread across the month."; }
      else if (remain < 0) { warn.hidden = false; warn.textContent = `Over today’s allowance by ${fmt(-remain)}. SpendSense spreads that across the days that remain.`; }
      else warn.hidden = true;
    }
    calc.addEventListener("input", update);
    update();
  }
})();
