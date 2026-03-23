/**
 * dashboard.js — Dashboard page logic
 */

document.addEventListener('DOMContentLoaded', async () => {
  if (!auth.requireAuth()) return;
  auth.populateNav();
  auth.bindLogout();

  await loadDashboard();
});

async function loadDashboard() {
  try {
    const [profileRes, rankRes, historyRes] = await Promise.all([
      api.profile.get(),
      api.leaderboard.myRank(),
      api.test.history(),
    ]);

    renderWelcome(profileRes.student);
    renderStats(profileRes.student, rankRes);
    renderRecentHistory(historyRes.attempts);
    renderChapterProgress(profileRes.student);

  } catch (err) {
    showToast('Failed to load dashboard data.', 'error');
    console.error(err);
  }
}

function renderWelcome(student) {
  const el = document.getElementById('welcome-name');
  if (el) {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    el.textContent = `${greeting}, ${student.name?.split(' ')[0] || student.studentId}`;
  }

  const metaEl = document.getElementById('student-meta');
  if (metaEl) {
    metaEl.textContent = `${student.branch} · Year ${student.year} · ${student.studentId}`;
  }
}

function renderStats(student, rankRes) {
  const apt = student.aptitude || {};

  setEl('stat-total-tests', apt.totalTestsAttempted ?? 0);
  setEl('stat-best-score', apt.overallHighestScore != null ? `${apt.overallHighestScore}/10` : '—');
  setEl('stat-avg-score', apt.overallAverageScore != null ? apt.overallAverageScore.toFixed(1) : '—');
  setEl('stat-rank', rankRes?.overallRank ? `#${rankRes.overallRank}` : '—');
}

function renderRecentHistory(attempts) {
  const container = document.getElementById('recent-history');
  if (!container) return;

  if (!attempts || attempts.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <h3>No tests taken yet</h3>
        <p>Head to the Aptitude module and take your first test!</p>
      </div>`;
    return;
  }

  const recent = attempts.slice(0, 5);

  container.innerHTML = recent.map(attempt => {
    const scorePercent = (attempt.score / attempt.totalQuestions) * 100;
    const scoreColor = scorePercent >= 70 ? 'var(--green-400)'
                     : scorePercent >= 40 ? 'var(--amber-400)'
                     : 'var(--red-400)';
    const date = new Date(attempt.attemptDate).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short'
    });

    return `
      <div class="history-row" onclick="window.location.href='/result.html?attempt=${attempt._id}'">
        <div class="history-chapter">${attempt.chapterName}</div>
        <div class="history-score" style="color:${scoreColor}; font-family: var(--font-mono); font-weight: 600;">
          ${attempt.score}/${attempt.totalQuestions}
        </div>
        <div class="history-time" style="font-family: var(--font-mono); font-size: 0.8125rem; color: var(--text-muted);">
          ${formatTime(attempt.timeTakenSeconds)}
        </div>
        <div class="history-date" style="font-size: 0.8125rem; color: var(--text-muted);">${date}</div>
      </div>`;
  }).join('');
}

function renderChapterProgress(student) {
  const container = document.getElementById('chapter-progress');
  if (!container) return;

  const chapterStats = student.aptitude?.chapterStats || [];

  if (chapterStats.length === 0) {
    container.innerHTML = `<p style="color:var(--text-muted); font-size:0.875rem; padding: 12px 0;">
      Complete tests to see your chapter progress.</p>`;
    return;
  }

  container.innerHTML = chapterStats.map(c => {
    const pct = (c.highestScore / 10) * 100;
    return `
      <div class="chapter-prog-row" style="margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
          <span style="font-size:0.875rem; color:var(--text-secondary);">${c.chapterName}</span>
          <span style="font-family:var(--font-mono); font-size:0.8125rem; color:var(--text-primary);">
            ${c.highestScore}/10
          </span>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${pct >= 70 ? '' : pct >= 40 ? 'amber' : 'red'}"
               style="width: ${pct}%"></div>
        </div>
        <div style="font-size:0.75rem; color:var(--text-muted); margin-top:4px;">
          ${c.attempts} attempt${c.attempts !== 1 ? 's' : ''}
        </div>
      </div>`;
  }).join('');
}

// ── Utilities ────────────────────────────────────────────
function setEl(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container')
    || Object.assign(document.createElement('div'), {
        id: 'toast-container', className: 'toast-container'
       });
  if (!document.getElementById('toast-container')) document.body.appendChild(container);

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}