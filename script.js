(() => {
  const CIRCUMFERENCE = 2 * Math.PI * 108; // matches r=108 in SVG

  const taskInput = document.getElementById("taskInput");
  const timeDisplay = document.getElementById("timeDisplay");
  const modeLabel = document.getElementById("modeLabel");
  const ringProgress = document.getElementById("ringProgress");
  const startBtn = document.getElementById("startBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const resetBtn = document.getElementById("resetBtn");
  const modeButtons = document.querySelectorAll(".mode-btn");
  const logList = document.getElementById("logList");
  const sessionCount = document.getElementById("sessionCount");
  const clearLogBtn = document.getElementById("clearLogBtn");

  let totalSeconds = 25 * 60;
  let remainingSeconds = totalSeconds;
  let currentMode = "Focus";
  let currentMinutes = 25;
  let timerId = null;
  let running = false;

  ringProgress.style.strokeDasharray = CIRCUMFERENCE;
  ringProgress.style.strokeDashoffset = 0;

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");
    const s = Math.floor(seconds % 60)
      .toString()
      .padStart(2, "0");
    return `${m}:${s}`;
  }

  function updateDisplay() {
    timeDisplay.textContent = formatTime(remainingSeconds);
    const fraction = remainingSeconds / totalSeconds;
    ringProgress.style.strokeDashoffset = CIRCUMFERENCE * (1 - fraction);
    ringProgress.classList.toggle("break-mode", currentMode === "Break");
  }

  function setMode(minutes, mode) {
    if (running) return; // don't allow switching mid-run
    currentMinutes = minutes;
    currentMode = mode;
    totalSeconds = minutes * 60;
    remainingSeconds = totalSeconds;
    modeLabel.textContent = mode;
    modeButtons.forEach((btn) => {
      btn.classList.toggle(
        "active",
        Number(btn.dataset.minutes) === minutes && btn.dataset.mode === mode
      );
    });
    updateDisplay();
  }

  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const now = ctx.currentTime;
      const freqs = [880, 1108, 1318]; // pleasant ascending chime
      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = now + i * 0.15;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.25, start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.65);
      });
      setTimeout(() => ctx.close(), 1500);
    } catch (e) {
      // Web Audio not available; fail silently
    }
  }

  function loadSessions() {
    const raw = localStorage.getItem("focusflow_sessions");
    if (!raw) return [];
    try {
      const all = JSON.parse(raw);
      const today = new Date().toDateString();
      return all.filter((s) => s.date === today);
    } catch {
      return [];
    }
  }

  function saveSession(entry) {
    const raw = localStorage.getItem("focusflow_sessions");
    let all = [];
    if (raw) {
      try {
        all = JSON.parse(raw);
      } catch {
        all = [];
      }
    }
    all.push(entry);
    // keep last 200 entries to avoid unbounded growth
    if (all.length > 200) all = all.slice(all.length - 200);
    localStorage.setItem("focusflow_sessions", JSON.stringify(all));
  }

  function renderLog() {
    const sessions = loadSessions();
    sessionCount.textContent = `${sessions.length} completed`;
    if (sessions.length === 0) {
      logList.innerHTML = `<li class="empty-state">No sessions yet — start your first one above.</li>`;
      return;
    }
    logList.innerHTML = sessions
      .slice()
      .reverse()
      .map((s) => {
        const badgeClass = s.mode === "Break" ? "badge break" : "badge";
        return `<li>
          <span class="entry-task">${escapeHtml(s.task || "Untitled focus")}</span>
          <span class="badge ${s.mode === "Break" ? "break" : ""}">${s.mode} · ${s.minutes}m</span>
          <span class="entry-meta">${s.time}</span>
        </li>`;
      })
      .join("");
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function completeSession() {
    playChime();
    const entry = {
      task: taskInput.value.trim(),
      mode: currentMode,
      minutes: currentMinutes,
      date: new Date().toDateString(),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    saveSession(entry);
    renderLog();
    stopTimer();
    remainingSeconds = totalSeconds;
    updateDisplay();
    document.title = "Focus Flow";
  }

  function tick() {
    remainingSeconds -= 1;
    if (remainingSeconds <= 0) {
      remainingSeconds = 0;
      updateDisplay();
      completeSession();
      return;
    }
    updateDisplay();
    document.title = `${formatTime(remainingSeconds)} — Focus Flow`;
  }

  function startTimer() {
    if (running) return;
    running = true;
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    modeButtons.forEach((btn) => (btn.disabled = true));
    timerId = setInterval(tick, 1000);
  }

  function stopTimer() {
    running = false;
    clearInterval(timerId);
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    modeButtons.forEach((btn) => (btn.disabled = false));
  }

  function resetTimer() {
    stopTimer();
    remainingSeconds = totalSeconds;
    updateDisplay();
    document.title = "Focus Flow";
  }

  startBtn.addEventListener("click", startTimer);
  pauseBtn.addEventListener("click", stopTimer);
  resetBtn.addEventListener("click", resetTimer);

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setMode(Number(btn.dataset.minutes), btn.dataset.mode);
    });
  });

  clearLogBtn.addEventListener("click", () => {
    if (confirm("Clear today's session log? This can't be undone.")) {
      const raw = localStorage.getItem("focusflow_sessions");
      if (raw) {
        try {
          const all = JSON.parse(raw);
          const today = new Date().toDateString();
          const kept = all.filter((s) => s.date !== today);
          localStorage.setItem("focusflow_sessions", JSON.stringify(kept));
        } catch {
          localStorage.removeItem("focusflow_sessions");
        }
      }
      renderLog();
    }
  });

  // init
  updateDisplay();
  renderLog();
})();
