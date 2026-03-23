/**
 * result.js — Score display and answer review page
 */

document.addEventListener('DOMContentLoaded', async () => {
  if (!auth.requireAuth()) return;
  auth.populateNav();
  auth.bindLogout();

  const params    = new URLSearchParams(window.location.search);
  const attemptId = params.get('attempt');

  if (!attemptId) {
    window.location.href = '/aptitude.html';
    return;
  }

  await loadResult(attemptId);
});

async function loadResult(attemptId) {
  try {
    const res = await api.test.getAttempt(attemptId);
    const attempt = res.attempt;

    renderScoreHero(attempt);
    renderBreakdown(attempt);
    renderAnswerReview(attempt);
    setEl('chapter-name-display', attempt.chapterName);

  } catch (err) {
    document.getElementById('result-main').innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <h3>Could not load result</h3>
        <p>${err.message}</p>
        <a href="/aptitude.html" class="btn btn-secondary" style="margin-top:16px">Back to Aptitude</a>
      </div>`;
  }
}

function renderScoreHero(attempt) {
  const pct = (attempt.score / attempt.totalQuestions) * 100;
  const grade = pct >= 90 ? { label: 'Excellent', color: 'var(--green-400)' }
              : pct >= 70 ? { label: 'Good',      color: 'var(--teal-400)' }
              : pct >= 50 ? { label: 'Average',   color: 'var(--amber-400)' }
              :             { label: 'Needs Work', color: 'var(--red-400)' };

  setEl('result-score',    `${attempt.score}/${attempt.totalQuestions}`);
  setEl('result-grade',    grade.label);
  setEl('result-time',     formatTime(attempt.timeTakenSeconds));
  setEl('result-chapter',  attempt.chapterName);

  const gradeEl = document.getElementById('result-grade');
  if (gradeEl) gradeEl.style.color = grade.color;

  const scoreEl = document.getElementById('result-score');
  if (scoreEl) scoreEl.style.color = grade.color;

  // Animate the score circle
  const ring = document.querySelector('.result-ring-fill');
  if (ring) {
    const circumference = 339; // 2π × 54
    const offset = circumference - (pct / 100) * circumference;
    setTimeout(() => {
      ring.style.transition = 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)';
      ring.style.strokeDashoffset = offset;
      ring.style.stroke = grade.color;
    }, 100);
  }
}

function renderBreakdown(attempt) {
  setEl('bd-correct',  attempt.correctCount);
  setEl('bd-wrong',    attempt.wrongCount);
  setEl('bd-skipped',  attempt.skippedCount);
  setEl('bd-time',     formatTime(attempt.timeTakenSeconds));
  setEl('bd-accuracy', `${Math.round((attempt.correctCount / attempt.totalQuestions) * 100)}%`);

  // Mini bar chart
  const barContainer = document.getElementById('score-bars');
  if (barContainer) {
    const total = attempt.totalQuestions;
    barContainer.innerHTML = `
      <div class="score-bar-row">
        <span class="bar-label">Correct</span>
        <div class="bar-track">
          <div class="bar-fill" style="width:${(attempt.correctCount/total)*100}%; background:var(--green-500);"></div>
        </div>
        <span class="bar-val" style="color:var(--green-400)">${attempt.correctCount}</span>
      </div>
      <div class="score-bar-row">
        <span class="bar-label">Wrong</span>
        <div class="bar-track">
          <div class="bar-fill" style="width:${(attempt.wrongCount/total)*100}%; background:var(--red-500);"></div>
        </div>
        <span class="bar-val" style="color:var(--red-400)">${attempt.wrongCount}</span>
      </div>
      <div class="score-bar-row">
        <span class="bar-label">Skipped</span>
        <div class="bar-track">
          <div class="bar-fill" style="width:${(attempt.skippedCount/total)*100}%; background:var(--navy-500);"></div>
        </div>
        <span class="bar-val" style="color:var(--text-muted)">${attempt.skippedCount}</span>
      </div>`;
  }
}

function renderAnswerReview(attempt) {
  const container = document.getElementById('answer-review');
  if (!container) return;

  container.innerHTML = attempt.answers.map((slot, i) => {
    const isCorrect  = slot.isCorrect;
    const isSkipped  = slot.selectedAnswer === null;
    const statusIcon = isCorrect ? '✓' : isSkipped ? '—' : '✗';
    const statusColor = isCorrect ? 'var(--green-400)'
                      : isSkipped ? 'var(--text-muted)'
                      : 'var(--red-400)';

    return `
      <div class="review-card ${isCorrect ? 'correct' : isSkipped ? 'skipped' : 'wrong'}">
        <div class="review-header">
          <div class="review-q-num" style="color:var(--text-muted); font-family:var(--font-mono); font-size:0.8125rem;">
            Q${i + 1}
          </div>
          <div class="review-status" style="color:${statusColor}; font-weight:700; font-size:1rem;">
            ${statusIcon}
          </div>
        </div>

        <div class="review-question">${slot.questionText}</div>

        <div class="review-options">
          ${slot.options.map(opt => {
            const isThis     = opt.label === slot.selectedAnswer;
            const isCorrectOpt = opt.label === slot.correctAnswer;
            let style = '';
            if (isCorrectOpt) style = 'border-color:var(--green-400); background:rgba(34,197,94,0.08);';
            else if (isThis && !isCorrect) style = 'border-color:var(--red-400); background:rgba(239,68,68,0.08);';
            return `
              <div class="review-option" style="${style}">
                <span class="review-opt-label">${opt.label}</span>
                <span class="review-opt-text">${opt.text}</span>
                ${isCorrectOpt ? '<span class="review-opt-tag correct-tag">✓ Correct</span>' : ''}
                ${isThis && !isCorrect ? '<span class="review-opt-tag wrong-tag">✗ Your answer</span>' : ''}
              </div>`;
          }).join('')}
        </div>

        ${slot.explanation ? `
          <div class="review-explanation">
            <div class="explanation-label">💡 Explanation</div>
            <div class="explanation-text">${slot.explanation}</div>
          </div>` : ''}
      </div>`;
  }).join('');
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}
