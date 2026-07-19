/* ==========================================================
   VIRTUAL WARDS — Game engine
   Single-page state machine. Screens are rendered by swapping
   innerHTML of #app. Game content/case data lives in episodes.js.
   ========================================================== */

const APP = document.getElementById("app");
const scoreDisplay = document.getElementById("scoreDisplay");
const ecgLine = document.getElementById("ecgLine");
const vitalHR = document.getElementById("vitalHR");
const vitalBP = document.getElementById("vitalBP");
const vitalSpO2 = document.getElementById("vitalSpO2");

const state = {
  screen: "home",
  deptId: null,
  episode: null,
  score: 0,
  chatHistory: [],       // [{role:'user'|'model', text}]
  results: { physio: null, biochem: null, anatomy: null }
};

/* ---------------- Vitals monitor (signature element) ---------------- */

let ecgPhase = 0;
let ecgMode = "idle"; // idle | active | critical

function ecgPoints(mode, phase) {
  const w = 600, h = 60, mid = 30;
  const pts = [];
  const beatLen = mode === "critical" ? 70 : mode === "active" ? 50 : 60;
  for (let x = 0; x <= w; x += 4) {
    const t = (x + phase) % beatLen;
    let y = mid;
    if (t > beatLen - 18 && t < beatLen - 14) y = mid + 6;
    else if (t >= beatLen - 14 && t < beatLen - 11) y = mid - 26;
    else if (t >= beatLen - 11 && t < beatLen - 8) y = mid + 14;
    else if (t >= beatLen - 8 && t < beatLen - 4) y = mid - 4;
    if (mode === "critical") y = mid + Math.sin(x / 9) * 3;
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

function animateEcg() {
  ecgPhase = (ecgPhase + (ecgMode === "active" ? 3 : 2)) % 1000;
  ecgLine.setAttribute("points", ecgPoints(ecgMode, ecgPhase));
  requestAnimationFrame(animateEcg);
}
requestAnimationFrame(animateEcg);

function setVitals(hr, bp, spo2, mode = "idle") {
  vitalHR.innerHTML = `HR <b>${hr}</b>`;
  vitalBP.innerHTML = `BP <b>${bp}</b>`;
  vitalSpO2.innerHTML = `SpO₂ <b>${spo2}%</b>`;
  ecgMode = mode;
}

function setScore(n) {
  state.score = n;
  scoreDisplay.textContent = n;
}

/* ---------------- AI backend calls ---------------- */

async function callAI(payload) {
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`Server responded ${res.status}`);
    const data = await res.json();
    return data.text || "(no response)";
  } catch (err) {
    console.error(err);
    return "The connection to the clinical AI dropped. Check your Vercel deployment and API key, then try again.";
  }
}

/* ---------------- Rendering helpers ---------------- */

