# Sound, 25 December 2026

The owner: "We currently have a silent game."

It was, near enough. The game played sounds, but the desk multiplied every one by 0.18, and each was already between 0.03 and 0.07. Recorded from the running game (`rec.mjs` taps whatever is wired to the speakers):

| Where | Before | Now |
|---|---|---|
| Main hall, walking | -39.2 LUFS | -24.8 LUFS |
| Cafe | -41.9 | -23.7 |
| Horde, pistol | -41.6 | -18.3 to -20.9 |
| Horde, a grenade | -41.3 | -17.2 to -17.7 |
| Title | not measured | -25.3 |
| Reactor hall | not measured | -24.8 |
| Lot | not measured | -26.1 |
| Night Watch | not measured | -25.8 |
| A talk | not measured | -25 |

Games usually sit between -16 and -24. The highest peak in any recording was -3.4 dB, so nothing clips.

## What there is

- **Ten songs** (`src/game/sound/songs.ts`), 60 to 91 seconds each. One tune, C D F A, runs through them.
- **Six places** (`rooms.ts`): cafe, halls, reactor, lot, parlor, and the plant with the power out.
- **122 effects** (`effects.ts`), about 380 takes. Every gun is its own gun. Footsteps know the floor. Eleven of them are voices.
- **No audio files.** It's all made in code on another thread as the game loads (`worker.ts`, 57 KB). The title song is there in about six seconds on this machine, which is a slow one.

## How it behaves

- A song keeps its place when you leave a room, and doesn't change if you only put your head round the door.
- The cafe, the halls, the lot and Night Watch play a song twice, then leave you with the building for a while.
- Horde has one song in two takes, calm and not. It leans on the loud one by how many are near you.
- Zombies and dogs are heard from where they are.
- Music steps back for a talk, and stops for the Music app. It pauses when the tab is hidden.
- Mute and the four sliders work as they did.

## Checked

- `scripts/sound.test.mjs`: every sound the game asks for exists, is as loud as it says, and doesn't clip; every song goes round without a click and has no hole in it; the rooms and modes all have music; no audio file ships.
- Tuning of every instrument, within 4 cents. No note in a tune is a half step above a held chord note, except two in Horde, which are meant.
- The built game, wide and phone sized, with a browser that won't start sound until it's touched. A phone can refuse the first touch, so now every touch asks again.
- `places.mjs` and `guns.mjs` need the dev server on port 8080.

## Not checked

**Nobody has listened to it.** Claude can measure a sound and look at a picture of it (`music.jpg`, `effects.jpg`), and can't hear one. Whether it's good is for the owner's ears. It hasn't been on a real phone either.

`zombies-with-sound.mp4` was filmed frame by frame with a scripted player. Its sound was laid in afterwards from the game's own cues, by the same rules as `audio.ts`.
