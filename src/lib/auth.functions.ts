import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ensureFixedAccount } from "./auth.server";

export const prepareSignIn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ name: z.string(), password: z.string() }).parse(d))
  .handler(async ({ data }) => ensureFixedAccount(data.name, data.password));
