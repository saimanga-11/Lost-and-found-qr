import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signToken } from '../utils/tokens.js';

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export async function register(request, response) {
  const { name, email, password } = request.body;
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const user = await User.create({ name, email, passwordHash });
    return response.status(201).json({
      user: publicUser(user),
      token: signToken(user._id),
    });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ message: 'An account with this email already exists' });
    }
    throw error;
  }
}

export async function login(request, response) {
  const { email, password } = request.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return response.status(401).json({ message: 'Invalid email or password' });
  }

  return response.json({
    user: publicUser(user),
    token: signToken(user._id),
  });
}

export function getCurrentUser(request, response) {
  return response.json({ user: publicUser(request.user) });
}