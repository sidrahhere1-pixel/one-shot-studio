// The app has exactly two fixed accounts. Each name maps to a private sign-in address.
export const ACCOUNTS = [
  { name: "Priyanshu", email: "priyanshu@justus.app" },
  { name: "Sidrah", email: "sidrah@justus.app" },
] as const;
export type AccountName = (typeof ACCOUNTS)[number]["name"];
export const ROOM_NAME = "just-us";
