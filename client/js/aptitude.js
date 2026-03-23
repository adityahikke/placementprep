/**
 * aptitude.js — Aptitude chapter list page
 */

document.addEventListener('DOMContentLoaded', async () => {
  if (!auth.requireAuth()) return;
  auth.populateNav();
  auth.bindLogout();

  await loadChapters();
});

async function loadChapters() {
  const grid = document.getElementById('chapters-grid');
  const loadingEl = document.getElementById('chapters-loading');

  try {
    const [chaptersRes, profileRes] = await Promise.all([
      api.aptitude.getChapters(),
      api.profile.get(),
    ]);

    if (loadingEl) loadingEl.style.display = 'none';

    const chapterStats = profileRes.student?.aptitude?.chapterStats || [];
    const statsMap = {};
    chapterStats.forEach(s => { statsMap[s.chapterName] = s; });

    if (!grid) return;
    grid.innerHTML = chaptersRes.chapters.map(chapter => {
      const stat = statsMap[chapter.chapterName];
      return buildChapterCard(chapter, stat);
    }).join('');

  } catch (err) {
    if (loadingEl) loadingEl.style.display = 'none';
    if (grid) grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">⚠️</div>
        <h3>Failed to load chapters</h3>
        <p>${err.message}</p>
      </div>`;
  }
}

function buildChapterCard(chapter, stat) {
  const hasAttempt = !!stat;
  const scorePercent = stat ? (stat.highestScore / 10) * 100 : 0;
  const scoreColor = !hasAttempt ? 'var(--text-muted)'
    : scorePercent >= 70 ? 'var(--green-400)'
    : scorePercent >= 40 ? 'var(--amber-400)'
    : 'var(--red-400)';

  const icons = {
    'Time and Distance': '🚀',
    'Time and Work': '⚙️',
    'Profit and Loss': '📈',
    'Percentages': '%',
    'Ratio and Proportion': '⚖️',
    'Permutation and Combination': '🔢',
    'Probability': '🎲',
  };

  const icon = icons[chapter.chapterName] || '📚';

  return `
    <div class="chapter-card card" onclick="window.location.href='/chapter.html?chapter=${chapter.chapterKey}'">
      <div class="chapter-card-header">
        <div class="chapter-icon">${icon}</div>
        ${hasAttempt
          ? `<span class="badge badge-teal">Attempted</span>`
          : `<span class="badge badge-gray">Not started</span>`}
      </div>

      <h3 class="chapter-title">${chapter.chapterName}</h3>
      <p class="chapter-desc">${chapter.description || 'Practice questions for placement prep'}</p>

      <div class="chapter-footer">
        <div class="chapter-stat">
          <div class="chapter-stat-val" style="color: ${scoreColor}">
            ${hasAttempt ? `${stat.highestScore}/10` : '—'}
          </div>
          <div class="chapter-stat-label">Best score</div>
        </div>
        <div class="chapter-stat">
          <div class="chapter-stat-val">
            ${hasAttempt ? stat.attempts : '0'}
          </div>
          <div class="chapter-stat-label">Attempts</div>
        </div>
        <div class="chapter-stat">
          <div class="chapter-stat-val">
            ${hasAttempt && stat.fastestTime ? formatTime(stat.fastestTime) : '—'}
          </div>
          <div class="chapter-stat-label">Best time</div>
        </div>
      </div>

      ${hasAttempt ? `
        <div class="progress-track" style="margin-top: 16px;">
          <div class="progress-fill" style="width: ${scorePercent}%"></div>
        </div>` : ''}

      <div class="chapter-actions">
        <button class="btn btn-primary btn-sm" onclick="event.stopPropagation(); goToTest('${chapter.chapterKey}')">
          Generate Test
        </button>
        <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation(); window.location.href='/chapter.html?chapter=${chapter.chapterKey}'">
          Study
        </button>
      </div>
    </div>`;
}

function goToTest(chapterKey) {
  window.location.href = `/test.html?chapter=${chapterKey}`;
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}