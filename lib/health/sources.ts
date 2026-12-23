/*
 * Which device counts when two of them recorded the same thing, as Bevel does it: an order for
 * workouts and one for everything else, best first. To prefer another device, swap the names here;
 * for workouts that also changes days already saved.
 *
 * Apple Watch leads for workouts: it is put on for them, next to the Fitbit that is always worn.
 * That one leads for sleep and resting heart rate. A source not listed comes last.
 */

type Device = "Apple Watch" | "Fitbit";

const order: Record<"workouts" | "days", Device[]> = {
  workouts: ["Apple Watch", "Fitbit"],
  days: ["Fitbit", "Apple Watch"],
};

/** How each device signs its readings in Apple Health. The Fitbit's come in through Google Health. */
const signatures: [Device, RegExp][] = [
  ["Fitbit", /fitbit|google/i],
  ["Apple Watch", /watch|work-?out|com\.apple\.health/i],
];

/** The device behind a source's name, the name itself for one that isn't known, or undefined. */
export const deviceOf = (source: string | undefined) => (source ? (signatures.find(([, signature]) => signature.test(source))?.[0] ?? source) : undefined);

/** A source's place in the order: 0 is best. */
export function rank(source: string | undefined, kind: keyof typeof order) {
  const place = order[kind].indexOf(deviceOf(source) as Device);
  return place < 0 ? order[kind].length : place;
}
