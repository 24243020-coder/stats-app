// ── Visitor counter + Likes ──────────────────────────────────
const BASE = window.location.hostname === 'localhost'
  ? 'http://localhost:3000'
  : window.location.origin;

let userHasLiked = localStorage.getItem('statiq_liked') === 'true';

async function loadEngagement() {
  try {
    const res = await fetch(`${BASE}/api/stats`);
    const d   = await res.json();
    if (d.success) {
      document.getElementById('visitor-count').textContent = Number(d.visitors).toLocaleString();
      document.getElementById('like-count').textContent    = Number(d.likes).toLocaleString();
    }
  } catch(e) {
    document.getElementById('visitor-count').textContent = '—';
    document.getElementById('like-count').textContent    = '—';
  }
  if (userHasLiked) {
    const btn = document.getElementById('like-btn');
    if (btn) {
      btn.classList.add('liked');
      btn.querySelector('.like-heart').textContent = '❤️';
      document.getElementById('like-text').textContent = 'Liked!';
    }
  }
}

async function toggleLike() {
  if (userHasLiked) return;
  try {
    const res = await fetch(`${BASE}/api/like`, { method: 'POST' });
    const d   = await res.json();
    if (d.success) {
      userHasLiked = true;
      localStorage.setItem('statiq_liked', 'true');
      const btn = document.getElementById('like-btn');
      btn.classList.add('liked');
      btn.querySelector('.like-heart').textContent = '❤️';
      document.getElementById('like-text').textContent = 'Liked!';
      document.getElementById('like-count').textContent = Number(d.likes).toLocaleString();
      btn.style.transform = 'scale(1.2)';
      setTimeout(() => btn.style.transform = 'scale(1)', 200);
    }
  } catch(e) {}
}

// Track visit on page load
async function trackVisit() {
  try { await fetch(`${BASE}/api/visit`, { method: 'POST' }); } catch(e) {}
}

window.addEventListener('load', () => {
  loadEngagement();
  trackVisit();
});
