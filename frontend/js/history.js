// js/history.js
document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('history');
  const clearBtn = document.getElementById('clearHistory');

  if (!container) return;

  // Fetch session status to check login
  fetch('/api/session-status')
    .then(res => res.json())
    .then(session => {
      if (!session.isLoggedIn) {
        container.innerHTML = '<p class="small-muted">Please log in to view your play history.</p>';
        return;
      }

      // Fetch history
      fetch('/api/history')
        .then(res => res.json())
        .then(data => {
          if (!data.success) {
            container.innerHTML = '<p class="small-muted">Error loading history.</p>';
            return;
          }

          const history = data.history.slice(0, 20); // limit to 20

          if (history.length === 0) {
            container.innerHTML = '<p class="small-muted">No songs played yet — start listening!</p>';
          } else {
            history.forEach(item => {
              const div = document.createElement('div');
              div.className = 'card';
              div.innerHTML = `
                <div style="flex:1">
                  <h3>${escapeHtml(item.title || 'Unknown')}</h3>
                  <p class="small-muted">${escapeHtml(item.artist || 'Unknown Artist')} • ${new Date(item.playedAt).toLocaleString()}</p>
                </div>
                <button class="repeat" style="background:transparent;border:none;color:var(--muted);cursor:pointer" title="Play again">▶️</button>
              `;

              // play again
              div.querySelector('.repeat').addEventListener('click', () => {
                // Set in localStorage for recommendations page
                localStorage.setItem('lastSearch', item.title);
                window.location.href = 'recommendations.html';
              });

              container.appendChild(div);
            });
          }
        })
        .catch(err => {
          console.error('Error fetching history:', err);
          container.innerHTML = '<p class="small-muted">Error loading history.</p>';
        });
    })
    .catch(err => {
      console.error('Error checking session:', err);
      container.innerHTML = '<p class="small-muted">Error checking login status.</p>';
    });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (!confirm('Clear play history?')) return;
      fetch('/api/history', { method: 'DELETE' })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            container.innerHTML = '<p class="small-muted">No songs played yet — start listening!</p>';
          } else {
            alert('Error clearing history.');
          }
        })
        .catch(err => {
          console.error('Error clearing history:', err);
          alert('Error clearing history.');
        });
    });
  }
});

function escapeHtml(unsafe) {
  return String(unsafe).replace(/[&<>"']/g, m => (
    { '&': '&amp;', '<': '<', '>': '>', '"': '"', "'": '&#39;' }[m]
  ));
}
