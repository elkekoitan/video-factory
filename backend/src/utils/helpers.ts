import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, 10);
};

export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

export const generateToken = (userId: number): string => {
  return jwt.sign({ userId }, process.env.JWT_SECRET || 'fallback-secret', {
    expiresIn: '30d'
  });
};

export const formatUser = (user: any) => {
  const { password, ...userWithoutPassword } = user;
  return userWithoutPassword;
};

export const calculateSubscriptionEndDate = (months: number = 1): string => {
  const endDate = new Date();
  endDate.setMonth(endDate.getMonth() + months);
  return endDate.toISOString();
};

export const isSubscriptionActive = (endDate: string): boolean => {
  return new Date(endDate) > new Date();
};
