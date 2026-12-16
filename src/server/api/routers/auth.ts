import { z } from "zod";

import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "@/server/api/trpc";
import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { users } from "@/server/db/schema";
export const authRouter = createTRPCRouter({
  resetPassword: publicProcedure
    .input(
      z.object({
        password: z.string({ required_error: "Password required" }).min(8),
        email: z.string(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const [user] = await ctx.db
          .select({ id: users.id, email: users.email })
          .from(users)
          .where(eq(users.email, input.email))
          .limit(1);

        if (!user) {
          throw new Error("User not exist");
        }

        const password = await bcrypt.hash(input.password, 10);

        await ctx.db
          .update(users)
          .set({ password })
          .where(eq(users.email, input.email));

        return user;
      } catch (e) {
        throw e;
      }
    }),
});
