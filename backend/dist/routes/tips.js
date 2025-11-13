"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = __importDefault(require("../database/db"));
const auth_1 = require("../middleware/auth");
const express_validator_1 = require("express-validator");
const router = (0, express_1.Router)();
// Send tip
router.post('/', auth_1.authenticate, (0, express_validator_1.body)('toUsername').trim().notEmpty(), (0, express_validator_1.body)('amount').isFloat({ min: 1, max: 10000 }), (0, express_validator_1.body)('message').optional().trim().isLength({ max: 500 }), (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { toUsername, amount, message } = req.body;
        const toUser = db_1.default.prepare('SELECT id FROM users WHERE username = ?').get(toUsername);
        if (!toUser) {
            return res.status(404).json({ error: 'User not found' });
        }
        if (toUser.id === req.userId) {
            return res.status(400).json({ error: 'Cannot tip yourself' });
        }
        const result = db_1.default.prepare(`
        INSERT INTO tips (fromUserId, toUserId, amount, message)
        VALUES (?, ?, ?, ?)
      `).run(req.userId, toUser.id, amount, message || null);
        // Update recipient's earnings
        db_1.default.prepare('UPDATE users SET totalEarnings = totalEarnings + ? WHERE id = ?').run(amount, toUser.id);
        const tip = db_1.default.prepare(`
        SELECT t.*,
               u1.username as fromUsername, u1.displayName as fromDisplayName,
               u2.username as toUsername, u2.displayName as toDisplayName
        FROM tips t
        INNER JOIN users u1 ON t.fromUserId = u1.id
        INNER JOIN users u2 ON t.toUserId = u2.id
        WHERE t.id = ?
      `).get(result.lastInsertRowid);
        res.status(201).json(tip);
    }
    catch (error) {
        console.error('Send tip error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get received tips
router.get('/received', auth_1.authenticate, (req, res) => {
    try {
        const tips = db_1.default.prepare(`
      SELECT t.*, u.username as fromUsername, u.displayName as fromDisplayName, u.avatar as fromAvatar
      FROM tips t
      INNER JOIN users u ON t.fromUserId = u.id
      WHERE t.toUserId = ?
      ORDER BY t.createdAt DESC
      LIMIT 50
    `).all(req.userId);
        const total = db_1.default.prepare('SELECT SUM(amount) as total FROM tips WHERE toUserId = ?').get(req.userId);
        res.json({
            tips,
            total: total.total || 0
        });
    }
    catch (error) {
        console.error('Get received tips error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get sent tips
router.get('/sent', auth_1.authenticate, (req, res) => {
    try {
        const tips = db_1.default.prepare(`
      SELECT t.*, u.username as toUsername, u.displayName as toDisplayName, u.avatar as toAvatar
      FROM tips t
      INNER JOIN users u ON t.toUserId = u.id
      WHERE t.fromUserId = ?
      ORDER BY t.createdAt DESC
      LIMIT 50
    `).all(req.userId);
        const total = db_1.default.prepare('SELECT SUM(amount) as total FROM tips WHERE fromUserId = ?').get(req.userId);
        res.json({
            tips,
            total: total.total || 0
        });
    }
    catch (error) {
        console.error('Get sent tips error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
