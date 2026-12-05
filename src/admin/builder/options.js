import { FONT_NAMES, toFullFontFamily, toBareFontFamily } from "../../lib/typography.js";

const FONT_OPTIONS = ["", ...FONT_NAMES];

const WEIGHT_OPTIONS = [
  300,
  400,
  500,
  600,
  700,
  800,
];

const SPACE_OPTIONS = [
  0,
  4,
  8,
  12,
  16,
  20,
  24,
  32,
  40,
  48,
  60,
  80,
  100,
  120,
  140,
];


const IMAGE_ASPECT_OPTIONS = ["1 / 1", "3 / 4", "4 / 5", "2 / 3", "3 / 5", "16 / 9"];
const IMAGE_FIT_OPTIONS = ["cover", "contain", "fill"];

export {
  FONT_OPTIONS,
  WEIGHT_OPTIONS,
  SPACE_OPTIONS,
  IMAGE_ASPECT_OPTIONS,
  IMAGE_FIT_OPTIONS,
  toFullFontFamily,
  toBareFontFamily,
};
