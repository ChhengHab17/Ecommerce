import { Response } from 'express';

const cookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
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