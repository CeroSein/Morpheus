// Local edition: model-driven effects in imported projects are skipped.
export const MAX_POSES = 3;
export const POSE_POINTS = 33;
export const poseModelReady = () => Promise.resolve(null);
export const poseModelState = () => 'unavailable';
export const poseModelError = () => null;
export const onPoseModelChange = () => () => {};
export const detectPoses = () => null;
