import config from "../../previews.config.json";

/**
 * Size of the block screenshots taken by `pnpm previews`, in CSS pixels, and
 * the device scale they're saved at. The script reads the same file, so the
 * cards' aspect ratio always matches the images.
 */
export const PREVIEW_SIZE: { width: number; height: number; scale: number } = config;

/** For `style={{ aspectRatio }}` on screenshot cards. */
export const PREVIEW_ASPECT_RATIO = `${config.width} / ${config.height}`;
