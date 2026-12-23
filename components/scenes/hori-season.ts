/*
 * The season, one picture a week (see hori.tsx, The card): the app's render at 1200 x 968, and the
 * same picture at 480, 720 and 960 wide (webp, quality 82), so a browser takes the one that fits
 * the card on its screen: 480 covers a 1x desktop, 960 a 2x one, and a 3x phone still gets the
 * original. Imported, so each file's address carries its own hash and can be kept for good.
 */
import w00_480 from "@/public/images/hori/season-00-480.webp";
import w00_720 from "@/public/images/hori/season-00-720.webp";
import w00_960 from "@/public/images/hori/season-00-960.webp";
import w00 from "@/public/images/hori/season-00.webp";
import w06_480 from "@/public/images/hori/season-06-480.webp";
import w06_720 from "@/public/images/hori/season-06-720.webp";
import w06_960 from "@/public/images/hori/season-06-960.webp";
import w06 from "@/public/images/hori/season-06.webp";
import w10_480 from "@/public/images/hori/season-10-480.webp";
import w10_720 from "@/public/images/hori/season-10-720.webp";
import w10_960 from "@/public/images/hori/season-10-960.webp";
import w10 from "@/public/images/hori/season-10.webp";
import w13_480 from "@/public/images/hori/season-13-480.webp";
import w13_720 from "@/public/images/hori/season-13-720.webp";
import w13_960 from "@/public/images/hori/season-13-960.webp";
import w13 from "@/public/images/hori/season-13.webp";
import w16_480 from "@/public/images/hori/season-16-480.webp";
import w16_720 from "@/public/images/hori/season-16-720.webp";
import w16_960 from "@/public/images/hori/season-16-960.webp";
import w16 from "@/public/images/hori/season-16.webp";
import w19_480 from "@/public/images/hori/season-19-480.webp";
import w19_720 from "@/public/images/hori/season-19-720.webp";
import w19_960 from "@/public/images/hori/season-19-960.webp";
import w19 from "@/public/images/hori/season-19.webp";
import w22_480 from "@/public/images/hori/season-22-480.webp";
import w22_720 from "@/public/images/hori/season-22-720.webp";
import w22_960 from "@/public/images/hori/season-22-960.webp";
import w22 from "@/public/images/hori/season-22.webp";
import w25_480 from "@/public/images/hori/season-25-480.webp";
import w25_720 from "@/public/images/hori/season-25-720.webp";
import w25_960 from "@/public/images/hori/season-25-960.webp";
import w25 from "@/public/images/hori/season-25.webp";
import w28_480 from "@/public/images/hori/season-28-480.webp";
import w28_720 from "@/public/images/hori/season-28-720.webp";
import w28_960 from "@/public/images/hori/season-28-960.webp";
import w28 from "@/public/images/hori/season-28.webp";

const sizes = (...files: { src: string; width: number }[]) => files.map((file) => `${file.src} ${file.width}w`).join(", ");

/** By week of the season: the full picture, and every size of it as a srcset. */
export const seasonFrames: Record<number, { src: string; srcSet: string }> = {
  0: { src: w00.src, srcSet: sizes(w00_480, w00_720, w00_960, w00) },
  6: { src: w06.src, srcSet: sizes(w06_480, w06_720, w06_960, w06) },
  10: { src: w10.src, srcSet: sizes(w10_480, w10_720, w10_960, w10) },
  13: { src: w13.src, srcSet: sizes(w13_480, w13_720, w13_960, w13) },
  16: { src: w16.src, srcSet: sizes(w16_480, w16_720, w16_960, w16) },
  19: { src: w19.src, srcSet: sizes(w19_480, w19_720, w19_960, w19) },
  22: { src: w22.src, srcSet: sizes(w22_480, w22_720, w22_960, w22) },
  25: { src: w25.src, srcSet: sizes(w25_480, w25_720, w25_960, w25) },
  28: { src: w28.src, srcSet: sizes(w28_480, w28_720, w28_960, w28) },
};
