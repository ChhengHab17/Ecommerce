import { Response } from 'express';

// COOKIE_SECURE=false lets login work over plain HTTP (the VM has no HTTPS).
// 'lax' still works there because <ip>:3000 and <ip>:8080 count as the same site; 'none' requires secure.
const secure = process.env.COOKIE_SECURE !== 'false';
const cookieOptions = {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
} as const;

export const setCookie = (res: Response, name: string, value: string) => {
    res.cookie(name, value, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    })
}

// Must use the same options as setCookie, or the browser keeps the cookie.
export const clearCookie = (res: Response, name: string) => {
    res.clearCookie(name, cookieOptions);
}