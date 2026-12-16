/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unnecessary-type-assertion */
import { eq } from "drizzle-orm";
import {
  getServerSession,
  type DefaultSession,
  type NextAuthOptions,
} from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import * as bcrypt from "bcrypt";
import { env } from "@/env";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";
import { LoginSchema } from "@/lib/schema/auth";
import {
  type AuthUser,
  jwtHelper,
  tokenOneDay,
  tokenOnWeek,
} from "@/utils/jwt-helper";
/**
 * Module augmentation for `next-auth` types. Allows us to add custom properties to the `session`
 * object and keep type safety.
 *
 * @see https://next-auth.js.org/getting-started/typescript#module-augmentation
 */
declare module "next-auth" {
  interface Session extends DefaultSession {
    user: {
      id: string;
      // ...other properties
      // role: UserRole;
    } & DefaultSession["user"];
  }

  // interface User {
  //   // ...other properties
  //   // role: UserRole;
  // }
}

/**
 * Options for NextAuth.js used to configure adapters, providers, callbacks, etc.
 *
 * @see https://next-auth.js.org/configuration/options
 */
export const authOptions: NextAuthOptions = {
  secret: env.NEXTAUTH_SECRET,
  callbacks: {
    async session({ session, token,user } : any ) {
      if (token) {
        session.user = {
          name: token.name,
          id: token.user.id,
          plantCode  : token.user.plantCode
        };
      }
      session.error = token.error;
      return session;
    
    },
  
    jwt: async ({ token, user } : any) => {
      if (user) {
        const authUser = { ...user } as any;

        const accessToken = await jwtHelper.createAcessToken(authUser);
        const refreshToken = await jwtHelper.createRefreshToken(authUser);
        const accessTokenExpired = Date.now() / 1000 + tokenOneDay;
        const refreshTokenExpired = Date.now() / 1000 + tokenOnWeek;

        return {
          ...token,
          accessToken,
          refreshToken,
          accessTokenExpired,
          refreshTokenExpired,
          user: authUser,
        };
      } else {
        if (token) {
          // In subsequent requests, check access token has expired, try to refresh it
          if (Date.now() / 1000 > token.accessTokenExpired!) {
            const verifyToken = await jwtHelper.verifyToken(
              token.refreshToken!,
            );

            if (verifyToken) {
              const [user] = await db
                .select({ id: users.id })
                .from(users)
                // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
                .where(eq(users.email, token.user.email))
                .limit(1);

              if (user) {
                const accessToken = await jwtHelper.createAcessToken({
                  user: {...token.user},
                });
                const accessTokenExpired = Date.now() / 1000 + tokenOneDay;

                return { ...token, accessToken, accessTokenExpired };
              }
            }

            return { ...token, error: "RefreshAccessTokenError" };
          }
        }
      }

      return token;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, //30 Days
  },
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "credentials",
      type: "credentials",
      async authorize(credentials, req): Promise<any> {
        try {
          const validInput = await LoginSchema.parseAsync(credentials);

          const [user] = await db
            .select()
            .from(users)
            .where(eq(users.email, validInput?.email))
            .limit(1);
          if (user && credentials) {
            const validPassword: any = await bcrypt.compare(
              validInput?.password,
              user.password,
            );

            if (validPassword) {
              return {
                id: Number(BigInt(user.id)),
                email: user.email,
                name: user.name,
                plantCode: user.plant_code,
                productCode: user.product_code,
              };
            }

            return null;
          }
        } catch (err) {
          const message = String(
            !!err
              ? typeof err === "object" && "message" in err
                ? err.message
                : err
              : "Unknown error",
          );
          throw new Error(message);
        }
        return null;
      },
      credentials: {
        email: {
          label: "E-mail",
          type: "text",
        },
        password: {
          label: "Password",
          type: "password",
        },
      },
    }),

    /**
     * ...add more providers here.
     *
     * Most other providers require a bit more work than the Discord provider. For example, the
     * GitHub provider requires you to add the `refresh_token_expires_in` field to the Account
     * model. Refer to the NextAuth.js docs for the provider you want to use. Example:
     *
     * @see https://next-auth.js.org/providers/github
     */
  ],
 
};

/**
 * Wrapper for `getServerSession` so that you don't need to import the `authOptions` in every file.
 *
 * @see https://next-auth.js.org/configuration/nextjs
 */
export const getServerAuthSession = () => getServerSession(authOptions);
