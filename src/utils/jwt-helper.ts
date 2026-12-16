import { encode, decode } from "next-auth/jwt";
import { env } from "@/env";
import { type User } from "@/server/db/schema";

export interface AuthUser extends Record<string, unknown> {
  user: User;
}

export const tokenOneDay = 24 * 60 * 60;
export const tokenOnWeek = tokenOneDay * 7;

const craeteJWT = (token: any, duration: number) =>
  encode({ token, secret: env.JWT_SECRET, maxAge: duration });

export const jwtHelper = {
  createAcessToken: (token: any) => craeteJWT(token, tokenOneDay),
  createRefreshToken: (token: any) => craeteJWT(token, tokenOnWeek),
  verifyToken: (token: string) => decode({ token, secret: env.JWT_SECRET }),
};