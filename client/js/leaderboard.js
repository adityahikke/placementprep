/**
 * leaderboard.js — Leaderboard page logic
 */

let currentScope     = 'overall'; // 'overall' | 'chapter'
let currentChapterKey = null;
let myStudentId       = null;

document.addEventListener('DOMContentLoaded', async () => {
  if (!auth.requireAuth()) return;
  auth.populateNav();
  auth.bindLogout();

  const user = auth.getUser();
  myStudentId = user?.studentId;

  await Promise.all([loadChapterPills(), loadLeaderboard('overall')]);
});

async function loadChapterPills() {
  const container = document.getElementById('chapter-pills');
  if (!container) return;

  try {
    const res = await api.aptitude.getChapters();
    const pills = res.chapters.map(ch => `
      <button class="chapter-pill" data-key="${ch.chapterKey}" data-name="${ch.chapterName}"
              onclick="switchToChapter('${ch.chapterKey}', '${ch.chapterName}')">
        ${ch.chapterName}
      </button>`).join('');
    container.innerHTML = pills;
  } catch {}
}

async function loadLeaderboard(scope, chapterKey = null) {
  const tableBody = document.getElementById('lb-table-body');
  const podiumEl  = document.getElementById('lb-podium');
  const myRankEl  = document.getElementById('my-rank-bar');

  if (tableBody) tableBody.innerHTML = `
    <div style="padding:40px; text-align:center;">
      <div class="spinner" style="margin:auto"></div>
    </div>`;

  try {
    const [boardRes, myRankRes] = await Promise.all([
      scope === 'overall' ? api.leaderboard.getOverall() : api.leaderboard.getChapter(chapterKey),
      api.leaderboard.myRank(),
    ]);

    const rankings = boardRes.leaderboard?.rankings || [];
    const myEntry  = scope === 'overall'
      ? myRankRes?.overallRank
      : myRankRes?.chapterRanks?.[chapterKey];

    // My rank bar
    if (myRankEl && myEntry) {
      myRankEl.style.display = 'flex';
      setEl('my-rank-number', `#${myEntry}`);
    } else if (myRankEl) {
      myRankEl.style.display = 'none';
    }

    // Podium (top 3)
    if (podiumEl) renderPodium(rankings.slice(0, 3), podiumEl);

    // Table (rank 4+)
    if (tableBody) renderTable(rankings, tableBody);

    // Update heading
    setEl('lb-heading', scope === 'overall' ? 'Overall Aptitude' : boardRes.leaderboard?.chapterName || '');

  } catch (err) {
    if (tableBody) tableBody.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <h3>Could not load leaderboard</h3>
        <p>${err.message}</p>
      </div>`;
  }
}

function renderPodium(top3, container) {
  // Podium order: 2nd, 1st, 3rd
  const ordered = [top3[1], top3[0], top3[2]].filter(Boolean);

  if (ordered.length === 0) {
    container.innerHTML = '<p style="color:var(--text-muted); text-align:center; padding:24px">No entries yet</p>';
    return;
  }

  const crowns  = ['🥈', '🥇', '🥉'];
  const heights = [80, 120, 60];
  const ranks   = [2, 1, 3];

  container.innerHTML = ordered.map((entry, i) => {
    if (!entry) return '<div class="podium-slot"></div>';
    const initials = entry.studentName?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2) || '?';
    return `
      <div class="podium-slot">
        <div class="podium-avatar" title="${entry.studentName}">
          <span class="crown">${crowns[i]}</span>
          ${initials}
        </div>
        <div class="podium-name">${entry.studentName}</div>
        <div class="podium-score">${entry.highestScore}/10 · ${formatTime(entry.fastestTime)}</div>
        <div class="podium-bar" style="height:${heights[i]}px">${ranks[i]}</div>
      </div>`;
  }).join('');
}

function renderTable(rankings, container) {
  if (rankings.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🏆</div>
        <h3>Be the first on the board!</h3>
        <p>Take a test to get ranked.</p>
      </div>`;
    return;
  }

  const medals = ['🥇', '🥈', '🥉'];

  container.innerHTML = rankings.map((entry, i) => {
    const isMe     = entry.studentIdStr === myStudentId;
    const initials = entry.studentName?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2) || '?';

    return `
      <div class="lb-row ${isMe ? 'is-me' : ''}">
        <div class="rank-number">
          ${i < 3 ? `<span class="rank-medal">${medals[i]}</span>` : `#${entry.rank}`}
        </div>
        <div class="lb-student">
          <div class="lb-avatar">${initials}</div>
          <div class="lb-student-info">
            <div class="lb-student-name">${entry.studentName}${isMe ? ' (You)' : ''}</div>
            <div class="lb-student-meta">${entry.branch || ''} · Y${entry.year || ''}</div>
          </div>
        </div>
        <div class="lb-score">${entry.highestScore}<span>/10</span></div>
        <div class="lb-time col-time">${formatTime(entry.fastestTime)}</div>
        <div class="lb-attempts col-attempts">${entry.attempts}</div>
      </div>`;
  }).join('');
}

// ── Scope switching ──────────────────────────────────────
function switchToOverall() {
  currentScope     = 'overall';
  currentChapterKey = null;
  document.querySelectorAll('.lb-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('tab-overall')?.classList.add('active');
  document.querySelectorAll('.chapter-pill').forEach(p => p.classList.remove('active'));
  loadLeaderboard('overall');
}

function switchToChapter(key, name) {
  currentScope      = 'chapter';
  currentChapterKey = key;
  document.querySelectorAll('.lb-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('tab-chapter')?.classList.add('active');
  document.querySelectorAll('.chapter-pill').forEach(p => {
    p.classList.toggle('active', p.dataset.key === key);
  });
  loadLeaderboard('chapter', key);
}

// ── Utilities ────────────────────────────────────────────
function formatTime(seconds) {
  if (!seconds) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}
