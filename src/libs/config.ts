import { CookieOptions } from "express";

export const AUTH_TIMER = 24;
export const MEMBER_COOKIE = "accessToken";
export const DELIVERY = { freeFromCents: 10000, feeCents: 500 };
export const ADMIN_COOKIE = "connect.sid";
export const MORGAN_FORMAT = ":method :url :response-time [:status]";

export function authCookie(): CookieOptions {
    return {
        path: "/",
        httpOnly: true,
        secure: process.env.COOKIE_SECURE === "true" ||
            (process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false"),
        sameSite: process.env.COOKIE_SAME_SITE === "none" ? "none" : "lax",
    };
}
