# Away Message: Prologue — Adaptive OST Manifest

Drop the 10 normalized MP3 tracks from `away-message-audio-pack.zip` (or the shared Google Drive folder **Away Message OST (MP3)**) directly into this directory (`public/audio/music/`):

| File | Track | Reactive Trigger / Usage |
| --- | --- | --- |
| `bgm_room206.mp3` | October Motel | Title Screen, Room 206, RetroAmp (*Alderbrook Rain*) |
| `bgm_romance.mp3` | The Desk by the Window | High-affinity / romantic NPC dialogues & storylets |
| `bgm_payday.mp3` | Monday Morning Jackpot | Notable cash windfall (`>= $25.00` shift, gig, or GoldNet gain) |
| `bgm_heavy_rain.mp3` | October's Gray Window | Heavy rain weather blocks (`precipitationIntensity >= 0.6`) |
| `bgm_late_night.mp3` | 2 AM Window | Late night hours (`22:00–04:59`) |
| `bgm_solitude.mp3` | Late October Light | Window gaze contemplation & quiet solo overlooks |
| `bgm_cafe.mp3` | Amber Light at the Steam | Lantern & Steam Café |
| `bgm_midnight_56k.mp3` | Midnight 56k Synth | RetroAmp + Byte & Circuit PC Shop / late-night Orion OS |
| `bgm_cedarway_neon.mp3` | Cedarway Neon Echo | RetroAmp + Alder Ave., Bus Stop & Corner Mart |
| `bgm_ridge_dusk.mp3` | Ridge Track at Dusk (Luca Demo) | RetroAmp + Alderbrook High & after-school sunset |

If any MP3 file is absent locally, `WebAudioSpatialBackend` fails gracefully without breaking gameplay, while procedural SFX and spatial ambience remain active.
