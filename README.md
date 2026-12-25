# REPFORM Reps

AI rep counter. Prop up your phone, pick an exercise, and the camera counts every rep and checks your form. The pose model runs entirely on the device: video is never recorded or uploaded, there's no account, and it works offline.

Part of the REPFORM family: [REPFORM](https://repform-three.vercel.app) (workout log) · [REPFORM Desk](https://repform-desk.vercel.app) (gym management).

**Live:** https://repform-reps.vercel.app · **Download:** https://repform-reps.vercel.app/download

## Exercises and form checks

| Exercise | Counted joint | Full rep | Form cues |
|---|---|---|---|
| Squat | knee (hip–knee–ankle) | 165° → ≤100° → back | Go deeper (partial), keep your chest up (torso > 55° from vertical at the bottom) |
| Push-up | elbow | 160° → ≤95° → back | Go lower (partial), keep your hips in line (shoulder–hip–ankle < 150°) |
| Bicep curl | elbow | 150° → ≤60° → back | Curl all the way up (partial), keep your elbow pinned (upper arm > 35° from torso) |
| Overhead press | elbow | 85° → ≥155° → back | Lock out (partial), don't lean back (torso > 20° from vertical) |

## How counting works

- [MediaPipe Pose Landmarker (lite)](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) gives 33 body landmarks per frame. The model and Wasm runtime are self-hosted in `public/mediapipe/` (Apache 2.0), cached on first use, and bundled in the Android app.
- `src/lib/counter.ts`: the primary joint angle is measured in real proportions (x scaled by the frame's aspect ratio), smoothed, and run through a two-state machine with hysteresis. A rep starts after 30% of the range, counts only if it reaches 100%, and finishes back under 15%. Reps faster than 350 ms are ignored as jitter.
- The side facing the camera is picked by landmark visibility, and it's sticky. When the needed joints aren't visible, counting pauses and the user is asked to step back.
- A form fault must appear on 3+ frames of a rep to be flagged. Partial reps are not counted and are reported with a cue.
- Open a set with `?debug=1` (e.g. `/go/squat?debug=1`) to see live joint angles when tuning on a real device.

## Verified

- Unit tests drive the counter with simulated poses: full reps, half reps, poor form, jitter, hovering at the bottom, and leaving the frame.
- In a real browser with a fake camera, the model loads from this site only (no outside requests) and runs on live frames.
- With a real photo of a person fed as the camera, the skeleton fits and the angles match the pose (bent knee 101°, straight knee 176°, straight arms 172–177°).
- **Not yet verified:** counting real reps on a live phone. Try `?debug=1` on a device and adjust thresholds in `src/lib/exercises.ts` if needed.

## Develop

```bash
npm install
npm run dev
npm test                         # unit tests
npm run build && npm run e2e     # end-to-end (fake camera)
```

## Android

Capacitor 9, app ID `com.repform.reps`, camera permission. Signing reads `android/keystore.properties` or `REPFORM_KEYSTORE_*` env vars (never committed).

```bash
npm run cap:sync
cd android && ./gradlew assembleRelease bundleRelease
```
