import jwt from 'jsonwebtoken';

export const requireAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        message: 'Authentication required!',
      });
    }
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT Secret is missing!');
    }
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const userId = payload.userId;
    if (!userId) {
      return res.status(401).json({
        message: 'Invalid token payload',
      });
    }
    req.userId = userId;
    req.user = { id: userId, _id: userId };
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};
