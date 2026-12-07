import { Request, Response, NextFunction } from 'express';
import {
  checkOtpRestritions,
  handleForgotPassword,
  handleVerifyForgotPasswordOtp,
  sendOtp,
  trackOtpRequest,
  validateResgistrationData,
  verifyOtp,
} from '../utils/auth.helper';
import bcrypt from 'bcryptjs';
import jwt, { JsonWebTokenError } from 'jsonwebtoken';
import prisma from '@packages/lib/prisma';
import { AuthenticationError, ValidationError } from '@packages/error-handler';
import { clearCookie, setCookie } from '../utils/cookies/setCookie';

export const userRegister = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    validateResgistrationData(req.body, 'user');
    const { email, name } = req.body;

    const existingUser = await prisma.users.findUnique({
      where: { email },
    });
    if (existingUser) {
      return next(new ValidationError('Email already exists'));
    }

    await checkOtpRestritions(email, next);
    await trackOtpRequest(email, next);
    await sendOtp(name, email, 'user-activation-email');

    res.status(200).json({
      message: 'OTP sent to your email. Please check your inbox.',
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, otp, password, name } = req.body;

    if (!email || !otp || !password || !name) {
      return next(new ValidationError('Missing required fields'));
    }

    const existingUser = await prisma.users.findUnique({
      where: { email },
    });
    if (existingUser) {
      return next(new ValidationError('Email already exists'));
    }
    await verifyOtp(email, otp, next);
    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.users.create({
      data: {
        email,
        password: hashedPassword,
        name,
      },
    });

    return res.status(201).json({
      message: 'User registered successfully',
      success: true,
    });
  } catch (error) {
    return next(error);
  }
};
export const loginUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return next(new ValidationError('Missing required fields'));
    }
    const user = await prisma.users.findUnique({
      where: { email },
    });
    if (!user) {
      return next(new ValidationError('Invalid email or password'));
    }
    const isPasswordValid = await bcrypt.compare(password, user.password!);
    if (!isPasswordValid) {
      return next(new ValidationError('Invalid email or password'));
    }
    res.clearCookie('seller_access_token');
    res.clearCookie('seller_refresh_token');

    const accessToken = jwt.sign(
      { id: user.id, role: user.role },
      process.env.ACCESS_TOKEN_SECRET!,
      {
        expiresIn: '15m',
      },
    );
    const refreshToken = jwt.sign(
      { id: user.id, role: user.role },
      process.env.REFRESH_TOKEN_SECRET!,
      {
        expiresIn: '7d',
      },
    );
    setCookie(res, 'access_token', accessToken);
    setCookie(res, 'refresh_token', refreshToken);

    return res.status(200).json({
      message: 'User logged in successfully',
      success: true,
      data: { user: { id: user.id, email: user.email, name: user.name, role: user.role } },
    });
  } catch (error) {
    return next(error);
  }
};
export const logoutUser = (_req: Request, res: Response) => {
  clearCookie(res, 'access_token');
  clearCookie(res, 'refresh_token');
  return res.status(200).json({ success: true, message: 'Logged out' });
};
export const getUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = req.user;
    if (!user) {
      return next(new AuthenticationError('User not authenticated'));
    }
    return res.status(200).json({
      message: 'User found',
      success: true,
      data: { user: { id: user.id, email: user.email, name: user.name, role: user.role } },
    });
  } catch (error) {
    return next(error);
  }
};
export const refreshToken = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const refreshToken =
      req.cookies['refresh_token'] ||
      req.cookies['seller_refresh_token'] ||
      req.headers.authorization?.split(' ')[1];

    if (!refreshToken) {
      throw new ValidationError('Refresh token not found');
    }
    const decoded = jwt.verify(
      refreshToken,
      process.env.REFRESH_TOKEN_SECRET! as string,
    ) as { id: string; role: string };

    if (!decoded?.id || !['user', 'seller', 'admin'].includes(decoded.role)) {
      throw new JsonWebTokenError('Invalid refresh token');
    }
    let account;
    if (decoded.role === 'user' || decoded.role === 'admin') {
      account = await prisma.users.findUnique({
        where: { id: decoded.id },
      });
    } else if (decoded.role === 'seller') {
      account = await prisma.sellers.findUnique({
        where: { id: decoded.id },
        include: { shop: true },
      });
    }
    if (!account) {
      throw new AuthenticationError('User not found');
    }

    const newAccessToken = jwt.sign(
      { id: decoded.id, role: decoded.role },
      process.env.ACCESS_TOKEN_SECRET!,
      {
        expiresIn: '15m',
      },
    );
    if (decoded.role === 'user' || decoded.role === 'admin') {
      setCookie(res, 'access_token', newAccessToken);
    } else if (decoded.role === 'seller') {
      setCookie(res, 'seller_access_token', newAccessToken);
    }
    return res.status(201).json({
      success: true,
    });
  } catch (error) {
    return next(error);
  }
};
export const forgotPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  await handleForgotPassword(req, res, next, 'user');
};

