/*
 * test.js — Active test engine
 * Handles: test generation, timer, question nav,
 *          answer selection, submission modal.
 */

// ── State ────────────────────────────────────────────────
const TestEngine = (() => {
  let state = {
    testId:       null,
    chapterName:  null,
    chapterKey:   null,
    questions:    [],
    answers:      {}, // { questionIndex: 'A'|'B'|'C'|'D'|null }
    currentIndex: 0,
    startTime:    null,
    timerInterval:null,
    timeLimit:    300, // seconds
    elapsed:      0,
    submitted:    false,
  };

  // ── Init ───────────────────────────────────────────────
  async function init() {
    if (!auth.requireAuth()) return;
    auth.populateNav();
    auth.bindLogout();

    const params = new URLSearchParams(window.location.search);
    state.chapterKey  = params.get('chapter');
    state.chapterName = params.get('name') || formatChapterName(state.chapterKey);

    if (!state.chapterKey) {
      window.location.href = '/aptitude.html';
      return;
    }

    // Update chapter name in header
    setEl('test-chapter-name', state.chapterName);

    await generateTest();
  }

  // ── Generate / fetch test ──────────────────────────────
  async function generateTest() {
    showLoading(true);

    try {
      const res = await api.test.generate(
        formatChapterName(state.chapterKey)
      );

      state.testId      = res.test.testId || res.test._id;
      state.questions   = res.test.questions;
      state.timeLimit   = res.test.timeLimitSeconds || 300;
      state.chapterName = res.test.chapterName || state.chapterName;

      // Init answers map
      state.questions.forEach((_, i) => { state.answers[i] = null; });

      setEl('test-chapter-name', state.chapterName);

      showLoading(false);
      renderQuestion(0);
      renderQuestionDots();
      startTimer();

    } catch (err) {
      showLoading(false);
      showError(`Failed to generate test: ${err.message}`);
    }
  }

  // ── Timer ──────────────────────────────────────────────
  function startTimer() {
    state.startTime = Date.now();
    state.elapsed   = 0;

    updateTimerUI(state.timeLimit);

    state.timerInterval = setInterval(() => {
      state.elapsed = Math.floor((Date.now() - state.startTime) / 1000);
      const remaining = state.timeLimit - state.elapsed;

      if (remaining <= 0) {
        clearInterval(state.timerInterval);
        autoSubmit();
        return;
      }

      updateTimerUI(remaining);
    }, 1000);
  }

  function updateTimerUI(remaining) {
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    const display = `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;

    setEl('timer-display', display);

    // Update ring
    const ring  = document.querySelector('.timer-ring .fill');
    const total = state.timeLimit;
    const circumference = 220;
    const offset = circumference - (remaining / total) * circumference;
    if (ring) ring.style.strokeDashoffset = offset;

    // Color states
    const timerEl  = document.querySelector('.timer-ring');
    const displayEl = document.getElementById('timer-display');

    if (remaining <= 60) {
      timerEl?.classList.add('danger');
      displayEl?.classList.add('danger');
      displayEl?.classList.remove('warning');
    } else if (remaining <= 120) {
      timerEl?.classList.add('warning');
      displayEl?.classList.add('warning');
    }

    // Update progress bar
    const pct = (state.elapsed / total) * 100;
    const progressFill = document.getElementById('test-progress-fill');
    if (progressFill) progressFill.style.width = `${pct}%`;

    // Update status label
    setEl('test-progress-label', `${state.elapsed}s elapsed`);
  }

  // ── Render current question ────────────────────────────
  function renderQuestion(index) {
    state.currentIndex = index;
    const q = state.questions[index];
    if (!q) return;

    setEl('question-number', `Question ${index + 1} of ${state.questions.length}`);
    setEl('question-text', q.questionText);

    // Badge
    const diffBadge = document.getElementById('question-difficulty');
    if (diffBadge && q.difficulty) {
      diffBadge.textContent = q.difficulty;
      diffBadge.className   = `badge diff-${q.difficulty}`;
    }

    // Options
    const optionsList = document.getElementById('options-list');
    if (optionsList) {
      optionsList.innerHTML = q.options.map(opt => {
        const isSelected = state.answers[index] === opt.label;
        return `
          <div class="option-item ${isSelected ? 'selected' : ''}"
               data-label="${opt.label}"
               onclick="TestEngine.selectAnswer(${index}, '${opt.label}')">
            <div class="option-label">${opt.label}</div>
            <div class="option-text">${opt.text}</div>
          </div>`;
      }).join('');
    }

    // Nav buttons
    const prevBtn = document.getElementById('btn-prev');
    const nextBtn = document.getElementById('btn-next');
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) {
      if (index === state.questions.length - 1) {
        nextBtn.textContent = 'Review & Submit';
        nextBtn.className   = 'btn btn-amber';
        nextBtn.onclick     = () => showSubmitModal();
      } else {
        nextBtn.textContent = 'Next →';
        nextBtn.className   = 'btn btn-primary';
        nextBtn.onclick     = () => navigate(1);
      }
    }

    // Update dot highlight
    updateDotHighlight(index);
  }

  // ── Question dot grid ──────────────────────────────────
  function renderQuestionDots() {
    const grid = document.getElementById('q-grid');
    if (!grid) return;

    grid.innerHTML = state.questions.map((_, i) => `
      <div class="q-dot ${i === state.currentIndex ? 'current' : ''}"
           id="q-dot-${i}"
           onclick="TestEngine.goToQuestion(${i})">${i + 1}</div>
    `).join('');
  }

  function updateDotHighlight(index) {
    document.querySelectorAll('.q-dot').forEach((dot, i) => {
      dot.classList.remove('current', 'answered', 'skipped');
      if (i === index) {
        dot.classList.add('current');
      } else if (state.answers[i] !== null) {
        dot.classList.add('answered');
      }
    });
  }

  // ── Select an answer ───────────────────────────────────
  function selectAnswer(qIndex, label) {
    state.answers[qIndex] = label;

    // Update option UI
    document.querySelectorAll('.option-item').forEach(el => {
      el.classList.toggle('selected', el.dataset.label === label);
    });

    // Update dot
    const dot = document.getElementById(`q-dot-${qIndex}`);
    if (dot && qIndex !== state.currentIndex) {
      dot.classList.add('answered');
    }

    // Auto-advance after 500ms if not last question
    if (qIndex < state.questions.length - 1) {
      setTimeout(() => navigate(1), 500);
    }
  }

  // ── Navigation ─────────────────────────────────────────
  function navigate(delta) {
    const next = state.currentIndex + delta;
    if (next >= 0 && next < state.questions.length) {
      renderQuestion(next);
    }
  }

  function goToQuestion(index) {
    renderQuestion(index);
  }

  // ── Submit modal ───────────────────────────────────────
  function showSubmitModal() {
    const answered = Object.values(state.answers).filter(a => a !== null).length;
    const unanswered = state.questions.length - answered;

    setEl('modal-answered', answered);
    setEl('modal-unanswered', unanswered);
    setEl('modal-elapsed', formatTime(state.elapsed));

    const modal = document.getElementById('submit-modal');
    if (modal) modal.style.display = 'flex';
  }

  function hideSubmitModal() {
    const modal = document.getElementById('submit-modal');
    if (modal) modal.style.display = 'none';
  }

  // ── Submit ─────────────────────────────────────────────
  async function submitTest() {
    if (state.submitted) return;
    state.submitted = true;

    clearInterval(state.timerInterval);
    hideSubmitModal();
    showLoading(true);

    const answers = state.questions.map((q, i) => ({
      questionId: q._id,
      selectedAnswer: state.answers[i] || null,
    }));

    const timeTaken = Math.min(state.elapsed, state.timeLimit);

    try {
      const res = await api.test.submit(state.testId, answers, timeTaken);
      // Navigate to result page
      window.location.href = `/result.html?attempt=${res.attemptId}`;
    } catch (err) {
      state.submitted = false;
      showLoading(false);
      showError(`Submission failed: ${err.message}`);
    }
  }

  // Auto-submit on time expiry
  function autoSubmit() {
    showToast('⏰ Time is up! Submitting your test...', 'info');
    setTimeout(() => submitTest(), 1000);
  }

  // ── UI helpers ─────────────────────────────────────────
  function showLoading(show) {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) overlay.style.display = show ? 'flex' : 'none';
  }

  function showError(msg) {
    const el = document.getElementById('test-error');
    if (el) {
      el.textContent = msg;
      el.style.display = 'block';
    }
  }

  function setEl(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function formatChapterName(key) {
    if (!key) return '';
    return key.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  function showToast(msg, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  }

  // Public API
  return {
    init,
    selectAnswer,
    navigate,
    goToQuestion,
    showSubmitModal,
    hideSubmitModal,
    submitTest,
  };
})();

document.addEventListener('DOMContentLoaded', () => TestEngine.init());

// Prevent accidental navigation away during test
window.addEventListener('beforeunload', (e) => {
  if (!TestEngine._submitted) {
    e.preventDefault();
    e.returnValue = '';
  }
});