function render(html) {
  APP.innerHTML = html;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function escapeHtml(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

/* ---------------- Screen: Home (department select) ---------------- */

function screenHome() {
  setVitals("--", "--/--", "--", "idle");
  const cards = DEPARTMENTS.map(d => `
    <button class="card ${d.locked ? "card-locked" : ""}" ${d.locked ? "disabled" : `onclick="goEpisodeSelect('${d.id}')"`}>
      <div class="card-icon">${d.icon}</div>
      <div class="card-title">${d.title}</div>
      <div class="card-desc">${d.desc}</div>
      <div class="card-tag">${d.locked ? "Coming soon" : "Available"}</div>
    </button>
  `).join("");

  render(`
    <div class="screen-eyebrow">Ward selection</div>
    <h1 class="screen-title">Choose a department</h1>
    <p class="screen-lede">Every case pairs a live patient interview with real diagnostic tasks — physiology, biochemistry, and hands-on anatomy — so you practice the reasoning, not just the trivia.</p>
    <div class="card-grid">${cards}</div>
  `);
}

function goEpisodeSelect(deptId) {
  state.deptId = deptId;
  screenEpisodeSelect();
}

function screenEpisodeSelect() {
  const dept = DEPARTMENTS.find(d => d.id === state.deptId);
  const episodes = EPISODES[state.deptId] || [];
  const cards = episodes.map(ep => `
    <button class="card ${ep.locked ? "card-locked" : ""}" ${ep.locked ? "disabled" : `onclick="startEpisode('${ep.id}')"`}>
      <div class="card-icon">✚</div>
      <div class="card-title">${ep.title}</div>
      <div class="card-desc">${ep.desc}</div>
      <div class="card-tag">${ep.locked ? "Coming soon" : "Start case"}</div>
    </button>
  `).join("");

  render(`
    <div class="screen-eyebrow">${dept.title}</div>
    <h1 class="screen-title">Choose a case</h1>
    <p class="screen-lede">${dept.desc}</p>
    <div class="card-grid">${cards}</div>
    <div class="btn-row">
      <button class="btn btn-ghost" onclick="screenHome()">← Back to departments</button>
    </div>
  `);
}

/* ---------------- Screen: Episode intro ---------------- */

function startEpisode(episodeId) {
  const episode = EPISODES[state.deptId].find(e => e.id === episodeId);
  state.episode = episode;
  state.chatHistory = [];
  state.results = { physio: null, biochem: null, anatomy: null };
  screenIntro();
}

function screenIntro() {
  const ep = state.episode;
  setVitals(ep.vitals.hr, ep.vitals.bp, ep.vitals.spo2, "active");
  render(`
    <div class="screen-eyebrow">Case file opened</div>
    <h1 class="screen-title">${ep.title}</h1>
    <div class="panel">
      <div class="panel-label">Incoming report</div>
      <p style="font-size:15px; line-height:1.7; margin:0;">
        A patient has just been wheeled into your bay. Vitals are already unstable.
        You have three things to do: <b>talk to the patient</b> to gather history,
        then work through the <b>physiology</b>, <b>biochemistry</b>, and
        <b>procedure</b> tasks to figure out what's happening and act on it.
      </p>
    </div>
    <div class="btn-row">
      <button class="btn" onclick="screenInterview()">Begin patient interview →</button>
      <button class="btn btn-ghost" onclick="screenEpisodeSelect()">← Back</button>
    </div>
  `);
}

/* ---------------- Screen: AI Patient interview ---------------- */

function screenInterview() {
  renderInterview();
}

function renderInterview(typing = false) {
  const ep = state.episode;
  const msgs = state.chatHistory.map(m => `
    <div class="chat-msg ${m.role === "user" ? "doctor" : "patient"}">${escapeHtml(m.text)}</div>
  `).join("") || `<div class="chat-msg system-note">Ayesha is on the bed in front of you, breathing quickly. Ask her something.</div>`;

  render(`
    <div class="screen-eyebrow">Step 1 of 4</div>
    <h1 class="screen-title">Patient interview</h1>
    <p class="screen-lede">Ask questions to build a history. The patient only knows what a real patient would — no diagnoses, no lab values.</p>
    <div class="panel">
      <div class="chat-window" id="chatWindow">
        ${msgs}
        ${typing ? `<div class="typing-indicator">Ayesha is responding…</div>` : ""}
      </div>
      <form class="chat-input-row" onsubmit="sendPatientMessage(event)">
        <input type="text" id="chatInput" placeholder="Ask the patient a question…" autocomplete="off" ${typing ? "disabled" : ""} />
        <button class="btn" type="submit" ${typing ? "disabled" : ""}>Ask</button>
      </form>
    </div>
    <div class="btn-row">
      <button class="btn" onclick="screenPhysio()">Proceed to examination →</button>
      <button class="btn btn-ghost" onclick="screenIntro()">← Back</button>
    </div>
  `);
  const win = document.getElementById("chatWindow");
  if (win) win.scrollTop = win.scrollHeight;
  const input = document.getElementById("chatInput");
  if (input && !typing) input.focus();
}

async function sendPatientMessage(evt) {
  evt.preventDefault();
  const input = document.getElementById("chatInput");
  const text = input.value.trim();
  if (!text) return;

  state.chatHistory.push({ role: "user", text });
  renderInterview(true);

  const reply = await callAI({
    mode: "patient",
    systemPrompt: state.episode.patientSystemPrompt.replace("{{CASE_FILE}}", state.episode.caseFile),
    history: state.chatHistory
  });

  state.chatHistory.push({ role: "model", text: reply });
  renderInterview(false);
}

/* ---------------- Screen: Physiology task ---------------- */

function screenPhysio() {
  const task = state.episode.physioTask;
  const choices = task.options.map((opt, i) => `
    <button class="choice-btn" id="physioChoice${i}" onclick="answerPhysio(${i})">${escapeHtml(opt.text)}</button>
  `).join("");

  render(`
    <div class="screen-eyebrow">Step 2 of 4 — Physiology</div>
    <h1 class="screen-title">Reading the vitals</h1>
    <div class="panel">
      <p style="font-size:15px; line-height:1.7;">${task.prompt}</p>
      <div class="choice-list">${choices}</div>
    </div>
  `);
}

function answerPhysio(i) {
  const task = state.episode.physioTask;
  task.options.forEach((opt, idx) => {
    const btn = document.getElementById(`physioChoice${idx}`);
    btn.disabled = true;
    if (opt.correct) btn.classList.add("correct");
    else if (idx === i && !opt.correct) btn.classList.add("incorrect");
  });
  state.results.physio = task.options[i].correct;
  if (task.options[i].correct) setScore(state.score + 10);

  setTimeout(() => {
    const btnRow = document.createElement("div");
    btnRow.className = "btn-row";
    btnRow.innerHTML = `<button class="btn" onclick="screenBiochem()">Continue to labs →</button>`;
    APP.appendChild(btnRow);
  }, 350);
}

/* ---------------- Screen: Biochemistry task ---------------- */

function screenBiochem() {
  const task = state.episode.biochemTask;
  const rows = task.labs.map(l => `
    <tr>
      <td>${l.name}</td>
      <td>${l.value}</td>
      <td class="lab-flag-${l.flag}">${l.flag.toUpperCase()}</td>
      <td class="text-muted">${l.ref}</td>
    </tr>
  `).join("");
  const choices = task.options.map((opt, i) => `
    <button class="choice-btn" id="biochemChoice${i}" onclick="answerBiochem(${i})">${escapeHtml(opt.text)}</button>
  `).join("");

  render(`
    <div class="screen-eyebrow">Step 3 of 4 — Biochemistry</div>
    <h1 class="screen-title">Interpreting the labs</h1>
    <div class="panel">
      <div class="panel-label">Blood panel</div>
      <table class="lab-table">
        <thead><tr><th>Test</th><th>Result</th><th>Flag</th><th>Reference range</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <div class="panel">
      <p style="font-size:15px; line-height:1.7; margin-top:0;">${task.prompt}</p>
      <div class="choice-list">${choices}</div>
    </div>
  `);
}

function answerBiochem(i) {
  const task = state.episode.biochemTask;
  task.options.forEach((opt, idx) => {
    const btn = document.getElementById(`biochemChoice${idx}`);
    btn.disabled = true;
    if (opt.correct) btn.classList.add("correct");
    else if (idx === i && !opt.correct) btn.classList.add("incorrect");
  });
  state.results.biochem = task.options[i].correct;
  if (task.options[i].correct) setScore(state.score + 10);

  setTimeout(() => {
    const btnRow = document.createElement("div");
    btnRow.className = "btn-row";
    btnRow.innerHTML = `<button class="btn" onclick="screenAnatomy()">Continue to procedure →</button>`;
    APP.appendChild(btnRow);
  }, 350);
}

/* ---------------- Screen: Anatomy hotspot task ---------------- */

function buildArmSVG(hotspots) {
  const hotspotEls = hotspots.map(h => `
    <circle class="hotspot" id="hs-${h.id}" data-id="${h.id}" cx="${h.cx}" cy="${h.cy}" r="20"
      onclick="answerAnatomy('${h.id}')" />
  `).join("");

  return `
    <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
      <rect width="400" height="300" fill="#0E1830" />
      <!-- schematic bent arm -->
      <rect x="130" y="-10" width="110" height="170" rx="45" fill="#233459" stroke="#3A4E78" stroke-width="2" />
      <g transform="rotate(35 200 150)">
        <rect x="150" y="120" width="110" height="200" rx="45" fill="#233459" stroke="#3A4E78" stroke-width="2" />
      </g>
      <path d="M110,145 Q200,180 300,150" stroke="#0B1424" stroke-width="4" fill="none" opacity="0.6" />
      <!-- veins (decorative) -->
      <path d="M95,50 Q108,105 132,148" stroke="#3D6FA8" stroke-width="5" fill="none" opacity="0.65" />
      <path d="M300,55 Q288,115 268,168" stroke="#3D6FA8" stroke-width="5" fill="none" opacity="0.65" />
      <path d="M132,148 Q200,178 268,168" stroke="#4C86C4" stroke-width="6" fill="none" opacity="0.8" />
      <!-- brachial artery (deeper, dashed to suggest depth) -->
      <path d="M200,20 Q198,70 200,110" stroke="#8A3A3F" stroke-width="5" fill="none" opacity="0.55" stroke-dasharray="3 4" />
      <text x="200" y="290" text-anchor="middle" fill="#8896AB" font-family="IBM Plex Mono, monospace" font-size="11">ANTECUBITAL FOSSA — RIGHT ARM, ANTERIOR VIEW (SCHEMATIC)</text>
      ${hotspotEls}
    </svg>
  `;
}

function screenAnatomy() {
  const task = state.episode.anatomyTask;
  render(`
    <div class="screen-eyebrow">Step 4 of 4 — Procedure</div>
    <h1 class="screen-title">Identify the site</h1>
    <div class="panel">
      <p style="font-size:15px; line-height:1.7;">${task.prompt}</p>
      <div class="anatomy-stage">${buildArmSVG(task.hotspots)}</div>
      <p class="text-muted" style="font-size:12px; margin-top:10px;">Schematic diagram — click a highlighted vessel region.</p>
    </div>
  `);
}

function answerAnatomy(id) {
  const task = state.episode.anatomyTask;
  const picked = task.hotspots.find(h => h.id === id);
  task.hotspots.forEach(h => {
    const el = document.getElementById(`hs-${h.id}`);
    if (!el) return;
    el.onclick = null;
    if (h.id === task.correctId) el.classList.add("reveal-correct");
    else if (h.id === id) el.classList.add("reveal-incorrect");
  });

  state.results.anatomy = picked.correct;
  if (picked.correct) setScore(state.score + 10);

  const explainText = task.explain[id] || "";
  const div = document.createElement("div");
  div.className = "panel";
  div.innerHTML = `
    <div class="panel-label">${picked.correct ? "Correct" : picked.danger ? "Critical miss" : "Not the best choice"}</div>
    <p style="font-size:14px; line-height:1.6; margin:0;">${explainText}</p>
    <div class="btn-row">
      <button class="btn" onclick="screenFeedback()">Get case feedback →</button>
    </div>
  `;
  APP.appendChild(div);
}

/* ---------------- Screen: AI feedback ---------------- */

async function screenFeedback() {
  setVitals(state.episode.vitals.hr, state.episode.vitals.bp, state.episode.vitals.spo2, "active");
  render(`
    <div class="screen-eyebrow">Case review</div>
    <h1 class="screen-title">Instructor feedback</h1>
    <div class="panel">
      <div class="typing-indicator">Reviewing your case…</div>
    </div>
  `);

  const summary = {
    physiology: state.results.physio ? "correct" : "incorrect",
    biochemistry: state.results.biochem ? "correct" : "incorrect",
    anatomy_procedure: state.results.anatomy ? "correct" : "incorrect"
  };

  const feedback = await callAI({
    mode: "feedback",
    systemPrompt: state.episode.feedbackSystemPrompt,
    resultsSummary: summary
  });

  const correctCount = Object.values(state.results).filter(Boolean).length;
  const verdictClass = correctCount === 3 ? "pass" : "partial";
  const verdictText = correctCount === 3 ? "Full clinical reasoning demonstrated" : `${correctCount}/3 tasks correct`;

  render(`
    <div class="screen-eyebrow">Case review</div>
    <h1 class="screen-title">Instructor feedback</h1>
    <div class="panel">
      <div class="feedback-verdict ${verdictClass}">${verdictText}</div>
      <div class="feedback-text">${escapeHtml(feedback)}</div>
    </div>
    <div class="panel">
      <div class="panel-label">Case score</div>
      <p class="mono" style="font-size:24px; margin:0;">${state.score} pts</p>
    </div>
    <div class="btn-row">
      <button class="btn" onclick="screenEpisodeSelect()">Back to cases</button>
      <button class="btn btn-ghost" onclick="screenHome()">All departments</button>
    </div>
  `);
}

/* ---------------- Boot ---------------- */

screenHome();
