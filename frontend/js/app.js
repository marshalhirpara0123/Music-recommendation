// // js/app.js - behaviors for index.html (search + preview recommendations)
// document.addEventListener('DOMContentLoaded', () => {
//   const searchBtn = document.getElementById('searchBtn');
//   const searchInput = document.getElementById('searchInput');

//   if (searchBtn) {
//     searchBtn.addEventListener('click', () => {
//       const q = (searchInput.value || '').trim();
//       if (!q) return alert('Please enter a song or artist');
//       // save to localStorage so recommendations page can read
//       localStorage.setItem('lastSearch', q);
//       window.location.href = 'recommendations.html';
//     });
//   }

//   // quick search tags
//   document.querySelectorAll('.tag').forEach(btn => {
//     btn.addEventListener('click', () => {
//       const q = btn.textContent.trim();
//       localStorage.setItem('lastSearch', q);
//       window.location.href = 'recommendations.html';
//     });
//   });

//   // preview recommendations on home page
//   const previewList = document.getElementById('previewList');
//   if (previewList) {
//     fetch('/api/recommend')
//       .then(r => r.json())
//       .then(data => {
//         previewList.innerHTML = '';
//         let currentAudio = null;

//         (data.slice(0, 4)).forEach(track => {
//           const card = document.createElement('div');
//           card.className = 'song-card small';
//           card.innerHTML = `
//             <img src="${track.albumArt || 'https://via.placeholder.com/150'}" alt="Album art">
//             <div class="song-meta">
//               <h3>${escapeHtml(track.title)}</h3>
//               <p class="artist">${escapeHtml(track.artist)}</p>
//             </div>
//             <button class="play-btn" aria-label="Play"><i>▶</i></button>
//           `;

//           // play preview
//           const playBtn = card.querySelector('.play-btn');
//           playBtn.addEventListener('click', () => {
//             if (!track.previewUrl) {
//               alert('Preview not available for this track');
//               return;
//             }

//             // stop currently playing audio
//             if (currentAudio) {
//               currentAudio.pause();
//               currentAudio = null;
//               const oldBtn = previewList.querySelector('.playing');
//               if (oldBtn) {
//                 oldBtn.innerHTML = '<i>▶</i>';
//                 oldBtn.classList.remove('playing');
//               }
//             }

//             // start new one
//             if (!playBtn.classList.contains('playing')) {
//               currentAudio = new Audio(track.previewUrl);
//               currentAudio.play();
//               playBtn.innerHTML = '<i>⏸</i>';
//               playBtn.classList.add('playing');

//               currentAudio.addEventListener('ended', () => {
//                 playBtn.innerHTML = '<i>▶</i>';
//                 playBtn.classList.remove('playing');
//                 currentAudio = null;
//               });
//             }
//           });

//           previewList.appendChild(card);
//         });
//       })
//       .catch(() => {
//         // ignore preview errors
//       });
//   }
// });

// function escapeHtml(unsafe) {
//   return String(unsafe).replace(/[&<>"']/g, m => (
//     { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]
//   ));
// }


// js/app.js - behaviors for index.html (search + preview recommendations)
document.addEventListener('DOMContentLoaded', () => {
  // Check authentication status and update nav
  checkAuthStatus();

  const searchBtn = document.getElementById('searchBtn');
  const searchInput = document.getElementById('searchInput');
  const searchTypeSelect = document.getElementById('searchType'); // 🔹 dropdown or radio group in HTML

  if (searchBtn) {
    searchBtn.addEventListener('click', () => {
      const q = (searchInput.value || '').trim();
      const type = searchTypeSelect ? searchTypeSelect.value : 'song';

      if (!q) return alert('Please enter a search term');

      // save query + type
      localStorage.setItem('lastSearch', q);
      localStorage.setItem('lastSearchType', type);

      window.location.href = 'recommendations.html';
    });
  }

  // quick search tags
  document.querySelectorAll('.tag').forEach(btn => {
    btn.addEventListener('click', () => {
      const q = btn.textContent.trim();
      localStorage.setItem('lastSearch', q);
      localStorage.setItem('lastSearchType', 'song'); // 🔹 default to song
      window.location.href = 'recommendations.html';
    });
  });

  // logout button
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await fetch('/api/logout', { method: 'POST' });
        window.location.reload(); // refresh to update nav
      } catch (err) {
        console.error('Logout error:', err);
        alert('Logout failed. Please try again.');
      }
    });
  }

  // preview recommendations on home page
  const previewList = document.getElementById('previewList');
  if (previewList) {
    fetch('/api/recommend')
      .then(r => r.json())
      .then(data => {
        previewList.innerHTML = '';
        let currentAudio = null;

        (data.slice(0, 4)).forEach(track => {
          const card = document.createElement('div');
          card.className = 'song-card small';
          card.innerHTML = `
            <img src="${track.albumArt || 'https://via.placeholder.com/150'}" alt="Album art">
            <div class="song-meta">
              <h3>${escapeHtml(track.title)}</h3>
              <p class="artist">${escapeHtml(track.artist)}</p>
            </div>
            <button class="play-btn" aria-label="Play"><i>▶</i></button>
          `;

          // play preview
          const playBtn = card.querySelector('.play-btn');
          playBtn.addEventListener('click', () => {
            if (!track.previewUrl) {
              alert('Preview not available for this track');
              return;
            }

            // stop current audio if playing
            if (currentAudio) {
              currentAudio.pause();
              currentAudio = null;
              const oldBtn = previewList.querySelector('.playing');
              if (oldBtn) {
                oldBtn.innerHTML = '<i>▶</i>';
                oldBtn.classList.remove('playing');
              }
            }

            // play new track
            if (!playBtn.classList.contains('playing')) {
              currentAudio = new Audio(track.previewUrl);
              currentAudio.play();
              playBtn.innerHTML = '<i>⏸</i>';
              playBtn.classList.add('playing');

              currentAudio.addEventListener('ended', () => {
                playBtn.innerHTML = '<i>▶</i>';
                playBtn.classList.remove('playing');
                currentAudio = null;
              });
            }
          });

          previewList.appendChild(card);
        });
      })
      .catch(() => {
        // ignore preview errors
      });
  }
});

// Function to check authentication status and update nav visibility
async function checkAuthStatus() {
  try {
    const res = await fetch('/api/session-status');
    const data = await res.json();
    const isLoggedIn = data.isLoggedIn;

    // Toggle nav elements based on auth status
    document.querySelectorAll('.guest-only').forEach(el => {
      el.classList.toggle('hidden', isLoggedIn);
    });
    document.querySelectorAll('.auth-only').forEach(el => {
      el.classList.toggle('hidden', !isLoggedIn);
    });
  } catch (err) {
    console.error('Error checking auth status:', err);
    // Default to guest view if error
    document.querySelectorAll('.guest-only').forEach(el => {
      el.classList.remove('hidden');
    });
    document.querySelectorAll('.auth-only').forEach(el => {
      el.classList.add('hidden');
    });
  }
}

function escapeHtml(unsafe) {
  return String(unsafe).replace(/[&<>"']/g, m =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])
  );
}
