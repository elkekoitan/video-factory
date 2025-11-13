import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import db from '../database/db';
import { hashPassword, comparePassword, generateToken, formatUser } from '../utils/helpers';

const router = Router();

// Register
router.post('/register',
  body('username').trim().isLength({ min: 3, max: 30 }).matches(/^[a-zA-Z0-9_]+$/),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('displayName').trim().isLength({ min: 1, max: 50 }),
  body('isCreator').optional().isBoolean(),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { username, email, password, displayName, isCreator } = req.body;

      // Check if user exists
      const existingUser = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
      if (existingUser) {
        return res.status(400).json({ error: 'Username or email already exists' });
      }

      // Hash password
      const hashedPassword = await hashPassword(password);

      // Create user
      const result = db.prepare(`
        INSERT INTO users (username, email, password, displayName, isCreator)
        VALUES (?, ?, ?, ?, ?)
      `).run(username, email, hashedPassword, displayName, isCreator ? 1 : 0);

      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid) as any;
      const token = generateToken(user.id);

      res.status(201).json({
        user: formatUser(user),
        token
      });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Login
router.post('/login',
  body('emailOrUsername').trim().notEmpty(),
  body('password').notEmpty(),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { emailOrUsername, password } = req.body;

      // Find user
      const user = db.prepare(`
        SELECT * FROM users WHERE username = ? OR email = ?
      `).get(emailOrUsername, emailOrUsername) as any;

      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Check password
      const isValidPassword = await comparePassword(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = generateToken(user.id);

      res.json({
        user: formatUser(user),
        token
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Get current user
router.get('/me', async (req: Request, res: Response) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = require('jsonwebtoken').verify(token, process.env.JWT_SECRET || 'fallback-secret') as { userId: number };
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.userId) as any;

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(formatUser(user));
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

export default router;
