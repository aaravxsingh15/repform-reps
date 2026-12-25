import type { PoseLandmarker } from '@mediapipe/tasks-vision';

/** Model and Wasm runtime are served from this app (no CDN), so it works offline and nothing leaves the device. */
export const MEDIAPIPE_BASE = new URL('/mediapipe', typeof location !== 'undefined' ? location.origin : 'http://localhost').href;
export const MODEL_URL = `${MEDIAPIPE_BASE}/pose_landmarker_lite.task`;

let loading: Promise<{ landmarker: PoseLandmarker; delegate: 'GPU' | 'CPU' }> | null = null;

/** Loads once per session. Tries the GPU first and falls back to the CPU (e.g. headless or old phones). */
export function loadPose() {
  loading ??= (async () => {
    const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
    const fileset = await FilesetResolver.forVisionTasks(MEDIAPIPE_BASE);
    const make = (delegate: 'GPU' | 'CPU') => PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: 'VIDEO', numPoses: 1,
      minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
    });
    try { return { landmarker: await make('GPU'), delegate: 'GPU' as const }; }
    catch { return { landmarker: await make('CPU'), delegate: 'CPU' as const }; }
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

/** Skeleton lines drawn over the camera (BlazePose indices). */
export const BONES: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32],
];