export const verifyForgotPasswordOtp = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  await handleVerifyForgotPasswordOtp(req, res, next);
};

export const resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, newPassword } = req.body;
    if (!email || !newPassword) {
      return next(new ValidationError('Missing required fields'));
    }
    const user = await prisma.users.findUnique({
      where: { email },
    });
    if (!user) {
      return next(new ValidationError('User not found'));
    }

    const isSamePassword = await bcrypt.compare(newPassword, user.password!);
    if (isSamePassword) {
      return next(
        new ValidationError(
          'New password cannot be the same as the old password',
        ),
      );
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.users.update({
      where: { email },
      data: { password: hashedPassword },
    });

    return res.status(200).json({
      message: 'Password reset successfully',
      success: true,
    });
  } catch (error) {
    return next(error);
  }
};

// register new seller
export const registerSeller = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    validateResgistrationData(req.body, 'seller');

    const { name, email } = req.body;
    const existingSeller = await prisma.sellers.findUnique({
      where: { email },
    });
    if (existingSeller) {
      throw new ValidationError('Seller already exists');
    }
    await checkOtpRestritions(email, next);
    await trackOtpRequest(email, next);
    await sendOtp(name, email, 'seller-activation');
    res.status(200).json({
      success: true,
      message: 'OTP sent to your email. Please check your inbox.',
    });
  } catch (error) {
    return next(error);
  }
};

// verify seller with otp

export const verifySeller = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, otp, password, name, phone_number } = req.body;
    if (!email || !otp || !password || !name) {
      return next(new ValidationError('Missing required fields'));
    }
    const existingSeller = await prisma.sellers.findUnique({
      where: { email },
    });
    if (existingSeller) {
      return next(new ValidationError('Seller already exists'));
    }

    await verifyOtp(email, otp, next);
    const hashedPassword = await bcrypt.hash(password, 10);
    const seller = await prisma.sellers.create({
      data: {
        email,
        password: hashedPassword,
        phone_number,
        name,
      },
    });
    res.status(201).json({
      success: true,
      seller,
      message: 'Seller registered successfully',
    });
  } catch (error) {
    return next(error);
  }
};

// create new shop

export const createShop = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      name,
      bio,
      category,
      address,
      opening_hours,
      social_links,
      sellerId,
      website,
    } = req.body;
    if (!name || !bio || !category || !address || !opening_hours || !sellerId) {
      return next(new ValidationError('Missing required fields'));
    }
    const shopData: any = {
      name,
      bio,
      category,
      address,
      opening_hours,
      social_links,
      sellerId,
    };

    if (website && website.trim() !== '') {
      shopData.website = website;
    }
    const shop = await prisma.shops.create({
      data: shopData,
    });
    res.status(201).json({
      success: true,
      shop,
      message: 'Shop created successfully',
    });
  } catch (error) {
    return next(error);
  }
};

export const loginSeller = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return next(new ValidationError('Missing required fields'));
    }
    const seller = await prisma.sellers.findUnique({
      where: { email },
    });
    if (!seller) {
      return next(new ValidationError('Invalid email or password'));
    }
    const isMatchingPassword = await bcrypt.compare(password, seller.password!);
    if (!isMatchingPassword) {
      return next(new ValidationError('Invalid email or password'));
    }
    res.clearCookie('access_token');
    res.clearCookie('refresh_token');

    const accessToken = jwt.sign(
      { id: seller.id, role: 'seller' },
      process.env.ACCESS_TOKEN_SECRET!,
      {
        expiresIn: '15m',
      },
    );
    const refreshToken = jwt.sign(
      { id: seller.id, role: 'seller' },
      process.env.REFRESH_TOKEN_SECRET!,
      {
        expiresIn: '7d',
      },
    );
    setCookie(res, 'seller_access_token', accessToken);
    setCookie(res, 'seller_refresh_token', refreshToken);

    return res.status(200).json({
      message: 'Seller logged in successfully',
      success: true,
      data: {
        seller: { id: seller.id, email: seller.email, name: seller.name },
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getSeller = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const seller = req.seller;
    res.status(201).json({
      message: 'Seller found',
      success: true,
      data: {
        seller: { id: seller?.id, email: seller?.email, name: seller?.name, shop: seller?.shop },
      },
    });
  } catch (error) {
    return next(error);
  }
};
