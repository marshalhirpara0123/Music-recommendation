// // js/playlist.js
// document.addEventListener('DOMContentLoaded', () => {
//   const container = document.getElementById('playlist');
//   const playlist = JSON.parse(localStorage.getItem('playlist') || '[]');

//   if (!container) return;
//   if (playlist.length === 0) {
//     container.innerHTML = '<p class="small-muted">Your playlist is empty. Add songs from Recommendations.</p>';
//     return;
//   }

//   playlist.forEach(track => {
//     const div = document.createElement('div');
//     div.className = 'card';
//     div.innerHTML = `
//       <img src="${track.albumArt || 'https://via.placeholder.com/150'}" alt="album">
//       <div>
//         <h3>${escapeHtml(track.title)}</h3>
//         <p class="small-muted">${escapeHtml(track.artist)}</p>
//       </div>
//       <button class="remove" style="margin-left:auto;background:transparent;border:none;color:var(--muted);cursor:pointer">Remove</button>
//     `;
//     div.querySelector('.remove').addEventListener('click', () => {
//       const arr = JSON.parse(localStorage.getItem('playlist') || '[]');
//       const filtered = arr.filter(t => !(t.id && t.id === track.id) && !(t.title === track.title && t.artist === track.artist && !t.id));
//       localStorage.setItem('playlist', JSON.stringify(filtered));
//       div.remove();
//       if (filtered.length === 0) container.innerHTML = '<p class="small-muted">Your playlist is empty. Add songs from Recommendations.</p>';
//     });
//     container.appendChild(div);
//   });
// });

// function escapeHtml(unsafe){
//   return String(unsafe).replace(/[&<>"']/g, function(m){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]; });
// }

// document.addEventListener('DOMContentLoaded', () => {
//   const container = document.getElementById('playlist');
//   const playlist = JSON.parse(localStorage.getItem('playlist') || '[]');

//   if (!container) return;

//   // If empty
//   if (playlist.length === 0) {
//     container.innerHTML = '<p class="small-muted">Your playlist is empty. Add songs from Recommendations.</p>';
//     return;
//   }

//   let currentAudio = null;

//   // 🔹 Add "Clear All" button at top
//   const clearAllBtn = document.createElement('button');
//   clearAllBtn.textContent = 'Clear All';
//   clearAllBtn.style.cssText = `
//     display:block;
//     margin:10px auto 20px;
//     padding:8px 14px;
//     background:#e63946;
//     color:#fff;
//     border:none;
//     border-radius:6px;
//     cursor:pointer;
//   `;
//   clearAllBtn.addEventListener('click', () => {
//     if (confirm('Are you sure you want to clear your playlist?')) {
//       localStorage.removeItem('playlist');
//       container.innerHTML = '<p class="small-muted">Your playlist is empty. Add songs from Recommendations.</p>';
//     }
//   });
//   container.appendChild(clearAllBtn);

//   // 🔹 Render tracks
//   playlist.forEach(track => {
//     const div = document.createElement('div');
//     div.className = 'card';
//     div.innerHTML = `
//       <img src="${track.albumArt || 'https://via.placeholder.com/150'}" alt="album">
//       <div>
//         <h3>${escapeHtml(track.title)}</h3>
//         <p class="small-muted">${escapeHtml(track.artist)}</p>
//       </div>
//       <button class="play" style="margin-left:auto;background:transparent;border:none;color:var(--muted);cursor:pointer">▶</button>
//       <button class="remove" style="margin-left:8px;background:transparent;border:none;color:var(--muted);cursor:pointer">✖</button>
//     `;

//     // ▶ Play/Pause preview
//     const playBtn = div.querySelector('.play');
//     playBtn.addEventListener('click', () => {
//       if (!track.previewUrl) {
//         alert('Preview not available for this track');
//         return;
//       }

//       // Stop current audio if another is playing
//       if (currentAudio) {
//         currentAudio.pause();
//         currentAudio = null;
//         const oldBtn = container.querySelector('.playing');
//         if (oldBtn) {
//           oldBtn.textContent = '▶';
//           oldBtn.classList.remove('playing');
//         }
//       }

//       // Start new audio
//       if (!playBtn.classList.contains('playing')) {
//         currentAudio = new Audio(track.previewUrl);
//         currentAudio.play();
//         playBtn.textContent = '⏸';
//         playBtn.classList.add('playing');

//         currentAudio.addEventListener('ended', () => {
//           playBtn.textContent = '▶';
//           playBtn.classList.remove('playing');
//           currentAudio = null;
//         });
//       }
//     });

//     // ✖ Remove individual track
//     const removeBtn = div.querySelector('.remove');
//     removeBtn.addEventListener('click', () => {
//       const arr = JSON.parse(localStorage.getItem('playlist') || '[]');
//       const filtered = arr.filter(
//         t => !(t.id && t.id === track.id) && !(t.title === track.title && t.artist === track.artist && !t.id)
//       );
//       localStorage.setItem('playlist', JSON.stringify(filtered));
//       div.remove();

//       if (filtered.length === 0) {
//         container.innerHTML = '<p class="small-muted">Your playlist is empty. Add songs from Recommendations.</p>';
//       }
//     });

//     container.appendChild(div);
//   });
// });

// function escapeHtml(unsafe) {
//   return String(unsafe).replace(/[&<>"']/g, m => (
//     { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]
//   ));
// }

