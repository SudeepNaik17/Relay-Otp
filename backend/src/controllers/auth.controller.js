import jwt from 'jsonwebtoken';
import User from '../models/User.model.js';
import { getGoogleClient } from '../config/google.config.js';

const setAuthCookie = (res, userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing');
  }

  const token = jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });

  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return token;
};

export async function googleAuth(req, res) {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      return res.status(400).json({ message: 'ID token is required' });
    }

    const ticket = await getGoogleClient().verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.sub || !payload.email || !payload.email_verified) {
      return res.status(401).json({ message: 'Google account email not verified' });
    }

    const email = payload.email.toLowerCase().trim();
    const googleId = payload.sub;

    let user = await User.findOne({ $or: [{ googleId }, { email }] });

    if (user) {
      user.googleId = googleId;
      user.name = payload.name || user.name;
      user.avatar = payload.picture || user.avatar;
      user.isVerified = true;
      await user.save();
    } else {
      user = await User.create({
        name: payload.name || email.split('@')[0],
        email,
        googleId,
        avatar: payload.picture || null,
        isVerified: true,
      });
    }

    setAuthCookie(res, user._id);

    return res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        isVerified: user.isVerified,
      },
    });
  } catch (err) {
    console.error('GOOGLE_AUTH_ERROR:', err);
    return res.status(401).json({ message: 'Invalid Google token' });
  }
}

export async function getCurrentUser(req, res) {
  try {
    const user = await User.findById(req.userId).select('name email avatar isVerified');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.status(200).json({ user });
  } catch (err) {
    console.error('GET_ME_ERROR:', err);
    return res.status(500).json({ message: 'Failed to load user' });
  }
}

export async function logout(req, res) {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });

  return res.status(200).json({ message: 'Logged out' });
}