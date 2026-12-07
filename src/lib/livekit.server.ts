import { AccessToken } from "livekit-server-sdk";
import { ROOM_NAME } from "./accounts";

export async function createLivekitToken(userId: string, displayName: string) {
  const url = process.env["LIVEKIT_URL"];
  const key = process.env["LIVEKIT_API_KEY"];
  const secret = process.env["LIVEKIT_API_SECRET"];
  if (!url || !key || !secret) return { error: "Calling is not set up yet" as const };
  const at = new AccessToken(key, secret, { identity: userId, name: displayName, ttl: "2h" });
  at.addGrant({ room: ROOM_NAME, roomJoin: true, canPublish: true, canSubscribe: true });
  return { token: await at.toJwt(), url, room: ROOM_NAME };
}
