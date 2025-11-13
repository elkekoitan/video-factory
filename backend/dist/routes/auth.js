"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const db_1 = __importDefault(require("../database/db"));
const helpers_1 = require("../utils/helpers");
const router = (0, express_1.Router)();
// Register
router.post('/register', (0, express_validator_1.body)('username').trim().isLength({ min: 3, max: 30 }).matches(/^[a-zA-Z0-9_]+$/), (0, express_validator_1.body)('email').isEmail().normalizeEmail(), (0, express_validator_1.body)('password').isLength({ min: 6 }), (0, express_validator_1.body)('displayName').trim().isLength({ min: 1, max: 50 }), (0, express_validator_1.body)('isCreator').optional().isBoolean(), async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { username, email, password, displayName, isCreator } = req.body;
        // Check if user exists
        const existingUser = db_1.default.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
        if (existingUser) {
            return res.status(400).json({ error: 'Username or email already exists' });
        }
        // Hash password
        const hashedPassword = await (0, helpers_1.hashPassword)(password);
        // Create user
        const result = db_1.default.prepare(`
        INSERT INTO users (username, email, password, displayName, isCreator)
        VALUES (?, ?, ?, ?, ?)
      `).run(username, email, hashedPassword, displayName, isCreator ? 1 : 0);
        const user = db_1.default.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
        const token = (0, helpers_1.generateToken)(user.id);
        res.status(201).json({
            user: (0, helpers_1.formatUser)(user),
            token
        });
    }
    catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Login
router.post('/login', (0, express_validator_1.body)('emailOrUsername').trim().notEmpty(), (0, express_validator_1.body)('password').notEmpty(), async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { emailOrUsername, password } = req.body;
        // Find user
        const user = db_1.default.prepare(`
        SELECT * FROM users WHERE username = ? OR email = ?
      `).get(emailOrUsername, emailOrUsername);
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        // Check password
        const isValidPassword = await (0, helpers_1.comparePassword)(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        const token = (0, helpers_1.generateToken)(user.id);
        res.json({
            user: (0, helpers_1.formatUser)(user),
            token
        });
    }
    catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get current user
router.get('/me', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ error: 'Authentication required' });
        }
        const decoded = require('jsonwebtoken').verify(token, process.env.JWT_SECRET || 'fallback-secret');
        const user = db_1.default.prepare('SELECT * FROM users WHERE id = ?').get(decoded.userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json((0, helpers_1.formatUser)(user));
    }
    catch (error) {
        res.status(401).json({ error: 'Invalid token' });
    }
});
exports.default = router;
