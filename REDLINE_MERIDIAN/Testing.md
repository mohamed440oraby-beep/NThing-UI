# Test report — REDLINE: MERIDIAN

Environment: Linux, Node 22, headless Chromium, WebGL 2 software rendering, two CPU cores, approximately 1.9 GiB memory. The offline HTML was driven with keyboard input and browser automation using disposable browser profiles. These checks are not equivalent to human playtesting or Windows certification.

## Handling update

- `npm test` passed 15/15, including all six original tests. The new tests cover straight acceleration, low-speed turns and release, rapid reversal, medium/high-speed steering, braking and accelerating in a turn, drift and grip recovery, edge contact, presets and complete laps.
- On a straight at 22 m/s, 300 ms of steering moved the car 0.498 m laterally vs 0.228 m previously. Reversing keys crossed neutral within 25 ms vs about 100 ms before. These measure the simulation, not physical keyboard-to-display delay.
- The Sport test driver made digital decisions every 150 ms and completed all seven circuits without contact, braking for tight corners. Holding 108 km/h instead caused contacts on three routes. The test driver exists only in tests.
- Built offline game in Chromium: Sport selected by default; Simulation persisted after reload. Keyboard events driven from replay feedback completed a Pacific Crest time trial in 39.85 simulated seconds, with a sampled peak of 125 km/h and a maximum sampled lateral offset of 1.03 m.
- Free Drive: checked W+A and simultaneous Left Arrow, releasing A while retaining Left, paused preset/assist changes, arrow acceleration, right + handbrake, braking and recovery, C and Escape. With assists disabled the aggressive maneuver registered 6.91% damage; slip returned from 1 to below 0.001 without further damage.
- Formatting and lint passed with existing style warnings. No human feel assessment, Windows test or physical GPU benchmark. The following earlier results are historical, not new measurements.

## Original release

| Check | Observed |
| --- | --- |
| Installation and build | npm ci and npm run build succeeded. npm audit reported no known vulnerabilities. npm run check exited successfully with style warnings. Plain JavaScript; no separate type checker. |
| Unit and simulation tests | npm test: 6/6 passed. Includes grid avoidance regression, throttle, gears, braking, reverse, rain, drift scoring, damage, route closure, lap completion, rewards, save restoration, ghost samples and vehicle animation calls. |
| Startup and interface | Local Play.html loaded. Opened Continue, Career, Quick Race, Free Drive, Garage, Settings, Exit Game and return. An initial 8-second click timeout under software rendering led to reduced idle rendering. The later 1280×720 interaction succeeded. |
| Career | Enter started the first event. Tested pause, settings, restart, automatic shifts and HUD progression. Finished Pacific Crest in 34.81 simulated seconds, position 1/4, +6,500 CR. Opened cinematic replay and returned. This race preceded a change to include opponent positions in replay samples. |
| Save and customization | Unlocked Kaito RS, changed vehicle, paint, rims and finish, rotated the view and bought one upgrade of each kind. Reload displayed Kaito RS, level 2, 12,500 CR. |
| Driving | Tested W, D, S, R, E in manual, C through all six views, Escape, pause/resume and save to menu. Loaded Midnight Mile at night with heavy rain. After reload Continue restored Midnight Mile. |
| Other modes | Started Quick Race with six Pro opponents, Time Trial and Drift in Chromium. Simulated complete laps and local record handling in Node; not all combinations played to completion in Chromium. |
| Audio | Chromium AudioContext running; analyser peak about 0.296 during gameplay. No subjective listening test or separate verification of every channel. |
| Performance | 20 frame intervals sampled in a 720×405 Chromium window on Very Low, approximately 10 FPS. This is below the 30 FPS goal. No physical GPU benchmark. |

Not verified: Windows CMD launch, Intel HD Graphics 4600, other browsers, the live Preview tab, all preset/weather/vehicle permutations, an entire career, ghost playback against an existing lap, visual accuracy of every effect, every secondary control or long-session stability. The engine uses a simplified model and Club assist can win the opening event at full throttle without steering. See Limitations.md.
