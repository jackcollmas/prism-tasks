# Prism Tasks

A personal task manager with multi-account workspaces, recurring tasks, notes, and an **AI Schedule** tab powered by **Prism** (Groq `openai/gpt-oss-120b`).

## Features
- **Multi-Account Workspaces**: Organize tasks across Personal, Portfolio, Updates, Videos, etc.
- **Schedule Tab**: 4-block daily structure (`HOME`, `WORK`, `CHURCH`) with auto-day detection, time-based progress squares, and continuous task queues.
- **Prism AI Assistant**: Chat with Prism to fill `BLANK` slots, adjust your schedule for the day, or reorder tasks.

## Local Setup
1. Copy `.env.example` to `.env` and add your Groq API key:
   ```
   GROQ_API_KEY=your_groq_api_key_here
   ```
2. Start the local dev server:
   ```bash
   node dev-server.js
   ```
3. Open `http://localhost:3000`.
