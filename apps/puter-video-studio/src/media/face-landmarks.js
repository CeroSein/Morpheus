// Local edition: model-driven effects in imported projects are skipped.
export const MAX_FACES = 3;
export const FACE_POINTS = 478;
export const faceModelReady = () => Promise.resolve(null);
export const faceModelState = () => 'unavailable';
export const faceModelError = () => null;
export const onFaceModelChange = () => () => {};
export const detectFaces = () => null;
