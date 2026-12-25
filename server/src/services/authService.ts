import bcrypt from 'bcrypt';
import { getEnv } from '../config/env.js';
import {
  createUser,
  findUserByEmail,
  findUserById,
  toPublicUser,
  updateUserPassword,
  type PublicUser,
} from '../repositories/userRepository.js';
import { AppError, isPgError } from '../utils/errors.js';
import { signAuthToken } from '../utils/jwt.js';
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
} from '../validation/auth.js';

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    throw new AppError(
      409,
      'An account with this email already exists.',
      'EMAIL_TAKEN',
      { email: 'An account with this email already exists.' }
    );
  }

  const env = getEnv();
  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);

  try {
    const user = await createUser({
      name: input.name,
      email: input.email,
      passwordHash,
    });
    const token = signAuthToken(user.id, user.email);
    return {
      user: toPublicUser(user),
      token,
    };
  } catch (err) {
    if (isPgError(err) && err.code === '23505') {
      throw new AppError(
        409,
        'An account with this email already exists.',
        'EMAIL_TAKEN',
        { email: 'An account with this email already exists.' }
      );
    }
    throw err;
  }
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const user = await findUserByEmail(input.email);
  if (!user) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const passwordMatches = await bcrypt.compare(input.password, user.password_hash);
  if (!passwordMatches) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const token = signAuthToken(user.id, user.email);
  return {
    user: toPublicUser(user),
    token,
  };
}

export async function getCurrentUser(userId: number): Promise<PublicUser> {
  const user = await findUserById(userId);
  if (!user) {
    throw new AppError(401, 'Account not found. Please log in again.', 'USER_NOT_FOUND');
  }
  return toPublicUser(user);
}

export async function changePassword(
  userId: number,
  input: ChangePasswordInput
): Promise<void> {
  const user = await findUserById(userId);
  if (!user) {
    throw new AppError(401, 'Account not found. Please log in again.', 'USER_NOT_FOUND');
  }

  const currentMatches = await bcrypt.compare(
    input.currentPassword,
    user.password_hash
  );
  if (!currentMatches) {
    throw new AppError(
      400,
      'Current password is incorrect.',
      'INVALID_CURRENT_PASSWORD',
      { currentPassword: 'Current password is incorrect.' }
    );
  }

  const env = getEnv();
  const nextHash = await bcrypt.hash(input.newPassword, env.BCRYPT_ROUNDS);
  await updateUserPassword(userId, nextHash);
}
