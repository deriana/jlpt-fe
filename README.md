# JLPTMaster Frontend — React + Vite + Shadcn Admin + Live2D + VOICEVOX

Frontend web application for **JLPTMaster**, built on the [`satnaing/shadcn-admin`](https://github.com/satnaing/shadcn-admin) template with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **Offline Live2D Cubism 2/4**, and **Windows VOICEVOX TTS Voice Switcher**.

---

## ✨ Feature Slices

1. **Progress Dashboard (`/`)**:
   - JLPT N4 & N3 Vocabulary, Kanji & Grammar Mastery Tracker toward the **90% 6-Month Coverage Goal**.
   - Daily review streak, 30-minute study goal tracker, weak-spot diagnostics, and `<1ms` local SQLite latency display.
2. **Interactive SRS Flashcards (`/tasks`)**:
   - SM-2 dynamic spaced repetition (`Again`, `Hard`, `Good`, `Easy`), custom OpenJLPT deck seeding, furigana toggle, one-click Windows VOICEVOX audio, and synced media timestamp playback.
3. **Anime & Music Sentence Miner (`/apps`)**:
   - Integrated `.srt` anime subtitle and `.lrc` Japanese song lyric parser with timestamp syncing, local audio/video file pairing, and **Automated OpenJLPT Vocabulary Matcher**.
4. **OpenJLPT Offline Dictionary (`/users`)**:
   - Instant zero-latency search across **7,811 Vocabulary**, **2,383 Kanji**, and **526 Grammar** entries from `evanclan/OpenJLPT`.
5. **Live2D AI Sensei Companion (`/chats`)**:
   - Interactive Live2D Canvas (`Mao Pro`, `Shiroko`, `Shizuku`) with Zoom/Pan, emotion reactions (`[joy]`, `[blush]`, `[surprise]`, `[sadness]`, `[anger]`), 20ms RMS audio lip-sync, Local AI (Ollama via WSL2-to-Windows auto-gateway), and Offline OpenJLPT Sensei fallback.
6. **Profile, Windows VOICEVOX & Local AI Settings (`/settings`)**:
   - Learner profile & JLPT target level, Windows Host VOICEVOX port 50021 gateway configuration & voice switcher, Local AI config, and offline JSON study database backup.

---

## 🚀 Quick Start

```bash
npm install --legacy-peer-deps
npm run dev
```
App runs at **`http://localhost:5173`** (proxying `/api` to `http://127.0.0.1:8090`).
