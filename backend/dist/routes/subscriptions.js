"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = __importDefault(require("../database/db"));
const auth_1 = require("../middleware/auth");
const express_validator_1 = require("express-validator");
const helpers_1 = require("../utils/helpers");
const router = (0, express_1.Router)();
// Subscribe to creator
router.post('/', auth_1.authenticate, (0, express_validator_1.body)('creatorUsername').trim().notEmpty(), (0, express_validator_1.body)('tier').isIn(['bronze', 'silver', 'gold']), (0, express_validator_1.body)('months').optional().isInt({ min: 1, max: 12 }), (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { creatorUsername, tier, months = 1 } = req.body;
        // Get creator
        const creator = db_1.default.prepare('SELECT * FROM users WHERE username = ? AND isCreator = 1').get(creatorUsername);
        if (!creator) {
            return res.status(404).json({ error: 'Creator not found' });
        }
        if (creator.id === req.userId) {
            return res.status(400).json({ error: 'Cannot subscribe to yourself' });
        }
        // Check if already subscribed
        const existing = db_1.default.prepare(`
        SELECT id FROM subscriptions
        WHERE subscriberId = ? AND creatorId = ? AND isActive = 1
      `).get(req.userId, creator.id);
        if (existing) {
            return res.status(400).json({ error: 'Already subscribed' });
        }
        // Calculate price based on tier
        const tierMultipliers = { bronze: 1, silver: 2, gold: 3 };
        const basePrice = creator.subscriptionPrice || 9.99;
        const price = basePrice * tierMultipliers[tier] * months;
        const endDate = (0, helpers_1.calculateSubscriptionEndDate)(months);
        // Create subscription
        const result = db_1.default.prepare(`
        INSERT INTO subscriptions (subscriberId, creatorId, tier, price, endDate)
        VALUES (?, ?, ?, ?, ?)
      `).run(req.userId, creator.id, tier, price, endDate);
        // Update creator's earnings
        db_1.default.prepare('UPDATE users SET totalEarnings = totalEarnings + ? WHERE id = ?').run(price, creator.id);
        const subscription = db_1.default.prepare(`
        SELECT s.*, u.username as creatorUsername, u.displayName as creatorName
        FROM subscriptions s
        INNER JOIN users u ON s.creatorId = u.id
        WHERE s.id = ?
      `).get(result.lastInsertRowid);
        res.status(201).json(subscription);
    }
    catch (error) {
        console.error('Subscribe error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get user's subscriptions
router.get('/my', auth_1.authenticate, (req, res) => {
    try {
        const subscriptions = db_1.default.prepare(`
      SELECT s.*, u.username as creatorUsername, u.displayName as creatorName, u.avatar as creatorAvatar
      FROM subscriptions s
      INNER JOIN users u ON s.creatorId = u.id
      WHERE s.subscriberId = ?
      ORDER BY s.createdAt DESC
    `).all(req.userId);
        res.json(subscriptions);
    }
    catch (error) {
        console.error('Get subscriptions error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get creator's subscribers
router.get('/subscribers', auth_1.authenticate, (req, res) => {
    try {
        const subscribers = db_1.default.prepare(`
      SELECT s.*, u.username as subscriberUsername, u.displayName as subscriberName, u.avatar as subscriberAvatar
      FROM subscriptions s
      INNER JOIN users u ON s.subscriberId = u.id
      WHERE s.creatorId = ? AND s.isActive = 1
      ORDER BY s.createdAt DESC
    `).all(req.userId);
        res.json(subscribers);
    }
    catch (error) {
        console.error('Get subscribers error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Cancel subscription
router.delete('/:id', auth_1.authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const subscription = db_1.default.prepare('SELECT * FROM subscriptions WHERE id = ? AND subscriberId = ?')
            .get(id, req.userId);
        if (!subscription) {
            return res.status(404).json({ error: 'Subscription not found' });
        }
        db_1.default.prepare('UPDATE subscriptions SET isActive = 0 WHERE id = ?').run(id);
        res.json({ message: 'Subscription cancelled' });
    }
    catch (error) {
        console.error('Cancel subscription error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Check subscription status
router.get('/check/:creatorUsername', auth_1.authenticate, (req, res) => {
    try {
        const { creatorUsername } = req.params;
        const creator = db_1.default.prepare('SELECT id FROM users WHERE username = ?').get(creatorUsername);
        if (!creator) {
            return res.status(404).json({ error: 'Creator not found' });
        }
        const subscription = db_1.default.prepare(`
      SELECT * FROM subscriptions
      WHERE subscriberId = ? AND creatorId = ? AND isActive = 1
    `).get(req.userId, creator.id);
        res.json({
            isSubscribed: !!subscription,
            subscription: subscription || null
        });
    }
    catch (error) {
        console.error('Check subscription error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
