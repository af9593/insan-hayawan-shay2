# Insan Hayawan Shay2 · إنسان حيوان شيء

A family party game: one screen (TV/PC) hosts, everyone plays on their own phone.

**Play:** https://af9593.github.io/insan-hayawan-shay2/

1. Open the link on the PC/TV. It shows a QR code and a 4-letter room code. The TV only displays; nobody needs to touch it
   (click it once if you want sound).
2. Everyone scans the QR code with their phone, types a name and picks an avatar.
3. The **first player to join is the party leader 👑**. On their phone they choose the language
   (العربية / English / Svenska), categories and rules, and press **Start** when everyone has joined.
   The leader can hand leadership to someone else; if the leader's phone is gone for 20 seconds, the next player takes over.
4. A letter is drawn. Fill in every category on your phone using the game's own keyboard.
   The first player to press **Done** stops the round for everyone. (The leader can also end a round if a letter is too hard.)
5. The TV reveals the answers one category at a time. Words the game doesn't know go to a quick
   👍/👎 vote on the phones; the leader can tap any answer to accept or reject it, and moves on with **Next**.

**Scoring:** *Classic*: unique answer 10, same answer as someone else 5, the only valid answer 20.
*Duplicates cancel*: unique 10, same answer 0.

## Tech

Vite + React + TypeScript + Tailwind. Realtime rooms use Supabase Realtime (broadcast + presence, no tables);
the TV holds the game state and keeps it in `localStorage`, so a refresh does not lose the game.
Word lists live in `src/data/words/`.

```sh
npm install
npm run dev      # http://localhost:5173  (TV: /#/host, phone: /#/join/CODE)
npm test
npm run build
```

Deployed by `.github/workflows/deploy.yml` on every push to `main`.
`.github/workflows/keepalive.yml` pings the free Supabase project every 3 days so it does not pause.
