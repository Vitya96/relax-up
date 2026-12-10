# Studio Voice Guidance MP3 Assets

Place studio-grade or AI-voice Ukrainian `.mp3` files in this folder (`assets/audio/voice/`):

- `01_start.mp3` — *"Приготуйтеся... Займіть зручне положення. Починаємо практику: тридцять глибоких вдихів та спокійних видихів."*
- `02_retention.mp3` — *"Останній глибокий вдих... повністю видихніть повітря і затримайте дихання. Розслабте тіло."*
- `03_recovery.mp3` — *"Час вийшов. Зробіть глибокий, повний вдих і затримайте дихання на п'ятнадцять секунд."*
- `04_finish.mp3` — *"Плавно видихніть. Вправу завершено, відчуйте спокій у тілі."*

When any `.mp3` file is missing, `src/utils/voiceGuide.ts` automatically falls back to the warmest available `uk-UA` neural/natural voice in `window.speechSynthesis` while strictly enforcing sequential `onended` playback.