document.addEventListener("DOMContentLoaded", async () => {
  const container = document.getElementById("playlist");
  if (!container) return;

  try {
    // 🔹 Fetch playlists from backend
    const res = await fetch("/api/playlists");
    const data = await res.json();

    if (!res.ok || !data.success) {
      container.innerHTML =
        '<p class="small-muted">Failed to load playlist. Please login again.</p>';
      return;
    }

    // Get Favorites playlist (or first playlist)
    const favorites =
      data.playlists.find((pl) => pl.name === "Favorites") || data.playlists[0];

    if (!favorites || favorites.songs.length === 0) {
      container.innerHTML =
        '<p class="small-muted">Your playlist is empty. Add songs from Recommendations.</p>';
      return;
    }

    let currentAudio = null;
    let currentPlayingIndex = -1;

    // 🔹 Render tracks
    favorites.songs.forEach((track, index) => {
      const div = document.createElement("div");
      div.className = "card";
      div.innerHTML = `
        <img src="${track.albumArt || "/images/cover.png"}" alt="album">
        <div>
          <h3>${escapeHtml(track.title)}</h3>
          <p class="small-muted">${escapeHtml(track.artist || "")}</p>
        </div>
        <button class="play" style="margin-left:auto;background:transparent;border:none;color:var(--muted);cursor:pointer">▶</button>
        <button class="remove" style="margin-left:8px;background:transparent;border:none;color:var(--muted);cursor:pointer">✖</button>
      `;

      // ▶ Play/Pause preview
      const playBtn = div.querySelector(".play");
      playBtn.addEventListener("click", () => {
        currentPlayingIndex = index;
        playInFooter(track, index);
      });

      

      // ✖ Remove from playlist
      const removeBtn = div.querySelector(".remove");
      removeBtn.addEventListener("click", async () => {
        try {
          const delRes = await fetch(
            `/api/playlists/Favorites/songs/${index}`,
            {
              method: "DELETE",
            }
          );
          const delData = await delRes.json();

          if (delRes.ok && delData.success) {
            div.remove();
            if (container.querySelectorAll(".card").length === 0) {
              container.innerHTML =
                '<p class="small-muted">Your playlist is empty. Add songs from Recommendations.</p>';
            }
          } else {
            alert("Failed to remove song");
          }
        } catch (err) {
          console.error("Remove failed", err);
          alert("Error removing song");
        }
      });

      container.appendChild(div);
    });

    let fakeTimer = null;
      let isPlaying = false;
      let elapsed = 0;
      let total = 15; // 15 seconds

      async function playInFooter(song, index) {
        const footer = document.getElementById("playerFooter");
        const albumArt = document.getElementById("footerAlbumArt");
        const titleEl = footer.querySelector(".footer-title");
        const artistEl = footer.querySelector(".footer-artist");
        const progress = footer.querySelector(".progress");
        const playBtn = document.getElementById("footerPlayPause");
        const currentTime = document.getElementById("currentTime");
        const totalTime = document.getElementById("totalTime");

        footer.style.display = "flex";
        albumArt.src = song.albumArt || "images/default_album.png";
        titleEl.textContent = song.title;
        artistEl.textContent = song.artist;

        elapsed = 0;
        progress.value = 0;
        isPlaying = true;

        // Add to history
        try {
          await fetch('/api/history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: song.title,
              artist: song.artist,
              album: song.album || '',
              url: song.url || ''
            })
          });
        } catch (err) {
          console.warn('Failed to add to history:', err);
        }

        playBtn.textContent = "⏸";
        currentTime.textContent = "0:00";
        totalTime.textContent = "0:15";

        clearInterval(fakeTimer);
        fakeTimer = setInterval(() => {
          if (!isPlaying) return;
          elapsed += 0.1;
          progress.value = (elapsed / total) * 100;
          let seconds = Math.floor(elapsed);
          currentTime.textContent = `0:${
            seconds < 10 ? "0" + seconds : seconds
          }`;
          if (elapsed >= total) {
            clearInterval(fakeTimer);
            progress.value = 0;
            elapsed = 0;
            isPlaying = false;
            playBtn.textContent = "▶";
            currentTime.textContent = "0:00";

            // Auto-play next or recommend
            if (index >= 0 && index < favorites.songs.length - 1) {
              // Play next song
              currentPlayingIndex = index + 1;
              playInFooter(favorites.songs[currentPlayingIndex], currentPlayingIndex);
            } else if (index === favorites.songs.length - 1 || index === -1) {
              // Last song or recommended song ended, recommend and play first
              fetch('/api/model/recommend', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ song: song.title, n: 5 })
              })
              .then(res => res.json())
              .then(data => {
                if (data.songs && data.songs.length > 0) {
                  const recommended = data.songs[0];
                  // Ensure recommended has necessary fields
                  recommended.albumArt = recommended.albumArt || recommended.image_url || "/images/cover.png";
                  playInFooter(recommended, -1);
                } else {
                  console.log("No recommendations available");
                }
              })
              .catch(err => {
                console.error("Error fetching recommendations:", err);
              });
            }
          }
        }, 100);

        // Play/Pause toggle
        playBtn.onclick = () => {
          if (isPlaying) {
            isPlaying = false;
            playBtn.textContent = "▶";
          } else if (elapsed < total) {
            isPlaying = true;
            playBtn.textContent = "⏸";
          }
        };
      }
  } catch (err) {
    console.error("Error loading playlist:", err);
    container.innerHTML =
      '<p class="small-muted">Something went wrong while fetching playlist.</p>';
  }
});

function escapeHtml(unsafe) {
  return String(unsafe).replace(
    /[&<>"']/g,
    (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[
        m
      ])
  );
}
