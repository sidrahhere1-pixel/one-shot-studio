// Client-safe pieces of the in-chat helper ("Cupid").
export const HELPER_NAME = "Cupid";

export const COMPANION_MODES = ["truth", "dare", "date", "toss", "ask"] as const;
export type CompanionMode = (typeof COMPANION_MODES)[number];

/** A fair coin: even numbers are Heads, odd numbers are Tails. */
export function coinSide(n: number): "Heads" | "Tails" {
  return n % 2 === 0 ? "Heads" : "Tails";
}
