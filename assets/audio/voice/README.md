# Studio Voice Guidance MP3 Assets

Place studio-grade or AI-voice Ukrainian `.mp3` files in this folder (`assets/audio/voice/`):

- `01_start.mp3` — Початок практики (sequential `onended` before Breath 1)
- `01b_rhythm.mp3` — Ритм дихання (plays right after `01_start.mp3` ends as Breath 1 begins)
- `01c_ten_left.mp3` — Підказка на 20-му вдиху (overlay on Breath 20 with ambient ducking)
- `02_retention.mp3` — Початок затримки дихання (sequential `onended` before retention stopwatch/countdown)
- `02b_pre_recovery.mp3` — Попередження за 4 секунди до кінця затримки (if target > 10s)
- `03_recovery.mp3` — Відновлювальний вдих 15 секунд (sequential `onended` before 15s hold)
- `04_finish.mp3` — Завершення всієї практики (plays only after the final round completes)
- `05_next_round.mp3` — Перехід до наступного раунду (plays sequentially after 15s recovery on Round 1 & Round 2)

When any `.mp3` file is missing, `src/utils/voiceGuide.ts` automatically falls back to the warmest available `uk-UA` neural/natural voice in `window.speechSynthesis` while strictly enforcing sequential `onended` playback.
