// public/js/recommendations.js
document.addEventListener("DOMContentLoaded", () => {
  const resultsList = document.getElementById("resultsList");
  const loadingEl = document.getElementById("loading");
  const noResultsEl = document.getElementById("noResults");
  const resultsQueryEl = document.getElementById("resultsQuery");
  const relatedList = document.getElementById("relatedList");

  const playerFooter = document.getElementById("playerFooter");
  const footerAlbumArt = document.getElementById("footerAlbumArt");
  const footerTitle = document.querySelector(".footer-title");
  const footerArtist = document.querySelector(".footer-artist");
  const footerPlayPause = document.getElementById("footerPlayPause");
  const currentTimeEl = document.getElementById("currentTime");
  const totalTimeEl = document.getElementById("totalTime");
  const progressEl = playerFooter ? playerFooter.querySelector(".progress") : document.querySelector('.progress');

  // Use the same fake-timer footer playback as `playlist.js` so behavior matches
  let fakeTimer = null;
  let isPlaying = false;
  let elapsed = 0;
  const PREVIEW_LEN = 15; // seconds
  let total = PREVIEW_LEN;
  let savedSongsSet = new Set();
  let allSearchResults = []; // Store all search results for auto-play
  let currentlyPlayingTrack = null; // Track currently playing song

  // Load saved songs
  async function loadSavedSongs() {
    try {
      const res = await fetch("/api/playlists/Favorites/songs");
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && Array.isArray(json.songs)) {
        savedSongsSet = new Set(
          json.songs.map((s) => `${s.title}::${s.artist}`)
        );
      }
    } catch (err) {
      console.warn("Could not load saved songs", err);
    }
  }

  function escapeHtml(unsafe) {
    return String(unsafe || "").replace(
      /[&<>"']/g,
      (m) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[m])
    );
  }

  // Create a song card
  function createCard(track, isRelated = false) {
    const div = document.createElement("div");
    div.className = "song-card";
    div.innerHTML = `
      <img src="${escapeHtml(
        track.albumArt || track.image || "images/cover.png"
      )}" alt="Album Art">
      <div class="song-info">
        <div class="song-title">${escapeHtml(track.title)}</div>
        <div class="song-artist">${escapeHtml(track.artist)}</div>
      </div>
      <button class="play-btn">▶</button>
      <button class="add-btn">+ Add</button>
    `;
    const playBtn = div.querySelector(".play-btn");
    const addBtn = div.querySelector(".add-btn");
    const key = `${track.title}::${track.artist}`;

    // Saved songs
    if (savedSongsSet.has(key)) {
      addBtn.textContent = "Saved";
      addBtn.classList.add("saved");
      addBtn.disabled = true;
    }

    // Hover play for related tracks
    if (isRelated) {
      playBtn.style.opacity = 0;
      div.addEventListener("mouseenter", () => (playBtn.style.opacity = 1));
      div.addEventListener("mouseleave", () => (playBtn.style.opacity = 0));
    }

    // Play button logic
    playBtn.addEventListener("click", () => {
      // Always play the selected track
      playTrack(track);
      // And always fetch new predictions based on the track so that
      // clicking a recommended/related song updates the related list
      // to be based on that newly-playing song.
      fetchPredictions(track);
    });

    // Add to favorites
    addBtn.addEventListener("click", async () => {
      addBtn.textContent = "Saving...";
      addBtn.disabled = true;
      try {
        const res = await fetch("/api/playlists/Favorites/songs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: track.title,
            artist: track.artist,
            album: track.genre || "",
            url: track.previewUrl || track.url || "",
            albumArt: track.albumArt || "images/cover.png",
          }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          savedSongsSet.add(key);
          addBtn.textContent = "Saved";
          addBtn.classList.add("saved");
        } else {
          addBtn.textContent = "+ Add";
          addBtn.disabled = false;
        }
      } catch (err) {
        console.error(err);
        addBtn.textContent = "+ Add";
        addBtn.disabled = false;
      }
    });

    return div;
  }

  // Load main search results
  async function loadSearchResults() {
    try {
      const q = localStorage.getItem("lastSearch") || "";
      const type = localStorage.getItem("lastSearchType") || "song";
      resultsQueryEl.textContent = q ? `for "${q}"` : "";
      loadingEl.style.display = "block";
      noResultsEl.style.display = "none";
      resultsList.innerHTML = "";

      if (!q) {
        loadingEl.style.display = "none";
        noResultsEl.style.display = "block";
        noResultsEl.textContent = "No search query provided.";
        return;
      }

      const resp = await fetch(
        `/api/recommend?type=${encodeURIComponent(
          type
        )}&query=${encodeURIComponent(q)}`
      );
      if (!resp.ok) throw new Error("Server error");
      const data = await resp.json();

      loadingEl.style.display = "none";
      if (!Array.isArray(data) || data.length === 0) {
        noResultsEl.style.display = "block";
        return;
      }

      for (const t of data) {
        const card = createCard(t);
        resultsList.appendChild(card);
      }
      allSearchResults = data; // Store results for auto-play functionality
    } catch (err) {
      console.error(err);
      loadingEl.style.display = "none";
      noResultsEl.style.display = "block";
      noResultsEl.textContent = "Could not load recommendations.";
    }
  }

  // Fetch first 5 predicted songs
  async function fetchPredictions(track) {
    relatedList.innerHTML =
      '<p class="small-muted">Loading related songs...</p>';
    console.log(
      `[Frontend] Fetching predictions for "${track.title}" by ${track.artist}`
    );

    try {
      // Call backend ML model
      const res = await fetch("/api/model/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ song: track.title, n: 5 }),
      });

      if (!res.ok) throw new Error(`Model service error: ${res.status}`);

      // Parse response JSON
      console.log("[Frontend] Sending request to model service");
      const data =  await res.json();
      console.log("[Frontend] Response from model service:", data);
      // Check for valid songs
      const items = data.songs || [];
      relatedList.innerHTML = "";

      if (items.length === 0) {
        relatedList.innerHTML =
          '<p class="small-muted">No related songs found.</p>';
        console.log("[Frontend] No related songs found.");
        return;
      }

      console.log(`[Frontend] Displaying ${items.length} predicted songs:`);

      items.forEach((s, idx) => {
        console.log(
          `${idx + 1}. Title: ${s.title}, Artist: ${s.artist}, Genre: ${
            s.genre
          }`
        );
        relatedList.appendChild(createCard(s, true));
      });
    } catch (err) {
      console.error("[Frontend] Failed to fetch predicted songs", err);
      relatedList.innerHTML =
        '<p class="small-muted">Failed to fetch related songs.</p>';
    }
  }

  // Play track and update footer — use fake timer like playlist.js so UI behaves identically
  async function playTrack(track) {
    currentlyPlayingTrack = track; // Store the track being played

    // Fire-and-forget history
    try {
      fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: track.title,
          artist: track.artist,
          album: track.genre || '',
          url: track.previewUrl || track.url || ''
        })
      }).catch(() => {});
    } catch (err) {
      console.warn('Failed to queue history:', err);
    }

    // Update footer UI
    if (playerFooter) playerFooter.style.display = 'flex';
    if (footerAlbumArt) footerAlbumArt.src = track.albumArt || 'images/cover.png';
    if (footerTitle) footerTitle.textContent = track.title;
    if (footerArtist) footerArtist.textContent = track.artist;
    if (footerPlayPause) footerPlayPause.textContent = '⏸';
    if (progressEl) progressEl.value = 0;
    if (currentTimeEl) currentTimeEl.textContent = '0:00';
    if (totalTimeEl) totalTimeEl.textContent = `0:${String(PREVIEW_LEN).padStart(2,'0')}`;

    // Start fake timer
    elapsed = 0;
    total = PREVIEW_LEN;
    isPlaying = true;

    clearInterval(fakeTimer);
    fakeTimer = setInterval(() => {
      if (!isPlaying) return;
      elapsed += 0.1;
      if (progressEl) progressEl.value = (elapsed / total) * 100;
      const seconds = Math.floor(elapsed);
      if (currentTimeEl) currentTimeEl.textContent = `0:${seconds < 10 ? '0'+seconds : seconds}`;

      if (elapsed >= total) {
        clearInterval(fakeTimer);
        if (progressEl) progressEl.value = 0;
        elapsed = 0;
        isPlaying = false;
        if (footerPlayPause) footerPlayPause.textContent = '▶';
        if (currentTimeEl) currentTimeEl.textContent = '0:00';

        // Auto-play first related song if present
        const firstRelatedCard = relatedList.querySelector('.song-card');
        if (firstRelatedCard) {
          const playBtn = firstRelatedCard.querySelector('.play-btn');
          if (playBtn) playBtn.click();
        }
      }
    }, 100);
  }

  function stopFooterPlayback() {
    if (fakeTimer) {
      clearInterval(fakeTimer);
      fakeTimer = null;
    }
    isPlaying = false;
    elapsed = 0;
    if (progressEl) progressEl.value = 0;
    if (currentTimeEl) currentTimeEl.textContent = '0:00';
    if (footerPlayPause) footerPlayPause.textContent = '▶';
  }

  // Footer play/pause toggle (mirrors playlist.js)
  if (footerPlayPause) {
    footerPlayPause.addEventListener('click', () => {
      if (!currentlyPlayingTrack) return;
      if (isPlaying) {
        // pause
        isPlaying = false;
        if (footerPlayPause) footerPlayPause.textContent = '▶';
      } else if (elapsed < total) {
        // resume
        isPlaying = true;
        if (footerPlayPause) footerPlayPause.textContent = '⏸';
      }
    });
  } else {
    console.warn('[player] footerPlayPause element not found');
  }

  // Startup
  (async () => {
    await loadSavedSongs();
    await loadSearchResults();
  })();
});
