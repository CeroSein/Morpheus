// Local edition: model-driven effects in imported projects are skipped.
export const HAIR_SIZE = 512;
export const hairModelReady = () => Promise.resolve(null);
export const hairModelState = () => 'unavailable';
export const hairModelError = () => null;
export const onHairModelChange = () => () => {};
export const segmentHair = () => null;
