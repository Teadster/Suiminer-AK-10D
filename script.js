/* Somnia — client-side demo
   Sleep and dream entries are stored in this browser using localStorage.
   The dream reflection below is a simple keyword-based demo, not a live AI model.
*/
const STORAGE_KEYS = {
  sleep: "somnia_sleep_entries_v1",
  dreams: "somnia_dream_entries_v1"
};

const $ = (id) => document.getElementById(id);
const readStore = (key) => {
  try { return JSON.parse(localStorage.getItem(key) || "[]"); }
  catch { return []; }
};
const writeStore = (key, value) => localStorage.setItem(key, JSON.stringify(value));

let sleepEntries = readStore(STORAGE_KEYS.sleep);
let dreams = readStore(STORAGE_KEYS.dreams);
let selectedEmotions = [];
let activeDreamId = null;

function localDateString(date = new Date()) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}
function formatDate(dateString) {
  if (!dateString) return "Unknown date";
  return new Date(`${dateString}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2500);
}
function navigate(page) {
  document.querySelectorAll(".page").forEach(el => el.classList.remove("active"));
  document.querySelectorAll(".nav-link").forEach(el => el.classList.toggle("active", el.dataset.pageLink === page));
  $(page === "tracker" ? "trackerPage" : "dreamsPage").classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll("[data-page-link]").forEach(button => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    navigate(button.dataset.pageLink);
  });
});

function getDuration(bedtime, wakeTime) {
  if (!bedtime || !wakeTime) return 0;
  const [bh, bm] = bedtime.split(":").map(Number);
  const [wh, wm] = wakeTime.split(":").map(Number);
  let minutes = (wh * 60 + wm) - (bh * 60 + bm);
  if (minutes <= 0) minutes += 24 * 60;
  return minutes;
}
function formatDuration(minutes) {
  if (!minutes) return "—";
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return `${h}h${m ? ` ${m}m` : ""}`;
}
function calculateScore(entry) {
  const hours = entry.duration / 60;
  const durationScore = Math.max(0, 100 - Math.abs(8 - hours) * 16);
  const qualityScore = (entry.quality / 5) * 100;
  const moodMap = { Refreshed: 100, Calm: 90, Okay: 75, Tired: 48, Anxious: 42 };
  const moodScore = moodMap[entry.mood] ?? 70;
  return Math.round(durationScore * .45 + qualityScore * .4 + moodScore * .15);
}
function scoreText(score) {
  if (score >= 91) return ["Impressive!", "Don't believe someone reaches this scores, keep it up."];
  if (score >= 67) return ["Quite restful", "Good balance, could be better"];
  if (score >= 40) return ["Not that bad... Some room to improve", "Should reach better quality."];
  return ["A difficult night", "Someone needs more rest..."];
}
function renderSleep() {
  const latest = sleepEntries[0];
  if (!latest) {
    $("sleepScore").textContent = "—";
    $("scoreRing").style.setProperty("--score", 0);
    $("scoreStatus").textContent = "No data yet";
    $("scoreTitle").textContent = "Your night, at a glance";
    $("scoreDescription").textContent = "Add last night's sleep details to receive a personal score based on your entries.";
    $("durationMetric").textContent = "—";
    $("bedtimeMetric").textContent = "—";
    $("wakeMetric").textContent = "—";
  } else {
    const score = calculateScore(latest);
    const [title, description] = scoreText(score);
    $("sleepScore").textContent = score;
    $("scoreRing").style.setProperty("--score", score);
    $("scoreStatus").textContent = score >= 85 ? "Restful" : score >= 70 ? "Balanced" : score >= 50 ? "Mixed" : "Needs attention";
    $("scoreTitle").textContent = title;
    $("scoreDescription").textContent = description;
    $("durationMetric").textContent = formatDuration(latest.duration);
    $("bedtimeMetric").textContent = latest.bedtime;
    $("wakeMetric").textContent = latest.wakeTime;
    $("durationNote").textContent = `${latest.quality}/5 quality`;
    $("bedtime").value = latest.bedtime;
    $("wakeTime").value = latest.wakeTime;
    $("sleepQuality").value = latest.quality;
    $("qualityValue").textContent = `${latest.quality} / 5`;
    $("morningMood").value = latest.mood;
    $("nightNote").value = latest.note || "";
  }
  renderSleepHistory();
}
function renderSleepHistory() {
  const chart = $("historyChart");
  const list = $("historyList");
  if (!sleepEntries.length) {
    chart.innerHTML = '<div class="empty-chart"><span>✧</span><p>Your sleep history will appear here after you save an entry.</p></div>';
    list.innerHTML = "";
    $("averageSleep").textContent = "Average: —";
    return;
  }
  const entries = [...sleepEntries].slice(0, 7).reverse();
  const max = Math.max(9 * 60, ...entries.map(e => e.duration));
  chart.innerHTML = entries.map(e => {
    const height = Math.max(5, Math.round((e.duration / max) * 100));
    const day = new Date(`${e.date}T12:00:00`).toLocaleDateString(undefined, { weekday: "short" });
    return `<div class="chart-column" title="${formatDate(e.date)} · ${formatDuration(e.duration)}">
      <div class="chart-bar-wrap"><div class="chart-bar" style="height:${height}%"></div></div>
      <span class="chart-day">${day}</span>
    </div>`;
  }).join("");
  const average = Math.round(entries.reduce((sum,e) => sum + e.duration, 0) / entries.length);
  $("averageSleep").textContent = `Average: ${formatDuration(average)}`;
  list.innerHTML = entries.slice().reverse().slice(0,3).map(e => `
    <div class="history-item"><span>${formatDate(e.date)}</span><strong>${formatDuration(e.duration)}</strong><span>Score ${calculateScore(e)}</span></div>
  `).join("");
}
$("sleepQuality").addEventListener("input", () => $("qualityValue").textContent = `${$("sleepQuality").value} / 5`);
$("sleepForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const bedtime = $("bedtime").value, wakeTime = $("wakeTime").value;
  const duration = getDuration(bedtime, wakeTime);
  if (!duration || duration > 18 * 60) {
    $("sleepMessage").textContent = "Please check the times you entered.";
    return;
  }
  const entry = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    date: localDateString(),
    bedtime, wakeTime, duration,
    quality: Number($("sleepQuality").value),
    mood: $("morningMood").value,
    note: $("nightNote").value.trim()
  };
  sleepEntries = [entry, ...sleepEntries.filter(e => e.date !== entry.date)].slice(0, 30);
  writeStore(STORAGE_KEYS.sleep, sleepEntries);
  renderSleep();
  $("sleepMessage").textContent = "Your sleep entry has been saved.";
  showToast("Sleep entry saved");
});
$("editSleepButton").addEventListener("click", () => {
  $("sleepForm").scrollIntoView({ behavior: "smooth", block: "center" });
  $("bedtime").focus();
});
$("dreamDate").value = localDateString();
$("dreamText").addEventListener("input", () => $("characterCount").textContent = `${$("dreamText").value.length} / 2000`);
$("emotionOptions").addEventListener("click", (event) => {
  const chip = event.target.closest("[data-emotion]");
  if (!chip) return;
  const emotion = chip.dataset.emotion;
  if (selectedEmotions.includes(emotion)) selectedEmotions = selectedEmotions.filter(e => e !== emotion);
  else selectedEmotions.push(emotion);
  chip.classList.toggle("selected", selectedEmotions.includes(emotion));
});
function resetDreamForm() {
  $("dreamForm").reset();
  $("dreamDate").value = localDateString();
  $("characterCount").textContent = "0 / 2000";
  selectedEmotions = [];
  document.querySelectorAll(".emotion-chip").forEach(c => c.classList.remove("selected"));
}
$("clearDreamButton").addEventListener("click", () => {
  resetDreamForm();
  $("dreamMessage").textContent = "";
});
$("dreamForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const title = $("dreamTitle").value.trim();
  const text = $("dreamText").value.trim();
  if (!title || !text) return;
  const dream = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    title, text, date: $("dreamDate").value || localDateString(),
    emotions: [...selectedEmotions],
    morningMood: $("dreamMorningMood").value,
    createdAt: new Date().toISOString()
  };
  dreams = [dream, ...dreams].slice(0, 100);
  writeStore(STORAGE_KEYS.dreams, dreams);
  resetDreamForm();
  $("dreamMessage").textContent = "Your dream has been saved.";
  activeDreamId = dream.id;
  renderDreams();
  showToast("Dream saved to your journal");
  $("analysisCard").scrollIntoView({ behavior: "smooth", block: "center" });
});
function renderDreams() {
  $("dreamCount").textContent = dreams.length;
  const list = $("dreamList");
  if (!dreams.length) {
    list.innerHTML = '<div class="empty-dreams"><span>☾</span><p>Your saved dreams will appear here.</p></div>';
  } else {
    list.innerHTML = dreams.map(d => `
      <div class="dream-list-item">
        <div class="dream-item-top">
          <div><div class="dream-item-title" data-open-dream="${d.id}">${escapeHTML(d.title)}</div><div class="dream-item-date">${formatDate(d.date)}</div></div>
          <div class="dream-item-actions">
            <button class="mini-action" title="Explore dream" data-analyze-dream="${d.id}">✧</button>
            <button class="mini-action" title="Delete dream" data-delete-dream="${d.id}">×</button>
          </div>
        </div>
        <div class="dream-item-emotions">${d.emotions.length ? d.emotions.map(escapeHTML).join(" · ") : "No emotions selected"}</div>
      </div>
    `).join("");
  }
  renderEmotionSummary();
  const active = dreams.find(d => d.id === activeDreamId);
  $("analyzeButton").disabled = !active;
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" }[char]));
}
$("dreamList").addEventListener("click", (event) => {
  const analyze = event.target.closest("[data-analyze-dream]");
  const open = event.target.closest("[data-open-dream]");
  const del = event.target.closest("[data-delete-dream]");
  if (analyze || open) {
    activeDreamId = (analyze || open).dataset[analyze ? "analyzeDream" : "openDream"];
    const dream = dreams.find(d => d.id === activeDreamId);
    if (dream) {
      $("dreamTitle").value = dream.title;
      $("dreamText").value = dream.text;
      $("dreamDate").value = dream.date;
      $("dreamMorningMood").value = dream.morningMood;
      selectedEmotions = [...dream.emotions];
      document.querySelectorAll(".emotion-chip").forEach(c => c.classList.toggle("selected", selectedEmotions.includes(c.dataset.emotion)));
      $("characterCount").textContent = `${dream.text.length} / 2000`;
      $("analyzeButton").disabled = false;
      $("analysisPlaceholder").classList.remove("hidden");
      $("analysisResult").classList.add("hidden");
      $("analysisPlaceholder").innerHTML = `<div class="placeholder-stars">✦　✧　·</div><p><strong>${escapeHTML(dream.title)}</strong> is selected. Choose Explore this dream to view a reflection.</p>`;
      $("analysisCard").scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }
  if (del) {
    dreams = dreams.filter(d => d.id !== del.dataset.deleteDream);
    if (activeDreamId === del.dataset.deleteDream) {
      activeDreamId = null;
      $("analyzeButton").disabled = true;
      $("analysisResult").classList.add("hidden");
      $("analysisPlaceholder").classList.remove("hidden");
      $("analysisPlaceholder").innerHTML = '<div class="placeholder-stars">✦　✧　·</div><p>Save a dream, then choose <strong>Explore this dream</strong> to see possible themes and emotional connections.</p>';
    }
    writeStore(STORAGE_KEYS.dreams, dreams);
    renderDreams();
    showToast("Dream deleted");
  }
});

function renderEmotionSummary() {
  const counts = {};
  dreams.forEach(d => d.emotions.forEach(e => counts[e] = (counts[e] || 0) + 1));
  const sorted = Object.entries(counts).sort((a,b) => b[1] - a[1]).slice(0,4);
  if (!sorted.length) {
    $("emotionSummary").innerHTML = "<p>Add dream entries to see your emotion overview.</p>";
    return;
  }
  const max = sorted[0][1];
  $("emotionSummary").innerHTML = sorted.map(([emotion,count]) => `
    <div class="emotion-row"><span>${escapeHTML(emotion)}</span><strong>${count}</strong></div>
    <div class="emotion-track"><div class="emotion-fill" style="width:${(count/max)*100}%"></div></div>
  `).join("");
}

const themeRules = [
  { name: "Uncertainty or change", words: ["lost","strange place","unknown","unfamiliar","can't find","different place","迷"], text: "Places or situations that feel unfamiliar can sometimes bring to mind periods of change or uncertainty. Does that connect with anything happening in your life, or does it simply feel like part of the dream?" },
  { name: "Pressure or expectations", words: ["exam","test","late","deadline","school","work","forgot","unprepared","failure"], text: "Dreams involving tests, deadlines or being unprepared may resonate with pressure or expectations. They do not prove that you are stressed, but you could consider whether anything has felt demanding recently." },
  { name: "Control and responsibility", words: ["chase","running","escape","can't move","trapped","falling","control","can't stop"], text: "A situation that feels difficult to control may be worth reflecting on alongside moments when life feels unpredictable. The connection is personal, not universal." },
  { name: "Connection and relationships", words: ["friend","mother","father","family","partner","alone","argument","fight","left me"], text: "People in dreams can bring up memories or feelings connected with relationships. It may be useful to ask what this person represents to you personally, rather than assuming the dream has one fixed meaning." },
  { name: "Safety and comfort", words: ["home","safe","hug","warm","childhood","my room","shelter"], text: "Familiar places or comforting moments may connect with memories, belonging or a wish for reassurance. They can also simply reflect familiar details from everyday life." },
  { name: "Fear or threat", words: ["nightmare","monster","dark","danger","scared","afraid","terrified","scream","disaster"], text: "Threatening or frightening dream content can feel intense and may be associated with stress, media, memories or random dream imagery. A nightmare alone does not reveal a specific fear or mean something bad will happen." }
];
function analyzeDream(dream) {
  const text = `${dream.title} ${dream.text}`.toLowerCase();
  const matches = themeRules.filter(rule => rule.words.some(word => text.includes(word)));
  const selected = matches.slice(0,3);
  const emotionLine = dream.emotions.length
    ? `You tagged this dream with ${dream.emotions.join(", ").toLowerCase()}. Those are your own descriptions of the experience and can be a useful starting point for reflection.`
    : "You did not add emotion tags. If you remember how the dream felt, adding them may help you reflect on it.";
  const moodLine = `You recorded feeling ${dream.morningMood.toLowerCase()} after waking. Comparing this with your sleep check-ins over time may help you notice personal patterns.`;
  const themesHTML = selected.length ? selected.map(m => `<div class="insight-block"><h4>${m.name}</h4><p>${m.text}</p></div>`).join("") :
    '<div class="insight-block"><h4>No clear text theme found</h4><p>This short demo did not identify a broad theme from the words used. That does not mean the dream is meaningless. You can reflect on the strongest moment, image or feeling instead.</p></div>';
  const questions = [
    "Which moment or feeling stayed with you most after waking?",
    "Does any part remind you of a recent experience, or does it not feel connected?",
    "What interpretation feels right to you — if any?"
  ];
  $("analysisPlaceholder").classList.add("hidden");
  $("analysisResult").classList.remove("hidden");
  $("analysisResult").innerHTML = `
    <div class="analysis-intro">${escapeHTML(emotionLine)} ${escapeHTML(moodLine)}</div>
    ${themesHTML}
    <div class="reflection-questions"><h4>Questions for your own reflection</h4><ul>${questions.map(q=>`<li>${q}</li>`).join("")}</ul></div>
  `;
}
$("analyzeButton").addEventListener("click", () => {
  const dream = dreams.find(d => d.id === activeDreamId);
  if (!dream) return;
  analyzeDream(dream);
});
function initialize() {
  $("todayDate").textContent = new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  $("year").textContent = new Date().getFullYear();
  renderSleep();
  renderDreams();
  if (dreams.length) {
    activeDreamId = dreams[0].id;
    $("analyzeButton").disabled = false;
  }
}
initialize();
