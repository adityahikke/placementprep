/**
 * profile.js — Student profile page
 */

document.addEventListener('DOMContentLoaded', async () => {
  if (!auth.requireAuth()) return;
  auth.populateNav();
  auth.bindLogout();

  await loadProfile();
  setupEditForm();
});

async function loadProfile() {
  try {
    const res = await api.profile.get();
    renderProfile(res.student);
    renderChapterStats(res.student);
    renderRankHistory(res.student);
  } catch (err) {
    showToast('Failed to load profile: ' + err.message, 'error');
  }
}

function renderProfile(student) {
  const initials = student.name
    ? student.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : student.studentId.slice(0, 2).toUpperCase();

  setEl('profile-avatar-initials', initials);
  setEl('profile-name',       student.name || 'Unknown');
  setEl('profile-studentid',  student.studentId);
  setEl('profile-email',      student.email || '—');
  setEl('profile-branch',     student.branch || '—');
  setEl('profile-year',       student.year ? `Year ${student.year}` : '—');
  setEl('profile-joined',     new Date(student.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric'
  }));

  // Stats
  const apt = student.aptitude || {};
  setEl('profile-total-tests',   apt.totalTestsAttempted ?? 0);
  setEl('profile-best-score',    apt.overallHighestScore != null ? `${apt.overallHighestScore}/10` : '—');
  setEl('profile-avg-score',     apt.overallAverageScore != null ? apt.overallAverageScore.toFixed(1) : '—');

  // Pre-fill edit form
  const nameInput   = document.getElementById('edit-name');
  const emailInput  = document.getElementById('edit-email');
  const branchInput = document.getElementById('edit-branch');
  const yearInput   = document.getElementById('edit-year');
  if (nameInput)   nameInput.value   = student.name || '';
  if (emailInput)  emailInput.value  = student.email || '';
  if (branchInput) branchInput.value = student.branch || '';
  if (yearInput)   yearInput.value   = student.year || '';
}

function renderChapterStats(student) {
  const container = document.getElementById('chapter-stats-list');
  if (!container) return;

  const stats = student.aptitude?.chapterStats || [];

  if (stats.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding:32px 0">
      <div class="empty-icon">📊</div>
      <h3>No chapter data yet</h3>
      <p>Take some tests to see your stats here.</p>
    </div>`;
    return;
  }

  container.innerHTML = stats.map(c => {
    const pct = (c.highestScore / 10) * 100;
    const avgScore = c.attempts > 0 ? (c.totalScore / c.attempts).toFixed(1) : 0;
    return `
      <div class="chapter-stat-card">
        <div class="csc-header">
          <span class="csc-name">${c.chapterName}</span>
          <span class="badge ${pct >= 70 ? 'badge-teal' : pct >= 40 ? 'badge-amber' : 'badge-red'}">
            ${c.highestScore}/10
          </span>
        </div>
        <div class="csc-meta">
          <span>${c.attempts} attempt${c.attempts !== 1 ? 's' : ''}</span>
          <span>Avg: ${avgScore}</span>
          <span>${c.fastestTime ? '⚡ ' + formatTime(c.fastestTime) : ''}</span>
        </div>
        <div class="progress-track" style="margin-top:10px">
          <div class="progress-fill" style="width:${pct}%"></div>
        </div>
      </div>`;
  }).join('');
}

function renderRankHistory(student) {
  const container = document.getElementById('rank-history-list');
  if (!container) return;

  const history = student.rankHistory || [];

  if (history.length === 0) {
    container.innerHTML = `<p style="color:var(--text-muted); font-size:0.875rem; padding:16px 0">
      Rank history will appear after you complete tests.</p>`;
    return;
  }

  container.innerHTML = history.slice(-10).reverse().map(h => `
    <div class="rank-history-row">
      <span class="rh-chapter">${h.chapterName}</span>
      <span class="rh-rank" style="font-family:var(--font-mono); color:var(--teal-400)">#${h.rank}</span>
      <span class="rh-score" style="font-family:var(--font-mono)">${h.score}/10</span>
      <span class="rh-date" style="color:var(--text-muted); font-size:0.8125rem;">
        ${new Date(h.recordedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
      </span>
    </div>`).join('');
}

// ── Edit Form ────────────────────────────────────────────
function setupEditForm() {
  const form     = document.getElementById('edit-profile-form');
  const editBtn  = document.getElementById('btn-edit-profile');
  const cancelBtn = document.getElementById('btn-cancel-edit');
  const editSection = document.getElementById('edit-section');

  if (editBtn) {
    editBtn.addEventListener('click', () => {
      editSection.style.display = 'block';
      editBtn.style.display     = 'none';
    });
  }

  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      editSection.style.display = 'none';
      if (editBtn) editBtn.style.display = 'inline-flex';
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById('btn-save-profile');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';

      try {
        const res = await api.profile.update({
          name:   document.getElementById('edit-name').value.trim(),
          email:  document.getElementById('edit-email').value.trim(),
          branch: document.getElementById('edit-branch').value,
          year:   parseInt(document.getElementById('edit-year').value),
        });

        auth.setUser({ ...auth.getUser(), ...res.student });
        await loadProfile();

        editSection.style.display = 'none';
        if (editBtn) editBtn.style.display = 'inline-flex';
        showToast('Profile updated successfully!', 'success');

      } catch (err) {
        showToast('Update failed: ' + err.message, 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save Changes';
      }
    });
  }
}

// ── Utilities ────────────────────────────────────────────
function formatTime(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2,'0')}`;
}

function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function showToast(msg, type = 'info') {
  let c = document.getElementById('toast-container');
  if (!c) { c = Object.assign(document.createElement('div'), { id: 'toast-container', className: 'toast-container' }); document.body.appendChild(c); }
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}
