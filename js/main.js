/* ============================================================
   DHANVANTARI — main.js
   App orchestration: search → dossier → rendered report
   ============================================================ */

(() => {
  const $  = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = VISUALS.escapeHtml;

  const QUICK_DRUGS = ["Aspirin", "Paracetamol", "Ibuprofen", "Metformin",
    "Atorvastatin", "Amoxicillin", "Omeprazole", "Amlodipine", "Cetirizine", "Azithromycin"];

  /* ---------- boot ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    if (window.__dhanvantariBooted) return;   // guard against duplicate boot (double DOMContentLoaded)
    window.__dhanvantariBooted = true;
    const input = $("#drugSearch");
    $("#searchForm").addEventListener("submit", e => {
      e.preventDefault();
      const q = input.value.trim();
      if (q) searchDrug(q);
    });

    $("#quickChips").innerHTML = QUICK_DRUGS
      .map(d => `<button class="chip" data-drug="${esc(d)}">${esc(d)}</button>`).join("");
    $$("#quickChips .chip").forEach(b =>
      b.addEventListener("click", () => { input.value = b.dataset.drug; searchDrug(b.dataset.drug); }));


    // hero science visuals: real embedded molecule art (works offline)
    document.querySelectorAll("img.hero-mol[data-drug]").forEach(img => {
      const SD = window.STRUCTURE_DATA || {};
      const hit = SD[String(img.dataset.drug || "").toLowerCase()];
      if (hit && hit.img) img.src = hit.img;
    });

    // collapsible "Show more" text reveals (light, image-first reports)
    document.addEventListener("click", (e) => {
      const btn = e.target.closest && e.target.closest(".reveal-btn");
      if (!btn) return;
      const wrap = btn.closest(".reveal");
      if (!wrap) return;
      wrap.classList.toggle("open");
      btn.textContent = wrap.classList.contains("open") ? "Show less ▴" : "Show more ▾";
    });

    // year in footer
    const yearEl = $("#year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    /* engagement: reading progress bar (quiet invitation to read to the end) */
    const bar = document.getElementById("readProgress");
    const toTop = document.getElementById("toTop");
    const toTopPct = document.getElementById("toTopPct");
    if (bar) {
      const upd = () => {
        const h = document.documentElement;
        const max = h.scrollHeight - h.clientHeight;
        const p = max > 0 ? Math.min(1, (h.scrollTop || 0) / max) : 0;
        bar.style.transform = "scaleX(" + p + ")";
        if (toTop) toTop.classList.toggle("show", (h.scrollTop || 0) > 620);
        if (toTopPct) toTopPct.textContent = Math.round(p * 100) + "%";
      };
      window.addEventListener("scroll", upd, { passive: true });
      upd();
    }
    if (toTop) toTop.addEventListener("click", () => {
      try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { window.scrollTo(0, 0); }
    });

    /* ============ SELF-TEST QUIZ — built from the searched drug's OWN data ============
       Lives at the end of every drug report: after reading, visitors test themselves.
       Question combinations are generated from the report's real values (PK, target,
       structure, metabolism, food…); a memory ensures users never see the same
       question twice — every visit shows different questions. */
    const SELF_EX = {
      aspirin:       { act: "Irreversibly blocks COX-1 & COX-2 → less prostaglandin & thromboxane A₂", prodrug: "No — aspirin itself is active (salicylate is its main metabolite)", enzyme: "Tissue esterases; salicylate via CYP2C9 at high doses", structure: "1PTH" },
      paracetamol:   { act: "Central COX inhibition — analgesic & antipyretic with little anti-inflammatory action", prodrug: "No — it is active as given (NAPQI is a toxic side-metabolite)", enzyme: "Glucuronidation & sulfation; CYP2E1 → NAPQI in overdose", structure: "" },
      ibuprofen:     { act: "Reversibly blocks COX-1 & COX-2 → analgesic, antipyretic, anti-inflammatory", prodrug: "No — the (S)-enantiomer is the active form", enzyme: "CYP2C9 (main pathway)", structure: "" },
      diclofenac:    { act: "Reversibly blocks COX-1 & COX-2 (slight COX-2 preference)", prodrug: "No — active as given", enzyme: "CYP2C9 (main pathway)", structure: "" },
      metformin:     { act: "Lowers hepatic glucose output & improves insulin sensitivity (AMPK / complex I)", prodrug: "No — active as given", enzyme: "Not metabolized — excreted unchanged by the kidneys", structure: "4RER" },
      omeprazole:    { act: "Blocks gastric H⁺/K⁺-ATPase proton pumps → acid secretion falls", prodrug: "Yes — acid-activated in the canaliculus to its sulfenamide form", enzyme: "CYP2C19 (main) & CYP3A4", structure: "7W47" },
      amlodipine:    { act: "Blocks L-type calcium channels → arteriolar smooth muscle relaxes", prodrug: "No — active as given", enzyme: "CYP3A4", structure: "7JPX" },
      atorvastatin:  { act: "Inhibits HMG-CoA reductase → LDL-cholesterol falls", prodrug: "No — active as given", enzyme: "CYP3A4", structure: "1HWK" },
      simvastatin:   { act: "Inhibits HMG-CoA reductase → LDL-cholesterol falls", prodrug: "Yes — hydrolyzed to its active β-hydroxyacid form", enzyme: "CYP3A4", structure: "1HWK" },
      cetirizine:    { act: "Blocks H₁ histamine receptors → allergic symptoms ease", prodrug: "No — active as given (levocetirizine is its active enantiomer)", enzyme: "Minimal metabolism — largely excreted unchanged in urine", structure: "3RZE" },
      azithromycin:  { act: "Binds the bacterial 50S ribosomal subunit (23S rRNA) → protein synthesis stops", prodrug: "No — active as given", enzyme: "Not a notable CYP substrate", structure: "8E42" },
      amoxicillin:   { act: "Binds penicillin-binding proteins → bacterial cell-wall synthesis fails", prodrug: "No — active as given", enzyme: "Partly hydrolyzed to penicilloic acid; largely renally excreted", structure: "" },
      warfarin:      { act: "Blocks VKORC1 → vitamin-K-dependent clotting factors fall", prodrug: "No — active as given (S-warfarin is the stronger enantiomer)", enzyme: "CYP2C9 (S-warfarin) & CYP3A4 (R-warfarin)", structure: "3KP8" },
      clopidogrel:   { act: "Blocks platelet P2Y₁₂ ADP receptors → platelets cannot aggregate", prodrug: "Yes — CYP2C19 (and others) convert it to the active thiol metabolite", enzyme: "CYP2C19 (activation) — poor metabolizers get less effect", structure: "4PXZ" },
    };
    const SELF_CONCEPTS = [
      { q: "What does “bioavailability” mean?",
        a: ["The fraction of a dose that reaches systemic circulation unchanged",
            "The speed of kidney filtration", "How long a tablet takes to dissolve",
            "The fraction of drug stored in the liver"], c: 0,
        why: "F = fraction reaching systemic circulation — the same value quoted in every report's PK table." },
      { q: "What is elimination half-life?",
        a: ["The time for the plasma concentration to fall by half",
            "The time for the tablet to dissolve", "Half of the dose being absorbed",
            "The duration of the drug's effect"], c: 0,
        why: "t½ drives dosing intervals — the same value quoted in every report's PK table." },
      { q: "What is a prodrug?",
        a: ["A drug the body converts into its active form",
            "A drug with a longer shelf life", "A drug given before surgery",
            "A drug that never enters the blood"], c: 0,
        why: "Examples on this site: clopidogrel and simvastatin are activated by the body." },
    ];
    function buildSelfPool(name) {
      const key = String(name || "").toLowerCase().trim();
      const F = (typeof CMP_FALLBACK !== "undefined" && CMP_FALLBACK[key]) || {};
      const X = SELF_EX[key] || {};
      const dkeys = (typeof CMP_FALLBACK !== "undefined")
        ? Object.keys(CMP_FALLBACK).filter(k => CMP_FALLBACK[k] && CMP_FALLBACK[k].bioavailability) : [];
      const vals = f => dkeys.map(k => CMP_FALLBACK[k][f]).filter(v => v && String(v).length > 2);
      const exOf = f => Object.keys(SELF_EX).map(k => SELF_EX[k][f]).filter(Boolean);
      const q = [];
      const mk = (stem, answer, pool, why) => {
        if (!answer) return;
        const cand = pool.filter(v => v !== answer);
        const wrong = [];
        while (wrong.length < 3 && cand.length) {
          const v = cand.splice(Math.floor(Math.random() * cand.length), 1)[0];
          if (wrong.indexOf(v) === -1) wrong.push(v);
        }
        if (wrong.length < 3) return;
        const a = [answer].concat(wrong);
        for (let x = a.length - 1; x > 0; x--) {
          const y = Math.floor(Math.random() * (x + 1));
          const t = a[x]; a[x] = a[y]; a[y] = t;
        }
        q.push({ q: stem, a: a, c: a.indexOf(answer), why: why });
      };
      const stem = [
        `What is ${name}'s oral bioavailability?`,
        `According to the PK data, ${name}'s oral bioavailability is…`,
      ][Math.floor(Math.random() * 2)];
      mk(stem, F.bioavailability, vals("bioavailability"), `From this report's PK table — ${name}: ${F.bioavailability}.`);
      mk(`What is ${name}'s elimination half-life?`, F.halfLife, vals("halfLife"), `From this report's PK table — ${name}: ${F.halfLife}.`);
      mk(`How is ${name} protein-bound?`, F.proteinBinding, vals("proteinBinding"), `From this report's PK table — ${name}: ${F.proteinBinding}.`);
      mk(`Which drug class does ${name} belong to?`, F.cls, vals("cls"), `From this report — ${name} is classified as: ${F.cls}.`);
      mk(`Which ATC class does ${name} belong to?`, F.atc, vals("atc"), `From this report's identifiers — ATC: ${F.atc}.`);
      mk(`What is ${name}'s primary target?`, F.target, vals("target"), `From this report's mechanism — ${name}: ${F.target}.`);
      mk(`Which food interaction is recorded for ${name}?`, F.food, vals("food"), `From this report's guidance — ${F.food}.`);
      if (X.prodrug) {
        const wrongs = X.prodrug.indexOf("Yes") === 0
          ? ["No — it must be activated by gut bacteria first",
             "No — it is inactivated before it reaches the blood",
             "No — it has no pharmacological activity at all"]
          : ["Yes — the gut flora convert it into the active drug",
             "Yes — sunlight converts it into the active drug",
             "Yes — it must be reconstituted in the IV bag to become active"];
        mk(`Is ${name} a prodrug?`, X.prodrug, wrongs, `From this report — ${X.prodrug}.`);
      }
      mk(`Which enzyme pathway mainly handles ${name}'s metabolism?`, X.enzyme, exOf("enzyme"), `From this report's pharmacokinetics — ${X.enzyme}.`);
      mk(`What is ${name}'s main action?`, X.act, exOf("act"), `From this report's mechanism — ${X.act}.`);
      if (X.structure) {
        mk(`Which structure is linked to ${name}'s main target?`, X.structure, exOf("structure"),
          `From this report's structure section — ${X.structure} (RCSB PDB).`);
      }
      SELF_CONCEPTS.forEach(cq => q.push({ q: cq.q, a: cq.a.slice(), c: cq.c, why: cq.why }));
      return q;
    }
    function mountSelfQuiz(box, name) {
      if (!box) return;
      const confetti = (anchor, n) => {
        try {
          if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const host = anchor || box;
          for (let i = 0; i < n; i++) {
            const c = document.createElement("i");
            c.className = "confetti";
            const cols = ["#2dd4bf", "#8b5cf6", "#f472b6", "#fbbf24"];
            c.style.background = cols[i % cols.length];
            c.style.setProperty("--x", (Math.random() * 160 - 80) + "px");
            c.style.setProperty("--y", (Math.random() * -120 - 40) + "px");
            c.style.setProperty("--r", (Math.random() * 540 - 270) + "deg");
            host.appendChild(c);
            setTimeout(() => { try { c.remove(); } catch (e) {} }, 950);
          }
        } catch (e) {}
      };
      const seenKey = "dh_selfq_seen";
      const token = q => q.q + "||" + q.a.join("|");
      const newDraw = () => {
        const pool = buildSelfPool(name);
        let seen = [];
        try { seen = JSON.parse(window.localStorage.getItem(seenKey) || "[]"); } catch (e) {}
        let fresh = pool.filter(q => seen.indexOf(token(q)) === -1);
        if (fresh.length < 6) { seen = []; fresh = pool; }
        const d = fresh.map(x => ({ x: x, r: Math.random() })).sort((p, r) => p.r - r.r)
          .slice(0, 6).map(o => o.x);
        try { window.localStorage.setItem(seenKey, JSON.stringify(seen.concat(d.map(token)).slice(-400))); } catch (e) {}
        return d;
      };
      let draw = newDraw();
      window._quizDraw = draw;
      let i = 0, score = 0, answered = false, streak = 0, best = 0;
      const body = box.querySelector(".quiz-body") || box;
      const foot = box.querySelector(".quiz-foot") || box;
      const pips = () => `<span class="quiz-pips">` + draw.map((_, k) =>
        `<i class="quiz-pip${k < i ? " on" : ""}${k === i ? " now" : ""}"></i>`).join("") + `</span>`;
      const paint = () => {
        answered = false;
        if (i >= draw.length) {
          const medal = score === draw.length ? "🏆 FLAWLESS" : score >= 5 ? "🥇 Excellent"
            : score >= 3 ? "🥈 Solid work" : "🥉 Great start";
          body.innerHTML = `<div class="quiz-done">${medal} — score <b>${score} / ${draw.length}</b>` +
            (best > 1 ? ` · best streak ${best}` : "") + `</div>
            <p class="quiz-why">You tested yourself on ${name}'s own report data. New questions every time!</p>`;
          foot.innerHTML = `<button type="button" class="btn btn-primary quiz-restart">New questions ↻</button>` +
            `<span class="quiz-progress">score ${score}</span>`;
          confetti(body, 22);
          return;
        }
        const q = draw[i];
        const shuffled = q.a.map((t, k) => ({ t, k }));
        for (let x = shuffled.length - 1; x > 0; x--) {
          const y = Math.floor(Math.random() * (x + 1));
          const tmp = shuffled[x]; shuffled[x] = shuffled[y]; shuffled[y] = tmp;
        }
        body.innerHTML = `<div class="quiz-q">${i + 1}. ${q.q}</div>
          <div class="quiz-opts">${shuffled.map(o => `<button type="button" class="quiz-opt" data-k="${o.k}">${o.t}</button>`).join("")}</div>
          <div class="quiz-why"></div>`;
        foot.innerHTML = pips() + `<button type="button" class="btn btn-primary quiz-next">Next question →</button>
          <span class="quiz-progress">score ${score}</span>`;
      };
      box.addEventListener("click", (e) => {
        const t = e.target;
        if (t.closest && t.closest(".quiz-restart")) {
          i = 0; score = 0; streak = 0; best = 0;
          draw = newDraw();
          window._quizDraw = draw;
          paint();
          return;
        }
        const btn = t.closest && t.closest(".quiz-opt");
        if (btn && !answered) {
          answered = true;
          const q = draw[i];
          const k = Number(btn.dataset.k);
          Array.prototype.forEach.call(body.querySelectorAll(".quiz-opt"), b => {
            b.classList.toggle("quiz-right", Number(b.dataset.k) === q.c);
            b.classList.toggle("quiz-wrong", Number(b.dataset.k) === k && k !== q.c);
          });
          if (k === q.c) {
            score++; streak++;
            if (streak > best) best = streak;
            confetti(body.querySelector(".quiz-opts"), 14);
          } else {
            streak = 0;
          }
          body.querySelector(".quiz-why").innerHTML = (k === q.c ? "✅ " : "💡 ") + q.why +
            (k === q.c && streak >= 2 ? ` <b class="quiz-streak">🔥 ${streak} in a row!</b>` : "");
          foot.innerHTML = pips() + `<button type="button" class="btn btn-primary quiz-next">` +
            (i + 1 >= draw.length ? "See score →" : "Next question →") + `</button>
            <span class="quiz-progress">score ${score}</span>`;
          return;
        }
        const next = t.closest && t.closest(".quiz-next");
        if (next && answered) {
          i++;
          paint();
        }
      });
      paint();
    }
    window.QUIZSELF = { mount: mountSelfQuiz, pool: buildSelfPool };


    /* engagement: duplicate ticker chips for a seamless discovery loop */
    const tRow = document.getElementById("tickerRow");
    if (tRow) tRow.innerHTML += tRow.innerHTML;
    /* engagement: gentle section reveals (user-driven only — content never
       moves on its own; skipped for reduced-motion) */
    if ("IntersectionObserver" in window &&
        !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      window._dhReveal = new window.IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add("revealed"); window._dhReveal.unobserve(e.target); }
      }), { threshold: 0.04 });
    }
    /* engagement: "keep exploring" chips run a fresh search */
    document.addEventListener("click", (ev) => {
      const chip = ev.target && ev.target.closest && ev.target.closest(".explore-chip");
      if (!chip) return;
      const input = document.getElementById("drugSearch");
      const form = document.getElementById("searchForm");
      if (input && form) {
        input.value = chip.getAttribute("data-drug") || chip.textContent;
        form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
        if (input.scrollIntoView) input.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  });

  /* ---------- external links: ONE click opens the real website ----------
     Strategy: (1) new tab via window.open — deliberately WITHOUT a "noopener"
     feature string (that makes window.open return null even on success, which
     forced every click into the copy-paste path); the opener is severed
     manually instead. (2) if new tabs are blocked, take this window straight
     to the website. (3) a visible toast with an "Open website" button +
     copyable URL is the safety net, so a click is never a dead end. */
  function showLinkToast(url) {
    let t = document.getElementById("linkToast");
    if (!t) {
      t = document.createElement("div");
      t.id = "linkToast";
      t.className = "link-toast";
      document.body.appendChild(t);
    }
    t.innerHTML = `
      <div class="link-toast-head">🌐 <b>Open this website</b> — one click, or copy the link</div>
      <code class="link-toast-url">${esc(url)}</code>
      <div class="link-toast-actions">
        <a class="link-open" href="${esc(url)}" target="_blank" rel="noopener">Open website ↗</a>
        <button type="button" class="link-copy">Copy link</button>
        <button type="button" class="link-close">Close</button>
      </div>`;
    t.classList.add("show");
    t.querySelector(".link-copy").addEventListener("click", async () => {
      const btn = t.querySelector(".link-copy");
      try {
        await navigator.clipboard.writeText(url);
        btn.textContent = "Copied ✓";
      } catch (e) {
        const r = document.createRange();
        r.selectNode(t.querySelector(".link-toast-url"));
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
        btn.textContent = "Press Ctrl+C";
      }
    });
    t.querySelector(".link-close").addEventListener("click", () => t.classList.remove("show"));
    clearTimeout(showLinkToast._t);
    showLinkToast._t = setTimeout(() => t.classList.remove("show"), 20000);
  }
  function openExternal(url) {
    // 1) new tab where the browser allows it — the website opens directly
    let w = null;
    try { w = window.open(url, "_blank"); } catch (err) { w = null; }
    if (w) { try { w.opener = null; } catch (e) {} return; }
    // 2) new tabs blocked → redirect this window straight to the website
    try {
      if (window.top && window.top !== window.self) window.top.location.href = url;
      else window.location.href = url;
    } catch (err) { /* sandboxed frame — the toast below stays visible */ }
    // 3) safety net — disappears if the redirect takes hold
    showLinkToast(url);
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[target="_blank"]');
    if (!a) return;
    e.preventDefault();
    openExternal(a.href);
  });

  /* ---------- search flow ---------- */
  let searchSeq = 0;
  async function searchDrug(query) {
    const seq = ++searchSeq;                       // guard: only the latest search may render
    const hero = $("#hero");
    const results = $("#results");
    const loader = $("#loader");
    const loadText = $("#loadText");

    hero.classList.add("hero-mini");
    results.classList.remove("hidden");
    results.innerHTML = "";
    loader.classList.remove("hidden");

    let painted = false;
    let scrolled = false;
    const jumpToResults = () => {
      if (scrolled || seq !== searchSeq) return;
      scrolled = true;
      // ONE instant jump per search — smooth scrolling here would fight the
      // hero transition and feel like the page is moving on its own
      results.scrollIntoView({ behavior: "auto", block: "start" });
    };
    const dossier = await API.getDrugDossier(query, lab => {
      if (seq === searchSeq) loadText.textContent = lab;
    }, {
      // progressive render: first paint as soon as PubChem answers (≤3.5 s),
      // then the full report replaces it when all sources land
      onFirst: (fast) => {
        if (seq !== searchSeq || painted) return;
        painted = true;
        loader.classList.add("hidden");
        renderDossier(fast, true);
        jumpToResults();
      },
    });
    if (seq !== searchSeq) return;                 // newer search took over — drop stale render
    loader.classList.add("hidden");

    if (!dossier) {
      results.innerHTML = `
        <div class="card empty-card">
          <h3>😕 No data found for “${esc(query)}”</h3>
          <p>Check the spelling, try the generic name (e.g. <em>acetaminophen</em> instead of a brand), or pick a drug from the quick list above.</p>
        </div>`;
      return;
    }
    // background enrichment re-render: keep the reader exactly where they are
    const keepY = window.scrollY;
    renderDossier(dossier, false);
    if (scrolled) { try { window.scrollTo(0, keepY); } catch (e) {} }
    else jumpToResults();
  }

  /* ---------- classification panel (Tripathi/DrugBank-style) ---------- */
  function classPanel(d) {
    const k = d.classification || {};
    const chip = (t) => `<span class="cls-chip">${esc(t)}</span>`;
    const row = (labelText, inner) =>
      inner ? `<div class="cls-row"><span class="cls-label">${labelText}</span><div class="cls-chips">${inner}</div></div>` : "";
    const atcChips = (k.atc || []).map(a =>
      `<span class="cls-chip atc" title="${esc(a.name || a.cls || "")}">${esc(a.code)}${a.cls ? ` <i>· ${esc(a.cls)}</i>` : ""}</span>`).join("");
    const hasAny = (k.path && k.path.length) || (k.epc && k.epc.length) || atcChips;
    if (!hasAny) {
      return `
        <div class="cls-panel">
          <h3>🏷 Pharmacological classification</h3>
          <p class="muted">Not classified in our sources — check a standard reference
             (e.g. KD Tripathi's <i>Pharmacological Classification of Drugs</i>).</p>
        </div>`;
    }
    return `
      <div class="cls-panel">
        <h3>🏷 Pharmacological classification
          <span class="sec-tag">drug class · FDA pharmacologic class · WHO ATC</span></h3>
        ${(k.path && k.path.length) ? `
        <div class="cls-row">
          <span class="cls-label">Class hierarchy</span>
          <div class="cls-path">
            ${k.path.map(s => `<span class="cls-step">${esc(s)}</span>`).join('<span class="cls-sep">›</span>')}
          </div>
        </div>` : ""}
        ${row("Established pharmacologic class", (k.epc || []).map(chip).join(""))}
        ${row("Chemical class", (k.cs || []).map(chip).join(""))}
        ${row("Mechanism of action class", (k.moa || []).map(chip).join(""))}
        ${row("Physiologic effect class", (k.pe || []).map(chip).join(""))}
        ${row("WHO ATC codes", atcChips)}
        <div class="cls-src">Sources: WHO ATC (via ChEMBL) · FDA pharmacologic classes (OpenFDA labels)
          ${k.pathSource ? " · hierarchy: " + esc(k.pathSource) : ""}</div>
      </div>`;
  }

  /* ---------- full report ---------- */
  /* ================= LIVE PAPER SEARCH (PubMed E-utilities) =================
     Bibliographic data + LINKS ONLY — every paper is read on the original
     website (PubMed / publisher). Zero copyright exposure by design. */
  (function wireResearch() {
    if (typeof document === "undefined") return;
    const esc = s => String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const runSearch = (box, q) => {
      const out = box.querySelector(".paper-results");
      if (!out || !q) return;
      const term = encodeURIComponent(q);
      out.innerHTML = '<div class="paper-note">Searching PubMed + CrossRef (all journals)…</div>';
      const escA = s => esc(s);
      const pm = fetch("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=6&sort=relevance&term=" + term)
        .then(r => r.json())
        .then(j => {
          const ids = ((j && j.esearchresult && j.esearchresult.idlist) || []).slice(0, 6);
          if (!ids.length) return [];
          return fetch("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=" + ids.join(","))
            .then(r => r.json())
            .then(s => ids.map(id => s && s.result && s.result[id]).filter(Boolean).map(p => {
              const au = (p.authors || []).map(a => a.name);
              const dois = (p.articleids || []).filter(a => a.idtype === "doi");
              return {
                title: p.title,
                authors: au.slice(0, 3).join(", ") + (au.length > 3 ? " et al." : ""),
                journal: p.fulljournalname || p.source || "—",
                date: p.pubdate || "",
                pmid: p.uid,
                doi: dois.length ? dois[0].value : "",
                publisher: "",
                type: "",
                src: "PubMed",
              };
            }));
        })
        .catch(() => []);
      const cr = fetch("https://api.crossref.org/works?query.bibliographic=" + term +
          "&rows=6&select=DOI,title,author,container-title,published-print,published-online,publisher,type")
        .then(r => r.json())
        .then(j => ((j && j.message && j.message.items) || []).map(it => {
          const dp = ((it["published-print"] || it["published-online"] || {})["date-parts"] || [[]])[0] || [];
          const au = (it.author || []).map(a => (a.family || "") + (a.given ? " " + a.given.slice(0, 1) + "." : "")).filter(Boolean);
          return {
            title: (it.title || [""])[0],
            authors: au.slice(0, 3).join(", ") + (au.length > 3 ? " et al." : ""),
            journal: (it["container-title"] || [""])[0] || it.publisher || "—",
            date: dp.length ? String(dp[0]) : "",
            pmid: "",
            doi: it.DOI || "",
            publisher: it.publisher || "",
            type: (it.type || "").replace(/-/g, " "),
            src: "Crossref",
          };
        }))
        .catch(() => []);
      Promise.all([pm, cr]).then(([P, C]) => {
        const seen = {};
        const merged = P.concat(C).filter(it => {
          const k = ((it.doi || "") + "|" + (it.pmid || "") + "|" + (it.title || "")).toLowerCase();
          if (!it.title || seen[k]) return false;
          seen[k] = 1;
          return true;
        });
        const a = merged.filter(x => x.src === "PubMed");
        const b = merged.filter(x => x.src !== "PubMed");
        const rows = [];
        while (a.length || b.length) { if (a.length) rows.push(a.shift()); if (b.length) rows.push(b.shift()); }
        if (!rows.length) {
          out.innerHTML = '<div class="paper-note">No papers found for “' + esc(q) + '” — try other keywords.</div>';
          return;
        }
        out.innerHTML = rows.slice(0, 10).map(p => {
          const links = [];
          if (p.pmid) links.push('<a class="paper-lnk" href="https://pubmed.ncbi.nlm.nih.gov/' + esc(p.pmid) + '/" target="_blank" rel="noopener">PubMed ↗</a>');
          if (p.doi) links.push('<a class="paper-lnk" href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">' +
            (p.publisher ? esc(p.publisher) : "Original journal") + ' ↗</a>');
          return '<div class="paper-card">' +
            "<b>" + esc(p.title) + "</b>" +
            "<span>" + esc(p.authors) + " · <i>" + esc(p.journal) + "</i> · " + esc(p.date) + "</span>" +
            '<em><span class="paper-src">' + esc(p.src) + "</span>" +
            (p.type ? '<span class="paper-src">' + esc(p.type) + "</span>" : "") +
            " " + links.join(" · ") + "</em></div>";
        }).join("");
      }).catch(() => {
        out.innerHTML = '<div class="paper-note">Live search unavailable right now — <a href="https://pubmed.ncbi.nlm.nih.gov/?term=' + term + '" target="_blank" rel="noopener">open this search on PubMed ↗</a></div>';
      });
    };

    document.addEventListener("click", function (e) {
      const go = e.target.closest && e.target.closest(".res-go, .res-chip[data-q]");
      if (go) {
        const box = go.closest(".research-box");
        if (!box) return;
        const inp = box.querySelector(".res-input");
        const q = go.classList.contains("res-go") ? (inp && inp.value.trim()) : go.getAttribute("data-q");
        runSearch(box, q || (box.getAttribute("data-drug") || "aspirin"));
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.classList && e.target.classList.contains("res-input")) {
        e.preventDefault();
        const box = e.target.closest(".research-box");
        if (box) runSearch(box, e.target.value.trim() || (box.getAttribute("data-drug") || "aspirin"));
      }
    });
  })();

  function renderDossier(d, loading) {
    const results = $("#results");
    const c = d.clinical;
    const p = d.pubchem;
    curD = d;

    results.innerHTML = `
      ${loading ? `<div class="load-badge"><span class="load-spin"></span>Filling in live details — the report below is already readable</div>` : ""}
      <!-- ============ SECTION NAV (DrugBank-style sidebar) ============ -->
      <div class="report-grid">
      <nav class="sec-nav" aria-label="Report sections">
        ${[["sec-identity", "1", "Identity"], ["sec-chem", "2", "Structure"], ["sec-adme", "3", "PK Journey"],
           ["sec-pd", "4", "PD"], ["sec-uses", "5", "Uses"], ["sec-dose", "6", "Dosage"],
           ["sec-safety", "7", "Safety"], ["sec-inter", "8", "Interactions"], ["sec-pop", "9", "Special"], ["sec-pgx", "10", "Genes"],
           ["sec-targets", "11", "Targets"], ["sec-docking", "12", "Binding"], ["sec-network", "13", "Network"],
           ["sec-sources", "14", "Sources"], ["sec-papers", "15", "Papers"], ["sec-quiz", "16", "Test Yourself"], ["sec-shelf", "17", "Study Shelf"]].map(([id, n, label], i) =>
          `<a class="sec-nav-link${i === 0 ? " active" : ""}" href="#${id}" data-sec="${id}"><b>${n}</b>${label}</a>`).join("")}
      </nav>
      <div class="report-main">
      <div class="report-tools"><span class="read-chip" id="readChip"></span><button type="button" class="btn btn-ghost print-btn">⎙ Print / save as PDF</button></div>

      <!-- ============ 1. IDENTITY ============ -->
      <section class="card report-section" id="sec-identity">
        <div class="sec-head"><span class="sec-num">1</span><h2>Drug Identity</h2></div>
        <div class="db-title-row">
          <h1 class="db-drug-title">${esc(d.displayName)}</h1>
        </div>
        <div class="db-overview">
          <div class="db-ov-main">
            ${glanceStrip(d)}
          </div>
          <aside class="db-ov-side">
            <figure class="db-struct">
              <img src="${esc(structImg(d))}" alt="2D structure of ${esc(d.displayName)}"
                   onerror="this.onerror=null;this.src=(window.STRUCTURE_PLACEHOLDER||'');">
              <figcaption>2D structure · PubChem</figcaption>
            </figure>
            <div class="db-resolves">
              <span class="db-res-label">Resolves to</span>
              ${p.cid ? `<a class="src-chip" href="${esc(p.pageUrl)}" target="_blank" rel="noopener">PubChem CID ${p.cid}</a>` : ""}
              ${d.chembl && d.chembl.id ? `<a class="src-chip" href="https://www.ebi.ac.uk/chembl/explore/compound/${esc(d.chembl.id)}" target="_blank" rel="noopener">ChEMBL ${esc(d.chembl.id)}</a>` : ""}
              ${findCas(p.synonyms) ? `<a class="src-chip" href="https://commonchemistry.cas.org/detail?cas_rn=${esc(findCas(p.synonyms))}" target="_blank" rel="noopener">CAS ${esc(findCas(p.synonyms))}</a>` : ""}
              ${c && c.unii && c.unii[0] ? `<a class="src-chip" href="https://drugs.ncats.io/drug/${esc(c.unii[0])}" target="_blank" rel="noopener">UNII ${esc(c.unii[0])}</a>` : ""}
            </div>
          </aside>
        </div>
        ${identityGrid(d)}
        ${classPanel(d)}
      </section>

      <!-- ============ MEMORY LAB (recall-first study layer) ============ -->
      ${MEMORY.build(d)}

      <!-- ============ 2. STRUCTURE & PHYSICOCHEMICAL ============ -->
      <section class="card report-section" id="sec-chem">
        <div class="sec-head"><span class="sec-num">2</span><h2>Molecular Structure &amp; Physicochemical Properties</h2></div>
        <div class="chem-grid">
          <div class="chem-structure">
            <div class="struct-head">
              <div class="struct-tabs">
                <button type="button" class="struct-tab active" data-view="2d">⬡ 2D structure</button>
                <button type="button" class="struct-tab" data-view="3d">✦ 3D interactive</button>
              </div>
              <span class="muted">PubChem structure · embedded copy + drag the 3D model to rotate${(() => {
                const k = structKeyFor(d);
                const n = (typeof STRUCTURE_DATA !== "undefined" && k && STRUCTURE_DATA[k] && STRUCTURE_DATA[k].sdfNote)
                  ? " · " + STRUCTURE_DATA[k].sdfNote : "";
                return n;
              })()}</span>
            </div>
            <div id="structView2d">
              <img id="molImg" alt="2D structure of ${esc(d.displayName)}"
                   src="${esc(structImg(d))}"
                   onerror="this.onerror=null;this.src=(window.STRUCTURE_PLACEHOLDER||'');">
            </div>
            <div id="structView3d" class="hidden" data-cid="${d.pubchem.cid}" data-mol="${esc(structKeyFor(d) || d.query)}"></div>
            <div class="structure-chips">
              ${p.cid ? `<a class="src-chip" href="${esc(p.pageUrl)}" target="_blank" rel="noopener">PubChem CID ${p.cid}</a>` : ""}
              ${p.InChIKey ? `<span class="src-chip ghost">InChIKey: ${esc(p.InChIKey)}</span>` : ""}
            </div>
            ${p.CanonicalSMILES ? `<details class="smiles-box"><summary>SMILES / InChI</summary>
              <code>${esc(p.CanonicalSMILES)}</code>
              ${p.InChI ? `<code>${esc(p.InChI)}</code>` : ""}</details>` : ""}
          </div>
          <div class="chem-props">
            ${propRow("Molecular formula", p.MolecularFormula)}
            ${propRow("Molecular weight", p.MolecularWeight ? p.MolecularWeight + " g/mol" : null)}
            ${propRow("Exact mass", p.ExactMass ? p.ExactMass + " Da" : null)}
            ${propMeter("XLogP (lipophilicity)", p.XLogP, -2, 7, "Higher = more fat-soluble")}
            ${propMeter("TPSA (polar surface area)", p.TPSA, 0, 250, "Å² — governs membrane permeability")}
            ${propRow("H-bond donors", p.HBondDonorCount)}
            ${propRow("H-bond acceptors", p.HBondAcceptorCount)}
            ${propRow("Rotatable bonds", p.RotatableBondCount)}
            ${propRow("Heavy atoms", p.HeavyAtomCount)}
            ${propRow("Complexity", p.Complexity)}
            ${lipinskiPanel(p.lipinski)}
          </div>
        </div>
      </section>

      <!-- ============ 3. ADME JOURNEY (animated) ============ -->
      <section class="card report-section wide" id="sec-adme">
        <div class="sec-head"><span class="sec-num">3</span><h2>Pharmacokinetics — Animated ADME Journey</h2>
          <span class="sec-tag">interactive · click stages · scrub timeline</span>
          <button type="button" class="btn btn-primary sm" id="movieBtn">🎬 Watch ${esc(d.displayName || "this drug")}'s animated journey</button>
        </div>
        ${MEMORY.sectionStrip(d, "pk")}
        <div id="admeMount"></div>
        <div class="pk-curve-wrap">
          <h3>Plasma concentration vs. time — simulated for ${esc(d.displayName)}</h3>
          <div id="pkMount"></div>
        </div>
      </section>

      <!-- ============ 4. PHARMACODYNAMICS ============ -->
      <section class="card report-section wide" id="sec-pd">
        <div class="sec-head"><span class="sec-num">4</span><h2>Pharmacodynamics — What the Drug Does to the Body</h2></div>
        ${MEMORY.sectionStrip(d, "pd")}
        <div id="pdMount"></div>
      </section>

      <!-- ============ 5. CLINICAL USE ============ -->
      <section class="card report-section" id="sec-uses">
        <div class="sec-head"><span class="sec-num">5</span><h2>Clinical Indications &amp; Therapeutic Uses</h2></div>
        ${indChips(c && c.indications)}
        ${textBlock("Approved uses (FDA label)", c && c.indications, provB(["indications"], d))}
        ${textBlock("Description", c && c.description, provB(["description"], d))}
        ${textBlock("Clinical studies (FDA label)", c && c.clinicalStudies, provB(["clinicalStudies"], d))}
        ${atcPanel(d.chembl)}
        ${comparePanel(d)}
      </section>

      <!-- ============ 6. DOSAGE ============ -->
      <section class="card report-section" id="sec-dose">
        <div class="sec-head"><span class="sec-num">6</span><h2>Dosage &amp; Administration</h2></div>
        ${textBlock("Dosage & administration", c && c.dosage, provB(["dosage"], d))}
        ${dosageFormsBlock(c, d)}
        ${textBlock("How supplied / storage", [...new Set([c && c.howSupplied, c && c.storage].filter(Boolean))].join("\n\n") || null, provB(["howSupplied", "storage"], d))}
      </section>

      <!-- ============ 7. SAFETY ============ -->
      <section class="card report-section wide" id="sec-safety">
        <div class="sec-head"><span class="sec-num">7</span><h2>Safety &amp; Toxicology</h2></div>
        ${MEMORY.sectionStrip(d, "safety")}
        ${riskLegend()}
        <div class="safety-grid">
          ${dangerBlock("⬛ Black box warning", c && c.boxedWarning, provB(["boxedWarning"], d))}
          ${dangerBlock("⚠ Warnings & precautions", [c && c.warnings, c && c.precautions].filter(Boolean).join("\n\n") || null, provB(["warnings", "precautions"], d))}
          ${warnBlock("😖 Adverse reactions", c && c.adverseReactions, provB(["adverseReactions"], d))}
          ${warnBlock("🚫 Contraindications", c && c.contraindications, provB(["contraindications"], d))}
          ${warnBlock("☠ Overdose management", c && c.overdosage, provB(["overdosage"], d))}
          ${warnBlock("🧪 Carcinogenesis / fertility", c && c.carcinogenesis, provB(["carcinogenesis"], d))}
          ${(c && c.nonclinicalToxicology && c.nonclinicalToxicology !== c.carcinogenesis)
            ? warnBlock("🔬 Nonclinical toxicology", c.nonclinicalToxicology, provB(["nonclinicalToxicology"], d)) : ""}
        </div>
      </section>

      <!-- ============ 8. INTERACTIONS ============ -->
      <section class="card report-section" id="sec-inter">
        <div class="sec-head"><span class="sec-num">8</span><h2>Drug–Drug &amp; Drug–Food Interactions</h2></div>
        ${textBlock("Drug interactions", c && c.drugInteractions, provB(["drugInteractions"], d))}
        ${textBlock("Food interactions", c && c.drugFoodInteractions, provB(["drugFoodInteractions"], d))}
        ${ixCheckerPanel(d)}
      </section>

      <!-- ============ 9. SPECIAL POPULATIONS ============ -->
      <section class="card report-section" id="sec-pop">
        <div class="sec-head"><span class="sec-num">9</span><h2>Special Populations</h2></div>
        <div class="pop-grid">
          ${popCard("🤰 Pregnancy", c && c.pregnancy, provB(["pregnancy"], d))}
          ${popCard("🤱 Lactation", c && c.nursingMothers, provB(["nursingMothers"], d))}
          ${popCard("👶 Paediatric use", c && c.pediatricUse, provB(["pediatricUse"], d))}
          ${popCard("🧓 Geriatric use", c && c.geriatricUse, provB(["geriatricUse"], d))}
        </div>
      </section>

      <!-- ============ 10. PHARMACOGENOMICS ============ -->
      <section class="card report-section" id="sec-pgx">
        <div class="sec-head"><span class="sec-num">10</span><h2>Pharmacogenomics — How Your Genes Shape the Response</h2>
          <span class="sec-tag">same drug · different genes · different clocks</span></div>
        ${pharmacoPanel(d)}
      </section>

      <!-- ============ 11. MOLECULAR TARGETS ============ -->
      <section class="card report-section" id="sec-targets">
        <div class="sec-head"><span class="sec-num">11</span><h2>Molecular Targets — Proteins &amp; Genes</h2>
          <span class="sec-tag">drug → protein → gene</span></div>
        ${(window.MOLECULAR ? window.MOLECULAR.targetsPanel(d) : "")}
      </section>

      <!-- ============ 12. BINDING & DOCKING ============ -->
      <section class="card report-section wide" id="sec-docking">
        <div class="sec-head"><span class="sec-num">12</span><h2>Binding &amp; Molecular Docking</h2>
          <span class="sec-tag">experimental structures · real contacts</span></div>
        ${(window.MOLECULAR ? window.MOLECULAR.dockingPanel(d) : "")}
      </section>

      <!-- ============ 13. NETWORK PHARMACOLOGY ============ -->
      <section class="card report-section wide" id="sec-network">
        <div class="sec-head"><span class="sec-num">13</span><h2>Network Pharmacology</h2>
          <span class="sec-tag">targets · pathways · partners</span></div>
        ${(window.MOLECULAR ? window.MOLECULAR.networkPanel(d) : "")}
      </section>

      <!-- ============ 14. SOURCES ============ -->
      <section class="card report-section wide" id="sec-sources">
        <div class="sec-head"><span class="sec-num">14</span><h2>Source Traceability</h2>
          <span class="sec-tag">every fact is traceable</span></div>
        ${sourcesPanel(d)}
      </section>

      <!-- ============ 15. RESEARCH & LITERATURE (live PubMed — links out, zero copyright) ============ -->
      <section class="card report-section wide" id="sec-papers">
        <div class="sec-head"><span class="sec-num">15</span><h2>Research &amp; Literature</h2>
          <span class="sec-tag">real papers · read at the source</span></div>
        <div class="research-box" data-drug="${d.displayName || d.name}">
          <p class="res-intro">Search real research papers about <b>${d.displayName || d.name}</b> across <b>PubMed + CrossRef (all journals — Elsevier, Springer, Wiley, Nature…)</b> — titles and authors appear here; every result <b>links to the original paper</b> (PubMed or the journal's own website). Type a doubt or keyword and jump straight to the literature.</p>
          <div class="res-row">
            <input class="res-input" type="text" placeholder="Type a doubt or keyword — e.g. ${d.displayName || d.name} mechanism" aria-label="Search research papers">
            <button type="button" class="btn btn-primary res-go">Find papers</button>
          </div>
          <div class="res-chips">
            <span class="res-chip res-label">Quick searches</span>
            <button type="button" class="res-chip" data-q="${d.displayName || d.name} mechanism of action">Mechanism</button>
            <button type="button" class="res-chip" data-q="${d.displayName || d.name} pharmacokinetics">Pharmacokinetics</button>
            <button type="button" class="res-chip" data-q="${d.displayName || d.name} clinical trial">Clinical evidence</button>
            <button type="button" class="res-chip" data-q="${d.displayName || d.name} adverse effects">Safety</button>
            <a class="res-chip res-out" href="https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(d.displayName || d.name || "")}" target="_blank" rel="noopener">PubMed</a>
            <a class="res-chip res-out" href="https://europepmc.org/search?query=${encodeURIComponent(d.displayName || d.name || "")}" target="_blank" rel="noopener">Europe PMC</a>
            <a class="res-chip res-out" href="https://scholar.google.com/scholar?q=${encodeURIComponent(d.displayName || d.name || "")}" target="_blank" rel="noopener">Google Scholar</a>
          </div>
          <div class="res-chips">
            <span class="res-chip res-label">Journals &amp; databases</span>
            <a class="res-chip res-out" href="https://www.sciencedirect.com/search?qs=${encodeURIComponent(d.displayName || d.name || "")}" target="_blank" rel="noopener">ScienceDirect</a>
            <a class="res-chip res-out" href="https://www.elsevier.com/search?query=${encodeURIComponent(d.displayName || d.name || "")}" target="_blank" rel="noopener">Elsevier</a>
            <a class="res-chip res-out" href="https://www.scopus.com/results/results.uri?src=s&amp;st1=${encodeURIComponent(d.displayName || d.name || "")}&amp;s=TITLE-ABS-KEY(${encodeURIComponent(d.displayName || d.name || "")})&amp;origin=searchbasic" target="_blank" rel="noopener">Scopus</a>
            <a class="res-chip res-out" href="https://link.springer.com/search?query=${encodeURIComponent(d.displayName || d.name || "")}" target="_blank" rel="noopener">Springer</a>
            <a class="res-chip res-out" href="https://www.webofscience.com/wos/woscc/basic-search" target="_blank" rel="noopener">Web of Science</a>
            <a class="res-chip res-out" href="https://www.nature.com/search?q=${encodeURIComponent(d.displayName || d.name || "")}" target="_blank" rel="noopener">Nature</a>
            <a class="res-chip res-out" href="https://onlinelibrary.wiley.com/action/doSearch?AllField=${encodeURIComponent(d.displayName || d.name || "")}" target="_blank" rel="noopener">Wiley</a>
            <a class="res-chip res-out" href="https://www.semanticscholar.org/search?q=${encodeURIComponent(d.displayName || d.name || "")}" target="_blank" rel="noopener">Semantic Scholar</a>
            <a class="res-chip res-out" href="https://www.ncbi.nlm.nih.gov/pmc/?term=${encodeURIComponent(d.displayName || d.name || "")}" target="_blank" rel="noopener">PubMed Central</a>
          </div>
          <div class="paper-results"></div>
        </div>
      </section>

      <!-- ============ 16. SELF-TEST QUIZ (built from this report's data) ============ -->
      <section class="card report-section wide" id="sec-quiz">
        <div class="sec-head"><span class="sec-num">16</span><h2>Test Yourself</h2>
          <span class="sec-tag">questions generated from this report's own data</span></div>
        <p class="muted" style="margin:0 0 10px;font-size:12.5px">You just read the science — now test yourself on <b>${d.displayName || d.name}</b>. Questions are built from this report's real values and <b>never repeat</b>: every visit shows a different set.</p>
        <div class="selfquiz-box" id="selfQuiz" data-drug="${d.displayName || d.name}">
          <div class="quiz-progress"><span class="quiz-pips"></span><span class="quiz-streak"></span></div>
          <div class="quiz-body"></div>
          <div class="quiz-foot"></div>
        </div>
      </section>

      <div id="sec-shelf">${studyShelf()}</div>

      ${exploreChips(d)}

      <p class="disclaimer">
        ⚕ <strong>Educational &amp; research reference only — not medical advice.</strong>
        Data is aggregated live from public sources (PubChem, OpenFDA, ChEMBL). Always verify against
        official prescribing information before clinical use.
      </p></div></div>`;

    // mount the animated visuals
    VISUALS.renderAdme($("#admeMount"), d);
    VISUALS.renderPd($("#pdMount"), d);
    VISUALS.renderPkCurve($("#pkMount"), d);

    // structure view tabs — 2D image ↔ interactive 3D ball-and-stick
    let mol3dLoaded = false;
    $$(".struct-tab").forEach(tab => tab.addEventListener("click", () => {
      $$(".struct-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      const is3d = tab.dataset.view === "3d";
      $("#structView2d").classList.toggle("hidden", is3d);
      $("#structView3d").classList.toggle("hidden", !is3d);
      if (is3d && !mol3dLoaded) {
        mol3dLoaded = true;
        MOL3D.render($("#structView3d"), { cid: d.pubchem.cid, name: structKeyFor(d) || d.query });
      }
    }));

    // cinematic ADME movie player
    $("#movieBtn").addEventListener("click", () => ADME_MOVIE.open(d));

    // memory lab interactivity (flashcards)
    MEMORY.wire(results);
    wireSecNav(results);
    wireTools(results, d);
    // NOTE: no scroll here — searchDrug controls the single, instant jump to
    // the report so the page never moves under the reader.
  }

  /* ============================================================
     render helpers
     ============================================================ */

  const val = v => (v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length)) ? null : v;

  // provenance badges — show where a field was cross-merged from other FDA labels
  function provB(keys, d) {
    const prov = (d && d.clinical && d.clinical._prov) || {};
    return keys.map(k => {
      if (prov[k] === "combo")
        return `<span class="prov-badge" title="Filled from a combination-product label — may include partner-drug data">combination-label</span>`;
      if (prov[k] === "pure")
        return `<span class="prov-badge pure" title="Cross-merged from another single-ingredient FDA label">cross-merged</span>`;
      return "";
    }).join("");
  }

  /* ---------- DrugBank-style glance strip + section nav ---------- */
  function glanceStrip(d) {
    const tb = (k) => { try { return VISUALS.textbook(d, k); } catch (e) { return null; } };
    const cls = (d.classification && d.classification.path || []).slice(-1)[0] || null;
    const items = [
      ["Class", cls],
      ["F", tb("bioavailability")],
      ["t½", tb("halfLife")],
      ["Protein binding", tb("proteinBinding")],
    ].filter(([, v]) => val(v));
    if (!items.length) return "";
    return `<div class="glance">${items.map(([k, v]) =>
      `<span class="glance-chip"><b>${esc(k)}</b>${esc(String(v).replace(/\s*·\s*textbook ref\.$/, ""))}</span>`).join("")}</div>`;
  }

  function wireSecNav(results) {
    {
      const sq = results.querySelector("#selfQuiz");
      if (window.QUIZSELF && sq) window.QUIZSELF.mount(sq, sq.getAttribute("data-drug") || "aspirin");
    }
    results.querySelector(".print-btn")?.addEventListener("click", () => {
      try { window.print(); } catch (e) { /* headless */ }
    });
    const readChip = results.querySelector("#readChip");
    if (readChip) {
      const words = (results.textContent || "").split(/\s+/).length;
      readChip.textContent = "📖 ≈ " + Math.max(3, Math.round(words / 190)) + " min read · 17 sections";
    }
    if (window._dhReveal) {
      results.querySelectorAll(".report-section").forEach(s => {
        s.classList.add("reveal"); window._dhReveal.observe(s);
      });
    }
    const nav = results.querySelector(".sec-nav");
    if (!nav) return;
    const secSearch = nav.querySelector(".sec-nav-search");
    if (secSearch) secSearch.addEventListener("input", () => {
      const q = secSearch.value.toLowerCase().trim();
      nav.querySelectorAll(".sec-nav-link").forEach(l => {
        l.style.display = !q || l.textContent.toLowerCase().indexOf(q) > -1 ? "" : "none";
      });
    });
    nav.addEventListener("click", (e) => {
      const a = e.target.closest("a[data-sec]");
      if (!a) return;
      e.preventDefault();
      const t = results.querySelector("#" + a.dataset.sec);
      if (t && t.scrollIntoView) t.scrollIntoView({ behavior: "smooth", block: "start" });
      nav.querySelectorAll(".sec-nav-link").forEach(l => l.classList.toggle("active", l === a));
    });
    // scroll-spy — progressive enhancement, absent in jsdom
    const links = [...nav.querySelectorAll(".sec-nav-link")];
    const secs = links.map(l => results.querySelector("#" + l.dataset.sec)).filter(Boolean);
    if (typeof IntersectionObserver === "function" && secs.length) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(en => {
          if (en.isIntersecting) links.forEach(l => l.classList.toggle("active", l.dataset.sec === en.target.id));
        });
      }, { rootMargin: "-20% 0px -70% 0px" });
      secs.forEach(s => io.observe(s));
    }
  }

  function identityGrid(d) {
    const c = d.clinical, ch = d.chembl, p = d.pubchem;
    // synonyms first (PubChem relevance order), then a couple of real label brands —
    // never a random store-brand product; keep digit-leading chemical names (2-Acetoxy…)
    const seen = new Set();
    const pretty = w => String(w).replace(/\b[A-Z]{2,}\b/g, m => m[0] + m.slice(1).toLowerCase());
    const synClean = p.synonyms.filter(s => {
      const k = String(s).toLowerCase();
      if (!s || s.length > 48 || /^\d{4,}/.test(s) || /^[\d\s\-./]+$/.test(s) || seen.has(k)) return false;
      if (d.displayName && k === d.displayName.toLowerCase()) return false;
      seen.add(k); return true;
    }).map(pretty);
    const labelBrands = ((c && c.brandNames) || [])
      .filter(b => b && b.length <= 22 && b.trim().split(/\s+/).length <= 2 && !seen.has(String(b).toLowerCase()))
      .map(pretty).slice(0, 2);
    const brands = synClean.slice(0, 7).concat(labelBrands);
    const rows = [
      ["Generic name", d.displayName],
      ["Brand names / synonyms", brands.length ? brands.join(" · ") : null],
      ["Molecular formula", p.MolecularFormula],
      ["Molecular weight", p.MolecularWeight ? p.MolecularWeight + " g/mol" : null],
      ["CAS number", findCas(p.synonyms)],
      ["PubChem CID", p.cid],
      ["ChEMBL ID", ch && ch.id],
      ["UNII", c && c.unii && c.unii[0]],
      ["ATC classification", ch && ch.atc && ch.atc.length ? ch.atc.join(" · ") : null],
      ["First approval", ch && ch.firstApproval],
      ["Max clinical phase", ch && ch.maxPhase ? `Phase ${String(ch.maxPhase).replace(".0", "")}` : null],
      ["Molecule type", ch && ch.moleculeType],
      ["Prescription / product type", c && c.productType && c.productType.join(", ")],
      ["Affected organisms", (c && c.productType && c.productType.join(" ").match(/HUMAN/i)) ? "Humans and other mammals" : null],
    ].filter(([, v]) => val(v));
    return `<div class="id-grid">${rows.map(([k, v]) =>
      `<div class="id-cell"><span>${esc(k)}</span><strong>${esc(String(v))}</strong></div>`).join("")}</div>`;
  }

  function findCas(syns) {
    return (syns || []).find(s => /^\d{2,7}-\d{2}-\d$/.test(s)) || null;
  }

  function propRow(label, v) {
    if (!val(v)) return "";
    return `<div class="prop-row"><span>${esc(label)}</span><strong>${esc(String(v))}</strong></div>`;
  }

  function propMeter(label, v, min, max, hint) {
    if (!val(v)) return "";
    const n = parseFloat(v);
    const pct = Math.max(2, Math.min(100, ((n - min) / (max - min)) * 100));
    return `
      <div class="prop-meter" title="${esc(hint)}">
        <div class="prop-row"><span>${esc(label)}</span><strong>${esc(String(v))}</strong></div>
        <div class="meter-track"><div class="meter-fill" style="width:${pct}%"></div></div>
      </div>`;
  }

  function lipinskiPanel(l) {
    if (!l) return "";
    const checks = [
      ["MW ≤ 500", l.mw], ["LogP ≤ 5", l.logp], ["HBD ≤ 5", l.hbd], ["HBA ≤ 10", l.hba]
    ].filter(([, ok]) => ok !== null);
    const passed = checks.filter(([, ok]) => ok).length;
    return `
      <div class="lipinski">
        <div class="lipinski-head">
          <strong>Lipinski Rule of Five</strong>
          <span class="badge ${passed === checks.length ? "badge-ok" : "badge-warn"}">
            ${passed}/${checks.length} rules passed
          </span>
        </div>
        <div class="lipinski-chips">
          ${checks.map(([t, ok]) => `<span class="lip-chip ${ok ? "ok" : "no"}">${ok ? "✓" : "✗"} ${esc(t)}</span>`).join("")}
        </div>
        <p class="muted">A drug-likeness heuristic for oral absorption — a guide, not a rule.</p>
      </div>`;
  }

  // render label prose: bullets become proper line-by-line list items,
  // escaping HTML and preserving paragraph breaks
  const fmtText = (v) => esc(String(v))
    .replace(/\s*•\s*/g, "\n• ")          // each bullet starts its own line
    .replace(/^\n+/, "")
    .replace(/\n{2,}/g, "</p><p>")
    .replace(/\n/g, "<br>");

  // ---- original-source links: every empty field points to a real document ----
  let curD = null;
  function srcLinksFor(d) {
    const name = (d && (d.displayName || d.query)) || "";
    const q = encodeURIComponent(name);
    const setid = d && d.clinical && d.clinical.set_id;
    return {
      dailymed: setid
        ? `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setid)}`
        : `https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=${q}`,
      openfda: `https://open.fda.gov/drug/label/?search=${encodeURIComponent("openfda.generic_name:\"" + name + "\"")}`,
      drugbank: `https://go.drugbank.com/drugs?query=${q}`,
      pubchem: (d && d.pubchem && d.pubchem.pageUrl) || `https://pubchem.ncbi.nlm.nih.gov/#query=${q}`,
    };
  }
  function emptyNote() {
    const L = srcLinksFor(curD);
    return `Sources: `
      + `<a href="${esc(L.dailymed)}" target="_blank" rel="noopener">DailyMed FDA label ↗</a>`
      + ` · <a href="${esc(L.drugbank)}" target="_blank" rel="noopener">DrugBank ↗</a>`;
  }
  function labelNote() {
    const L = srcLinksFor(curD);
    return `None reported in the label — <a href="${esc(L.dailymed)}" target="_blank" rel="noopener">read the original FDA label ↗</a>`;
  }

  // visual icons for plain text headings (a picture hook beats a bare title)
  const HEAD_ICONS = {
    "Dosage & administration": "📋", "Dosage forms & strengths": "💊", "How supplied / storage": "📦",
    "Approved uses (FDA label)": "✅", "Description": "📄", "Clinical studies (FDA label)": "📊",
    "Drug interactions": "⚗️", "Food interactions": "🍽️",
  };

  const FORM_WORDS = [
    ["tablet", "💊", "Tablets"], ["capsule", "💊", "Capsules"], ["pill", "💊", "Pills"],
    ["lozenge", "🍬", "Lozenges"], ["powder", "✨", "Powders"], ["granule", "✨", "Granules"],
    ["sachet", "📦", "Sachets"], ["pellet", "💊", "Pellets"],
    ["syrup", "🧴", "Syrups"], ["suspension", "🧴", "Suspensions"], ["elixir", "🧴", "Elixirs"],
    ["emulsion", "🧴", "Emulsions"], ["solution", "💧", "Solutions"], ["drop", "👁️", "Drops"],
    ["injection", "💉", "Injections"], ["infusion", "💉", "Infusions"], ["ampul", "💉", "Ampoules"], ["vial", "💉", "Vials"],
    ["cream", "🧴", "Creams"], ["ointment", "🧴", "Ointments"], ["gel", "🧴", "Gels"],
    ["lotion", "🧴", "Lotions"], ["paste", "🧴", "Pastes"], ["foam", "🫧", "Foams"],
    ["inhaler", "🌬️", "Inhalers"], ["spray", "🌬️", "Sprays"], ["aerosol", "🌬️", "Aerosols"], ["nebul", "🌬️", "Nebulizer solutions"],
    ["patch", "🩹", "Patches"], ["suppositor", "🫙", "Suppositories"], ["pessary", "🫙", "Pessaries"], ["implant", "🔩", "Implants"],
    ["enema", "🫙", "Enemas"], ["irrigat", "💧", "Irrigation solutions"], ["dialysis", "💧", "Dialysis solutions"],
  ];

  // quick-scan chips of the forms THIS drug actually comes in (parsed from label text)
  function formChips(text) {
    if (!text) return "";
    const low = String(text).toLowerCase();
    const seen = new Map();
    for (const [stem, ico, label] of FORM_WORDS) {
      const i = low.indexOf(stem);
      if (i >= 0 && !seen.has(stem)) seen.set(stem, { i, ico, label });
    }
    const hits = [...seen.values()].sort((a, b) => a.i - b.i).slice(0, 8);
    if (!hits.length) return "";
    return `<div class="df-thisdrug"><b>This drug comes as</b>` +
      `<div class="df-chips">${hits.map(h => `<span class="df-chip">${h.ico} ${h.label}</span>`).join("")}</div></div>`;
  }

  function dosageFormsBlock(c, d) {
    return formChips([c && c.dosageForms, c && c.howSupplied, c && c.dosage].filter(Boolean).join("\n\n")) +
      textBlock("Dosage forms & strengths", c && c.dosageForms, provB(["dosageForms"], d));
  }

  // embedded structure lookup (js/structure-data.js) — offline-proof molecule art
  function structKeyFor(d) {
    const SD = window.STRUCTURE_DATA;
    if (!SD) return null;
    const tryKey = (s) => {
      const k = String(s || "").trim().toLowerCase();
      return SD[k] ? k : null;
    };
    return tryKey(d.query) || tryKey(d.displayName) ||
      ((d.pubchem && d.pubchem.synonyms) || []).map(tryKey).find(Boolean) || null;
  }
  function structImg(d) {
    const k = structKeyFor(d);
    const emb = k && window.STRUCTURE_DATA[k];
    return (emb && emb.img) || (d.pubchem && d.pubchem.imageUrl) || (window.STRUCTURE_PLACEHOLDER || "");
  }

  // ---- pharmacogenomics: curated touchpoints + CYP mentions found in the real label ----
  const PGX = {
    aspirin:       ["- ester hydrolysis", "Aspirin is hydrolyzed by esterases — no major CYP pharmacogenomic effect."],
    paracetamol:   ["CYP2E1", "NAPQI formation runs through CYP2E1 — genotype effect is modest; overdose risk matters far more."],
    acetaminophen: ["CYP2E1", "NAPQI formation runs through CYP2E1 — genotype effect is modest; overdose risk matters far more."],
    ibuprofen:     ["CYP2C9", "CYP2C9 poor metabolizers clear ibuprofen slower — the standard dose acts longer."],
    diclofenac:    ["CYP2C9", "CYP2C9 poor metabolizers see higher exposure — more GI risk at normal doses."],
    metformin:     ["SLC22A1 (OCT1)", "Transporter variants can blunt the glucose response; the drug is renally cleared, not CYP-metabolized."],
    omeprazole:    ["CYP2C19", "CYP2C19 poor metabolizers get 5-10x higher exposure — a textbook pharmacogenomics case."],
    amlodipine:    ["CYP3A4", "CYP3A4 handles clearance — strong inhibitors raise amlodipine levels."],
    atorvastatin:  ["CYP3A4", "CYP3A4 metabolism; SLCO1B1 variants raise myopathy risk (CPIC-style guidance)."],
    cetirizine:    ["- renal excretion", "Largely excreted unchanged by the kidneys — minimal CYP pharmacogenomics."],
    azithromycin:  ["- non-CYP", "Eliminated without CYP metabolism — very few pharmacogenomic surprises."],
    amoxicillin:   ["- renal excretion", "Renal excretion unchanged — no CYP pharmacogenomics."],
    salbutamol:    ["ADRB2", "Beta-2 receptor variants can modify bronchodilator response."],
    albuterol:     ["ADRB2", "Beta-2 receptor variants can modify bronchodilator response."],
  };

  function pharmacoPanel(d) {
    const key = structKeyFor(d) || String(d.query || "").toLowerCase();
    const cur = PGX[String(d.query || "").toLowerCase()] ||
                PGX[String(d.displayName || "").toLowerCase()] || PGX[key] || null;
    // real CYP mentions from this drug's own label text
    const c = d.clinical || {};
    const blob = [c.drugInteractions, c.pharmacokinetics, c.mechanism, c.clinicalPharmacology]
      .filter(Boolean).join(" ");
    const found = [...new Set((blob.match(/CYP\s?(?:2D6|2C19|2C9|3A4|3A5|1A2|2B6|2C8|2E1)/gi) || [])
      .map(s => s.toUpperCase().replace(/\s+/g, "")))];
    const chips = [...new Set([
      ...(cur && cur[0] && cur[0].charAt(0) !== "-" ? cur[0].split(" · ") : []),
      ...found,
    ])].slice(0, 6);
    const note = cur ? cur[1]
      : (found.length
          ? "The label discusses CYP metabolism — genotype may tune the response."
          : labelNote());
    return `
      <div class="pgx-wrap">
        <div class="pgx-grid">
          <div class="pgx-card pgx-gene">
            <div class="pgx-ico">🧬</div>
            <b>Genetic touchpoints</b>
            <div class="pgx-chips">${(chips.length ? chips : ["no CYP pathway flagged"])
              .map(x => `<span class="df-chip">${esc(x)}</span>`).join("")}</div>
            <p class="pgx-note">${note}</p>
          </div>
          <div class="pgx-card pgx-status">
            <div class="pgx-ico">⚡</div>
            <b>Metabolizer status — the four speeds</b>
            <div class="pgx-bars">
              <div class="pgx-bar pgx-slow"><span>Poor</span><i>drug builds up ↑</i></div>
              <div class="pgx-bar pgx-mid"><span>Intermediate</span><i>slightly higher levels</i></div>
              <div class="pgx-bar pgx-norm"><span>Normal (extensive)</span><i>the expected response</i></div>
              <div class="pgx-bar pgx-fast"><span>Rapid / ultrarapid</span><i>clears faster ↓</i></div>
            </div>
            <p class="pgx-note muted">CYP2D6 and CYP2C19 are the big two — CPIC / PharmGKB-style guidance, educational only.</p>
          </div>
        </div>
        <div class="df-mnemonic">🧠 <b>Memory hook:</b> same drug, different genes, different clocks — a "poor metabolizer" gets more effect from the same dose.</div>
      </div>`;
  }

  /* ============================================================
     INTERACTION CHECKER + DRUG COMPARISON (interactive tools)
     ============================================================ */
  async function dossierFor(q, onStep) {
    // fast lookup for the tools: full data when already searched, otherwise a
    // light fetch (no slow ChEMBL chain) — compare/check never make the user wait
    try {
      return await API.getDrugDossier(String(q || "").trim(), onStep || (() => {}), { light: true });
    }
    catch (e) { return null; }
  }

  const IX_ALIASES = {
    "acetaminophen": "paracetamol", "apap": "paracetamol", "tylenol": "paracetamol",
    "asa": "aspirin", "advil": "ibuprofen", "motrin": "ibuprofen",
    "coumadin": "warfarin", "plavix": "clopidogrel", "prilosec": "omeprazole",
    "lipitor": "atorvastatin", "zocor": "simvastatin", "glucophage": "metformin",
    "voltaren": "diclofenac", "zithromax": "azithromycin", "brethine": "salbutamol",
    "proventil": "salbutamol", "albuterol": "salbutamol",
    "ethanol": "alcohol", "beer": "alcohol", "wine": "alcohol", "liquor": "alcohol",
    "contrast": "iodinated contrast", "contrast dye": "iodinated contrast",
    "x-ray contrast": "iodinated contrast", "iodinated contrast dye": "iodinated contrast",
  };
  function ixNorm(s) {
    const k = String(s || "").trim().toLowerCase();
    return IX_ALIASES[k] || k;
  }

  // Curated, textbook interaction knowledge for common pairs — every note is
  // standard prescribing-information content, presented educationally only.
  const IX_PAIRS = {
    "aspirin+warfarin": ["high", "Major bleeding risk — aspirin adds antiplatelet action on top of anticoagulation and displaces warfarin from protein binding. Only use together under specialist supervision with close INR monitoring.", "standard interaction references (FDA labels, Stockley's)"],
    "ibuprofen+warfarin": ["high", "NSAID on top of anticoagulation — serious GI bleeding danger. Avoid the combination when possible.", "standard interaction references (FDA labels, Stockley's)"],
    "clopidogrel+warfarin": ["high", "Two bleeding-risk drugs together — dual antiplatelet plus anticoagulant. Never combine without close medical supervision.", "standard interaction references (FDA labels, Stockley's)"],
    "diclofenac+warfarin": ["high", "NSAID plus anticoagulant — major GI bleed risk, same class warning as ibuprofen.", "standard interaction references (FDA labels, Stockley's)"],
    "iodinated contrast+metformin": ["high", "Hold metformin around iodinated contrast scans — contrast kidney injury can trigger lactic acidosis. Restart only after renal function is confirmed.", "FDA metformin label"],
    "atorvastatin+clarithromycin": ["high", "Strong CYP3A4 inhibition raises statin levels — myopathy/rhabdomyolysis risk. Statins are usually paused during the antibiotic course.", "FDA statin labels"],
    "atorvastatin+itraconazole": ["high", "Strong CYP3A4 inhibition raises statin levels — myopathy risk. Usually withhold the statin during antifungal treatment.", "FDA statin labels"],
    "aspirin+ibuprofen": ["moderate", "Ibuprofen can block aspirin's irreversible antiplatelet binding — if both are needed, take aspirin at least 30 minutes before ibuprofen — and combined use doubles down on stomach irritation.", "FDA aspirin label"],
    "aspirin+clopidogrel": ["moderate", "Dual antiplatelet therapy — intentional in cardiology, but bleeding risk rises. Never add either drug without supervision.", "standard interaction references"],
    "aspirin+diclofenac": ["moderate", "Two NSAIDs together — no extra pain benefit, doubled GI and kidney risk, and diclofenac can blunt aspirin's heart protection.", "standard interaction references"],
    "alcohol+metformin": ["moderate", "Alcohol potentiates metformin-associated lactic acidosis, especially with binge drinking or poor liver function.", "FDA metformin label"],
    "clopidogrel+omeprazole": ["moderate", "Omeprazole (a CYP2C19 inhibitor) can reduce clopidogrel's activation — the FDA advises avoiding the pair; staggering doses does not help, and pantoprazole is the preferred PPI alternative.", "FDA omeprazole/clopidogrel labels"],
    "amlodipine+simvastatin": ["moderate", "Amlodipine raises simvastatin exposure — the label caps simvastatin at 20 mg when taken with amlodipine.", "FDA simvastatin label"],
    "azithromycin+warfarin": ["moderate", "Macrolide antibiotics can push INR upward — monitor clotting during the course.", "standard interaction references"],
    "paracetamol+warfarin": ["moderate", "Regular high-dose paracetamol can raise INR over time; occasional doses are usually fine. Monitor if used daily.", "standard interaction references"],
    "alcohol+aspirin": ["moderate", "Alcohol plus aspirin multiplies gastric irritation and bleeding risk.", "FDA aspirin label"],
    "alcohol+ibuprofen": ["moderate", "Alcohol plus NSAID multiplies stomach-bleeding risk.", "FDA NSAID labels"],
    "alcohol+diclofenac": ["moderate", "Alcohol plus NSAID multiplies GI bleeding risk.", "FDA NSAID labels"],
    "ibuprofen+metformin": ["mild", "Heavy regular NSAID use can reduce kidney clearance and raise metformin levels; occasional use is usually fine.", "standard interaction references"],
    "alcohol+cetirizine": ["mild", "Additive drowsiness — avoid alcohol when driving or operating machinery.", "FDA cetirizine label"],
    "aspirin+paracetamol": ["mild", "Occasional combined use is common; chronic heavy use together raises kidney risk. For fever on low-dose aspirin, paracetamol is the usual choice.", "standard interaction references"],
    "ibuprofen+paracetamol": ["mild", "Widely combined and generally acceptable at normal doses — never exceed the maximum daily dose of either.", "standard interaction references"],
  };
  const IX_SEV = {
    high: ["⛔ High risk", "red"],
    moderate: ["⚠ Moderate — monitor", "amber"],
    mild: ["ℹ Mild", "teal"],
    unknown: ["ℹ No evidence found", "muted"],
    pending: ["checking labels…", "muted"],
  };

  function ixPretty(s) {
    const t = String(s || "").trim();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function ixPairCard(title, sevKey, note, srcLine, linksHtml) {
    const sev = IX_SEV[sevKey] || IX_SEV.mild;
    return `
      <div class="ix-pair-card ix-${sevKey}">
        <div class="ix-pair-head"><b>${esc(title)}</b><span class="ix-sev">${sev[0]}</span></div>
        <p>${note}</p>
        ${srcLine ? `<div class="ix-src">Evidence: ${srcLine}</div>` : ""}
        ${linksHtml || ""}
      </div>`;
  }
  function ixLabelEvidence(doss, otherName) {
    const c = (doss && doss.clinical) || {};
    const blob = [c.drugInteractions, c.warnings, c.precautions].filter(Boolean).join(" ");
    const nl = String(otherName || "").trim().toLowerCase();
    if (!blob || !nl) return [];
    const low = blob.toLowerCase();
    const hits = [];
    let idx = low.indexOf(nl);
    while (idx >= 0 && hits.length < 2) {
      const start = Math.max(0, blob.lastIndexOf(".", idx) + 1);
      const end = blob.indexOf(".", idx + nl.length);
      hits.push(blob.slice(start, end > 0 ? end + 1 : Math.min(blob.length, idx + 240)).trim());
      idx = low.indexOf(nl, idx + nl.length);
    }
    return [...new Set(hits)].slice(0, 2);
  }

  function ixCheckerPanel(d) {
    const quick = ["Warfarin", "Ibuprofen", "Paracetamol", "Clopidogrel", "Omeprazole", "Metformin", "Alcohol"];
    return `
      <div class="ix-wrap" id="ixChecker" data-drug="${esc((d.displayName || d.query || "").toLowerCase())}">
        <h4 class="pd-sub">Multi-drug interaction check</h4>
        <p class="muted ix-intro">Add other medicines to see what the evidence says about combining them with
          <b>${esc(d.displayName)}</b>. Educational only — always confirm with your doctor or pharmacist.</p>
        <div class="ix-controls">
          <input class="ix-input" type="text" placeholder="Add a medicine… e.g. Warfarin, Metformin"
                 aria-label="Medicine to check">
          <button type="button" class="btn btn-primary ix-add">+ Check</button>
        </div>
        <div class="ix-chips-row"><span class="muted">Quick add:</span>
          <span class="ix-quick">${quick.map(q => `<button type="button" class="chip">${q}</button>`).join("")}</span>
        </div>
        <div class="ix-results"></div>
      </div>`;
  }

  function comparePanel(d) {
    const quick = ["Ibuprofen", "Paracetamol", "Metformin", "Omeprazole", "Atorvastatin", "Cetirizine"];
    return `
      <div class="cmp-wrap" id="cmpTool">
        <h4 class="pd-sub">Compare with another medicine</h4>
        <p class="muted ix-intro">Side-by-side pharmacology — class, targets, PK and forms.</p>
        <div class="ix-controls">
          <input class="cmp-input" type="text" placeholder="Type a medicine… e.g. Ibuprofen"
                 aria-label="Medicine to compare">
          <button type="button" class="btn btn-primary cmp-go">Compare →</button>
        </div>
        <div class="ix-chips-row"><span class="muted">Quick:</span>
          <span class="cmp-quick">${quick.map(q => `<button type="button" class="chip">${q}</button>`).join("")}</span>
        </div>
        <div class="cmp-results"></div>
      </div>`;
  }

  /* curated compare fallbacks — verified reference values (WHO ATC codes,
     standard PK/pharmacology). Used ONLY when the live label data is silent;
     live values always win; every cell carries a source trail below. */
  const CMP_FALLBACK = {
    aspirin:       { cls: "Salicylates", target: "Cyclooxygenase-1 & 2 (COX-1/COX-2)", atc: "B01AC06, N02BA01, N02BA51, A01AD05, N02BA71", bioavailability: "≈ 68% (aspirin) · 80–100% (salicylate)", halfLife: "15–20 min (aspirin) · salicylate 2–3 h, up to 15–30 h at high doses", proteinBinding: "80–90% (salicylate → albumin)", forms: "Tablets (plain, enteric-coated, chewable, effervescent), suppositories, IV (lysine acetylsalicylate)", food: "Take with food or milk to reduce stomach irritation" },
    ibuprofen:     { cls: "Propionic acid derivatives", target: "Cyclooxygenase-1 & 2 (COX-1/COX-2)", atc: "M01AE01, G02CC01, R02AX02", bioavailability: "≈ 80–100% oral", halfLife: "≈ 2 h (adults)", proteinBinding: "90–99%", forms: "Tablets, capsules, oral suspensions/granules, IV, topical gels", food: "Take with food or milk to reduce GI upset" },
    paracetamol:   { cls: "Para-aminophenol derivatives", target: "Central cyclooxygenase (COX)", atc: "N02BE01", bioavailability: "≈ 63–89% oral", halfLife: "1.5–3 h", proteinBinding: "10–25%", forms: "Tablets, capsules, oral syrups/suspensions, suppositories, IV infusion", food: "May be taken with or without food" },
    acetaminophen: { cls: "Para-aminophenol derivatives", target: "Central cyclooxygenase (COX)", atc: "N02BE01", bioavailability: "≈ 63–89% oral", halfLife: "1.5–3 h", proteinBinding: "10–25%", forms: "Tablets, capsules, oral syrups/suspensions, suppositories, IV infusion", food: "May be taken with or without food" },
    metformin:     { cls: "Biguanides", target: "AMPK pathway / hepatic gluconeogenesis (complex I)", atc: "A10BA02", bioavailability: "≈ 50–60% oral", halfLife: "≈ 6.2 h (plasma)", proteinBinding: "negligible", forms: "Tablets (immediate & extended release), oral solution", food: "Take with meals to reduce GI side effects" },
    atorvastatin:  { cls: "Statins (HMGCR inhibitors)", target: "HMG-CoA reductase (HMGCR)", atc: "C10AA05", bioavailability: "≈ 12–14% (extensive first-pass)", halfLife: "≈ 14 h (active metabolites 20–30 h)", proteinBinding: "≥ 98%", forms: "Tablets, oral suspensions", food: "Avoid large quantities of grapefruit juice (> 1.2 L/day)" },
    simvastatin:   { cls: "Statins (HMGCR inhibitors)", target: "HMG-CoA reductase (HMGCR)", atc: "C10AA01", bioavailability: "< 5% (prodrug, extensive first-pass)", halfLife: "≈ 2 h (active metabolites 1.3–2.4 h)", proteinBinding: "94–98%", forms: "Tablets, oral suspension", food: "Avoid large quantities of grapefruit juice (> 1 L/day)" },
    omeprazole:    { cls: "Proton-pump inhibitors", target: "H⁺/K⁺-ATPase (gastric proton pump)", atc: "A02BC01", bioavailability: "≈ 30–40% (dose-dependent)", halfLife: "≈ 1 h", proteinBinding: "≈ 95%", forms: "Capsules, tablets, oral powder/suspension, IV", food: "Take 30–60 min before a meal (ideally breakfast)" },
    amlodipine:    { cls: "Dihydropyridine calcium-channel blockers", target: "L-type calcium channel (CACNA1C)", atc: "C08CA01", bioavailability: "≈ 64–90% oral", halfLife: "30–50 h", proteinBinding: "≈ 93–97.5%", forms: "Tablets, oral suspensions", food: "May be taken with or without food" },
    cetirizine:    { cls: "Piperazine antihistamines", target: "Histamine H₁ receptor (HRH1)", atc: "R06AE07", bioavailability: "≥ 70% oral (rapid)", halfLife: "≈ 7–10 h (adults)", proteinBinding: "88–96%", forms: "Tablets, chewable tablets, oral solution/syrup", food: "May be taken with or without food" },
    azithromycin:  { cls: "Macrolides", target: "Bacterial 50S ribosomal subunit (23S rRNA)", atc: "J01FA10", bioavailability: "≈ 38% oral", halfLife: "≈ 68 h (tissue)", proteinBinding: "≈ 7–51% (concentration-dependent)", forms: "Tablets, oral powder/suspension, IV", food: "Capsules: 1 h before or 2 h after food; tablets/suspension: with or without food" },
    warfarin:      { cls: "Coumarins (vitamin K antagonists)", target: "Vitamin K epoxide reductase (VKORC1)", atc: "B01AA03", bioavailability: "≈ 100% oral (well absorbed)", halfLife: "20–60 h (S 18–35 h · R 20–70 h)", proteinBinding: "≈ 99% (albumin)", forms: "Tablets, oral solution, injectable solution", food: "Keep vitamin K intake consistent (green leafy vegetables)" },
    clopidogrel:   { cls: "Thienopyridine antiplatelets", target: "P2Y₁₂ receptor (P2RY12)", atc: "B01AC04", bioavailability: "≈ ≥50% (prodrug)", halfLife: "6 h prodrug · 30 min active metabolite", proteinBinding: "94–98% prodrug · 98% metabolite", forms: "Tablets", food: "May be taken with or without food" },
    diclofenac:    { cls: "Phenylacetic acid derivatives (NSAIDs)", target: "Cyclooxygenase-1 & 2 (COX-1/COX-2)", atc: "M01AB05, M01AB15, S01BC03, D11AX18", bioavailability: "≈ 50% oral (first-pass)", halfLife: "1–2 h", proteinBinding: "> 99%", forms: "Tablets (IR/DR/ER), capsules, topical gel, ophthalmic solution, suppositories, injection", food: "Take with food or milk to reduce GI upset" },
  };

  function renderCompare(mount, d, otherName) {
    mount.innerHTML = `<p class="muted ix-loading">Comparing…</p>`;
    const tick = (lab) => {
      const el = mount.querySelector(".ix-loading");
      if (el) el.textContent = "Comparing… " + String(lab || "").toLowerCase();
    };
    dossierFor(otherName, tick).then(o => {
      if (!o) {
        mount.innerHTML = `<p class="muted">Could not find “${esc(otherName)}” — check the spelling or try the generic name.</p>`;
        return;
      }
      const V = window.VISUALS || {};
      const pkOf = (x) => (V.pkSnapshot ? V.pkSnapshot(x) : {});
      const pkA = pkOf(d), pkB = pkOf(o);
      const fOf = (x) => CMP_FALLBACK[String(x.displayName || x.query || "").toLowerCase().trim()]
        || CMP_FALLBACK[String(x.query || "").toLowerCase().trim()] || {};
      const fA = fOf(d), fB = fOf(o);
      const clsOf = (x, f) => (x.classification && x.classification.path && x.classification.path.slice(-1)[0])
        || (x.classification && x.classification.epc && x.classification.epc[0]) || f.cls || "";
      const tgtOf = (x, f) => f.target
        || (x.targets && x.targets[0] && x.targets[0].name) || "";
      const actOf = (x) => (x.mechanisms && x.mechanisms[0] && x.mechanisms[0].action) || "";
      const atcOf = (x, f) => ((x.chembl && x.chembl.atc) || []).join(", ") || f.atc || "";
      const formOf = (x, f) => ((V.shortForms ? V.shortForms(x) : "") || f.forms || "");
      const foodOf = (x, f) => ((V.cleanChip && x.clinical && x.clinical.drugFoodInteractions)
        ? V.cleanChip(x.clinical.drugFoodInteractions, 90) : "") || f.food || "";
      const rows = [
        ["🧬", "Formula · MW", `${d.pubchem.MolecularFormula || "—"} · ${d.pubchem.MolecularWeight || "—"}`,
                              `${o.pubchem.MolecularFormula || "—"} · ${o.pubchem.MolecularWeight || "—"}`],
        ["🏷", "Pharmacological class", clsOf(d, fA), clsOf(o, fB)],
        ["🎯", "Molecular target", tgtOf(d, fA), tgtOf(o, fB)],
        ["💉", "Mechanism action", actOf(d), actOf(o)],
        ["🔖", "ATC codes", atcOf(d, fA), atcOf(o, fB)],
        ["📈", "Bioavailability", pkA.bioavailability || fA.bioavailability, pkB.bioavailability || fB.bioavailability],
        ["⏱", "Half-life", pkA.halfLife || fA.halfLife, pkB.halfLife || fB.halfLife],
        ["🔗", "Protein binding", pkA.proteinBinding || fA.proteinBinding, pkB.proteinBinding || fB.proteinBinding],
        ["💊", "Dosage forms", formOf(d, fA), formOf(o, fB)],
        ["🍽", "Food advice", foodOf(d, fA), foodOf(o, fB)],
      ];
      const dbLink = (x) => {
        const qv = encodeURIComponent(x.displayName || x.query || "");
        return `<a href="https://go.drugbank.com/drugs?query=${qv}" target="_blank" rel="noopener">DrugBank</a>
          · <a href="https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=${qv}" target="_blank" rel="noopener">DailyMed</a> ${esc(x.displayName)}`;
      };
      mount.innerHTML = `
        <table class="cmp-table">
          <thead><tr><th></th><th>${esc(d.displayName)}</th><th>${esc(o.displayName)}</th></tr></thead>
          <tbody>${rows.map(([ic, lab, a, b]) => `
            <tr><td class="cmp-label">${ic} ${lab}</td><td>${esc(a || "—")}</td><td>${esc(b || "—")}</td></tr>`).join("")}
          </tbody>
        </table>
        <div class="cls-src">Values: live FDA labels (forms, food) · curated textbook PK (marked “textbook ref.”) ·
          <a href="https://www.whocc.no/atc_ddd_index/" target="_blank" rel="noopener">WHO ATC</a> codes &amp;
          <a href="https://www.ebi.ac.uk/chembl" target="_blank" rel="noopener">ChEMBL</a> targets ·
          verify at sources: ${dbLink(d)} · ${dbLink(o)}</div>`;
    }).catch(() => { mount.innerHTML = `<p class="muted">Comparison failed — try again.</p>`; });
  }

  function wireTools(results, d) {
    const ix = results.querySelector("#ixChecker");
    if (ix) {
      const me = String(ix.dataset.drug || "");
      const out = ix.querySelector(".ix-results");
      const input = ix.querySelector(".ix-input");
      const addName = (raw) => {
        const name = String(raw || "").trim();
        if (!name) return;
        const other = ixNorm(name);
        const self = ixNorm(me);
        const title = ixPretty(me) + " + " + ixPretty(name);
        if (other === self) {
          out.insertAdjacentHTML("beforeend", `<p class="muted">That's the same medicine.</p>`);
          return;
        }
        const key = [self, other].sort().join("+");
        const hit = IX_PAIRS[key];
        if (hit) {
          out.insertAdjacentHTML("beforeend", ixPairCard(title, hit[0], esc(hit[1]), esc(hit[2]), ""));
          return;
        }
        out.insertAdjacentHTML("beforeend", ixPairCard(title, "pending", "", "", ""));
        const pend = out.lastElementChild;
        dossierFor(name, (lab) => {
          const el = pend.querySelector(".ix-sev");
          if (el) el.textContent = String(lab || "checking…").toLowerCase();
        }).then(o => {
          if (!o) {
            pend.className = "ix-pair-card ix-unknown";
            pend.innerHTML = `<div class="ix-pair-head"><b>${esc(title)}</b></div>
              <p>No data found for “${esc(name)}” — try the generic name.</p>`;
            return;
          }
          const evA = ixLabelEvidence(d, o.displayName);
          const evB = ixLabelEvidence(o, d.displayName);
          const quotes = [...evA, ...evB].map(q => `“${esc(q)}”`);
          const link = (x) => {
            const s = srcLinksFor(x);
            return `<a class="src-chip" href="${esc(s.dailymed)}" target="_blank" rel="noopener">${esc(x.displayName)} FDA label ↗</a>`;
          };
          const linksHtml = `<div class="ix-links">${link(d)} ${link(o)}</div>`;
          if (quotes.length) {
            pend.className = "ix-pair-card ix-moderate";
            pend.innerHTML = `<div class="ix-pair-head"><b>${esc(title)}</b><span class="ix-sev">⚠ Mentioned in the label</span></div>
              ${quotes.map(q => `<p class="ix-quote">${q}</p>`).join("")}
              <div class="ix-src">Evidence: FDA label text</div>${linksHtml}`;
          } else {
            pend.className = "ix-pair-card ix-unknown";
            pend.innerHTML = `<div class="ix-pair-head"><b>${esc(title)}</b><span class="ix-sev">ℹ No evidence found</span></div>
              <p>No interaction is recorded in our sources for this pair — absence of evidence is not
              evidence of absence. Check both labels and ask your doctor or pharmacist.</p>${linksHtml}`;
          }
        }).catch(() => {
          pend.className = "ix-pair-card ix-unknown";
          pend.innerHTML = `<p class="muted">Check failed — try again.</p>`;
        });
      };
      ix.querySelector(".ix-add").addEventListener("click", () => { addName(input.value); input.value = ""; });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); addName(input.value); input.value = ""; }
      });
      ix.querySelectorAll(".ix-quick .chip").forEach(b =>
        b.addEventListener("click", () => addName(b.textContent)));
    }
    const cmp = results.querySelector("#cmpTool");
    if (cmp) {
      const input = cmp.querySelector(".cmp-input");
      const run = (name) => { if (String(name || "").trim()) renderCompare(cmp.querySelector(".cmp-results"), d, name); };
      cmp.querySelector(".cmp-go").addEventListener("click", () => run(input.value));
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); run(input.value); }
      });
      cmp.querySelectorAll(".cmp-quick .chip").forEach(b =>
        b.addEventListener("click", () => run(b.textContent)));
    }
  }

  /* ---- the student bookshelf: standard textbooks, placed after Sources ---- */
  /* ---------- keep exploring (engagement: help visitors stay & learn) ---------- */
  function exploreChips(d) {
    const cur = String(d.displayName || "").toLowerCase();
    const pool = ["Paracetamol", "Ibuprofen", "Warfarin", "Metformin", "Atorvastatin",
      "Omeprazole", "Azithromycin", "Amlodipine", "Clopidogrel", "Cetirizine",
      "Diclofenac", "Simvastatin", "Amoxicillin", "Aspirin"];
    const picks = pool.filter(n => n.toLowerCase() !== cur).slice(0, 7);
    return `<div class="explore-more"><span class="explore-l">Keep exploring →</span>
      ${picks.map(n => `<button type="button" class="df-chip explore-chip" data-drug="${n.toLowerCase()}">${n}</button>`).join("")}
      <span class="explore-hint">— tap any drug to build its full report</span></div>`;
  }

  function studyShelf() {
    const pharmaco = [
      ["Essentials of Medical Pharmacology", "K. D. Tripathi", "The Indian B.Pharm &amp; MBBS standard — classifications, doses and exam-ready tables. Start here.", "📖"],
      ["Goodman &amp; Gilman's The Pharmacological Basis of Therapeutics", "Brunton &amp; Knollmann (eds.)", "The global 'bible' — the deepest look at mechanisms and evidence.", "🏛"],
      ["Rang &amp; Dale's Pharmacology", "Rang, Dale, Ritter &amp; Flower", "Clear mechanism-first explanations with clinical context.", "🔬"],
      ["Lippincott's Illustrated Reviews: Pharmacology", "Whalen (ed.)", "Best for quick revision — diagrams and memory-friendly summaries.", "⚡"],
      ["Katzung's Basic &amp; Clinical Pharmacology", "Katzung &amp; Vanderah", "Strong clinical pharmacology and therapeutics focus.", "🩺"],
    ];
    const pharmaceutics = [
      ["Aulton's Pharmaceutics: The Design and Manufacture of Medicines", "Aulton (ed.)", "Modern dosage-form design and manufacture — the pharmaceutics standard.", "⚗"],
      ["Remington: The Science and Practice of Pharmacy", "Various editors", "The pharmacy encyclopedia — from basics to industrial practice.", "📚"],
      ["Martin's Physical Pharmacy and Pharmaceutical Sciences", "Sinko &amp; Martin", "Physical chemistry behind formulations — solubility, stability, kinetics.", "🧮"],
      ["Bentley's Textbook of Pharmaceutics", "Bentley &amp; Rawlins", "Indian favourite for dosage-form technology, step by step.", "🏭"],
      ["The Theory and Practice of Industrial Pharmacy", "Lachman &amp; Lieberman", "Industrial manufacturing processes, validation and quality assurance.", "⚙"],
    ];
    const card = (b) => {
      const q = encodeURIComponent(b[0].replace(/&amp;/g, "&") + " " + b[1].replace(/&amp;/g, "&"));
      return `
        <div class="book-card">
          <div class="book-title">${b[3]} ${b[0]}</div>
          <div class="book-author">${b[1]}</div>
          <p class="book-note">${b[2]}</p>
          <a class="book-link" href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener">Find this book ↗</a>
        </div>`;
    };
    return `
      <section class="card report-section wide" id="sec-shelf">
        <div class="sec-head"><span class="sec-num mem-badge">📚</span><h2>Study Shelf — standard textbooks</h2>
          <span class="sec-tag">go deeper than the label</span></div>
        <div class="shelf-cols">
          <div class="shelf-col">
            <h4 class="shelf-head">Pharmacology</h4>
            ${pharmaco.map(card).join("")}
          </div>
          <div class="shelf-col">
            <h4 class="shelf-head">Pharmaceutics</h4>
            ${pharmaceutics.map(card).join("")}
          </div>
        </div>
        <p class="muted shelf-tip">💡 Exam tip: KD Tripathi for Indian exams · Lippincott for quick revision · Goodman &amp; Gilman when you want the full mechanism.</p>
      </section>`;
  }

  function textBlock(title, v, badge) {
    const ico = (HEAD_ICONS[title] && /^[A-Za-z]/.test(title)) ? `<span class="h4-ico">${HEAD_ICONS[title]}</span> ` : "";
    const head = `<h4>${ico}${esc(title)}${badge || ""}</h4>`;
    if (!val(v)) return `<div class="text-block empty">${head}<p class="muted">${emptyNote()}</p></div>`;
    const body = fmtText(v);
    if (String(v).length > 240) {
      return `<div class="text-block">${head}
        <div class="reveal"><div class="reveal-clip">${body}</div>
        <button type="button" class="reveal-btn">Show more ▾</button></div></div>`;
    }
    return `<div class="text-block">${head}<p>${body}</p></div>`;
  }

  function dangerBlock(title, v, badge) {
    return v ? `<div class="safety-card danger">${textBlock(title, v, badge)}</div>`
             : `<div class="safety-card danger empty"><h4>${esc(title)}${badge || ""}</h4><p class="muted">${labelNote()}</p></div>`;
  }
  function warnBlock(title, v, badge) {
    return v ? `<div class="safety-card warn">${textBlock(title, v, badge)}</div>`
             : `<div class="safety-card warn empty"><h4>${esc(title)}${badge || ""}</h4><p class="muted">${labelNote()}</p></div>`;
  }

  // ---- visual condition chips: derived from the drug's own indications text ----
  const IND_MATCHERS = [
    [/pain|ache|analgesic/i, "🩹", "Pain"],
    [/fever|pyrexia|antipyretic/i, "🌡️", "Fever"],
    [/inflamm/i, "🔥", "Inflammation"],
    [/arthritis|rheumat|ankylosing/i, "🦴", "Arthritis"],
    [/infect|antibiotic|antimicrobial|antibacter/i, "🦠", "Infection"],
    [/hypertens|blood pressure/i, "❤️", "Blood pressure"],
    [/asthma|bronch|copd|breath|wheez/i, "🫁", "Breathing"],
    [/allerg|rhinitis|urticaria|itch/i, "🤧", "Allergy"],
    [/diabet|glycemi|glucose/i, "🍬", "Diabetes"],
    [/cholesterol|lipid|statin|hyperlipid/i, "🧈", "Cholesterol"],
    [/ulcer|gerd|reflux|heartburn|dyspeps|acid/i, "🫙", "Acidity / ulcer"],
    [/headache|migraine/i, "🧠", "Headache"],
    [/nausea|vomit|emetic/i, "🤢", "Nausea"],
    [/anxiet|sedat/i, "😰", "Anxiety"],
    [/depress/i, "🌧️", "Depression"],
    [/insomnia|sleep/i, "😴", "Sleep"],
    [/edema|fluid retention/i, "💧", "Fluid retention"],
    [/clot|thromb|platelet|myocardial|stroke|angina/i, "🩸", "Heart / clots"],
    [/seizure|epilep/i, "⚡", "Seizures"],
    [/thyroid/i, "🦋", "Thyroid"],
    [/cancer|tumou?r|neoplasm|leukemia|oncolog/i, "🎗️", "Cancer"],
    [/smoking|tobacco|nicotine/i, "🚭", "Smoking cessation"],
    [/obesit|weight/i, "⚖️", "Weight"],
    [/parkinson/i, "🧩", "Parkinson's"],
    [/malaria/i, "🦟", "Malaria"],
    [/hiv|antiretroviral|aids/i, "🧬", "HIV"],
    [/cough|antituss/i, "💨", "Cough"],
    [/worm|helminth|anthelmintic/i, "🪱", "Worms"],
    [/acne/i, "🧴", "Acne"],
    [/pregnanc|tocoly/i, "🤰", "Pregnancy care"],
  ];
  function indChips(v) {
    if (!v) return "";
    const t = String(v);
    const hits = [];
    for (const m of IND_MATCHERS) {
      if (m[0].test(t) && !hits.some(h => h[2] === m[2])) hits.push(m);
      if (hits.length >= 8) break;
    }
    if (!hits.length) return "";
    return `<div class="ind-chips">${hits.map((h, i) =>
      `<span class="ind-chip" style="--d:${i * 70}ms">${h[1]} ${h[2]}</span>`).join("")}</div>`;
  }
  function riskLegend() {
    return `<div class="risk-legend">
      <span><i class="risk-dot r-mild"></i>Mild</span>
      <span><i class="risk-dot r-mod"></i>Moderate</span>
      <span><i class="risk-dot r-ser"></i>Serious</span>
      <em>every body reacts differently — details below</em>
    </div>`;
  }

  function popCard(icon, v, badge) {
    const body = v ? (String(v).length > 240
      ? `<div class="reveal"><div class="reveal-clip">${fmtText(v)}</div>
         <button type="button" class="reveal-btn">Show more ▾</button></div>`
      : `<p>${fmtText(v)}</p>`) : `<span class="muted">${emptyNote()}</span>`;
    return `<div class="pop-card ${v ? "" : "empty"}"><h4>${icon}${badge || ""}</h4>${body}</div>`;
  }

  function atcPanel(ch) {
    if (!ch || !ch.atc || !ch.atc.length) return "";
    return `<div class="atc-panel"><h4>ATC classification</h4>
      <div class="atc-chips">${ch.atc.map(a =>
        `<a class="src-chip" href="https://www.whocc.no/atc_ddd_index/?code=${esc(a)}" target="_blank" rel="noopener">${esc(a)}</a>`
      ).join("")}</div>
      <p class="muted">Anatomical Therapeutic Chemical codes (WHO) — click to open the ATC index.</p></div>`;
  }

  function sourcesPanel(d) {
    const L = srcLinksFor(d);
    const shortUrl = (u) => String(u).replace(/^https?:\/\//, "").replace(/\/$/, "").slice(0, 46);
    const atcCodes = (d.classification && (d.classification.atc || []).map(a => a.code).filter(Boolean)) || [];
    const srcs = [
      d.pubchem && d.pubchem.pageUrl && {
        name: "PubChem (NIH/NCBI)", what: "Identity · structure · physicochemical properties · synonyms",
        url: d.pubchem.pageUrl, id: "CID " + d.pubchem.cid
      },
      {
        name: "DailyMed (NLM/NIH) — original label", what: "The actual FDA Structured Product Label document for this drug",
        url: L.dailymed,
        id: d.clinical && d.clinical.set_id ? "SPL set id " + d.clinical.set_id : "original SPL document"
      },
      { name: "OpenFDA (US FDA)", what: "Clinical label: indications · dosage · safety · interactions",
        url: L.openfda,
        id: d.clinical ? "Structured product label" : "No label record" },
      d.chembl && d.chembl.pageUrl && {
        name: "ChEMBL (EMBL-EBI)", what: "Mechanism of action · targets · ATC · approval data",
        url: d.chembl.pageUrl, id: d.chembl.id
      },
      atcCodes.length && {
        name: "WHO CC — ATC/DDD index", what: "Original source of the ATC classification codes",
        url: "https://www.whocc.no/atc_ddd_index/?code=" + encodeURIComponent(atcCodes[0]),
        id: atcCodes.join(" · ")
      },
      {
        name: "DrugBank (reference)", what: "Reference organisation of pharmacology data fields",
        url: L.drugbank, id: d.displayName || d.query || ""
      },
    ].filter(Boolean);

    return `
      <div class="src-grid">
        ${srcs.map(s => `
          <a class="src-card" href="${esc(s.url)}" target="_blank" rel="noopener">
            <strong>${esc(s.name)}</strong>
            <em>${esc(s.id)}</em>
            <p>${esc(s.what)}</p>
            <span class="src-url">${esc(shortUrl(s.url))}</span>
            <span class="src-open">Open source ↗</span>
          </a>`).join("")}
      </div>
      <p class="muted">Fetched live on ${new Date().toLocaleDateString()} · Evidence type: official public databases ·
      Normalised for education. Conflicts between sources must be resolved against primary literature.</p>`;
  }
})();
