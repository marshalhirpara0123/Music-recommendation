# Implementation Plan for Song History in MongoDB

## Overview
Implement song play history storage in the user's MongoDB document, similar to playlists. History will be an array of played songs with timestamps. Backend: Extend schema, add routes. Frontend: Log plays, display history.

## Steps

- [x] **Step 1: Update User Model**  
  Edit `models/loginmodel.js` to add `history` array field with sub-schema (song + playedAt timestamp).

- [x] **Step 2: Create History Routes**  
  Create new file `routes/HistoryRoutes.js` with POST /:email/history (add song) and GET /:email/history (fetch history).

- [x] **Step 3: Mount History Routes in Server**  
  Edit `backend/server.js` to import and use `/api/history` routes.

- [x] **Step 4: Update History HTML**  
  Edit `frontend/history.html` to change title from "Search History" to "Play History".

- [x] **Step 5: Update History JS**  
  Edit `frontend/js/history.js` to fetch and display play history from backend API instead of localStorage. Add clear functionality if needed.

- [x] **Step 6: Update Recommendations JS**  
  Edit `frontend/js/recommendations.js` to POST to history API when a song starts playing in `playTrack`.

- [x] **Step 7: Update Playlist JS**  
  Edit `frontend/js/playlist.js` to POST to history API when a song starts playing in `playInFooter`.

- [x] **Step 8: Testing**  
  Run server, login, play songs, check history page and MongoDB.
