import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { branchIdFor } from '../config/branch.js';

export async function authenticate(req, res, next) {
  const token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : null;
  if (!token) return res.status(401).json({ message: 'Sign in to continue.' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select('_id name email role branchId isDemo isActive');
    if (!user?.isActive) return res.status(401).json({ message: 'This account is unavailable.' });
    if (!user.branchId) user.branchId = branchIdFor(user);
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Your session is invalid or has expired.' });
  }
}

export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ message: 'You do not have access to this action.' });
    }
    next();
  };
}
