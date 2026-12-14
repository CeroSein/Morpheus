// Local edition: model-driven effects in imported projects are skipped.
export const SEG_SIZE = 256;
export const onSegmenterChange = () => () => {};
export const segmenterState = () => 'unavailable';
export const segmenterError = () => null;
export const ready = () => Promise.resolve(null);
export const segment = () => null;
