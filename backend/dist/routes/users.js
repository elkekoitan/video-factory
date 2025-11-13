"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = __importDefault(require("../database/db"));
const auth_1 = require("../middleware/auth");
const helpers_1 = require("../utils/helpers");
const express_validator_1 = require("express-validator");
const router = (0, express_1.Router)();
// Get user by username
router.get('/:username', (req, res) => {
    try {
        const { username } = req.params;
        const user = db_1.default.prepare('SELECT * FROM users WHERE username = ?').get(username);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        // Get stats
        const stats = {
            followers: db_1.default.prepare('SELECT COUNT(*) as count FROM follows WHERE followingId = ?').get(user.id).count,
            following: db_1.default.prepare('SELECT COUNT(*) as count FROM follows WHERE followerId = ?').get(user.id).count,
            posts: db_1.default.prepare('SELECT COUNT(*) as count FROM posts WHERE userId = ?').get(user.id).count,
        };
        // Check if current user is following
        let isFollowing = false;
        if (req.userId) {
            const follow = db_1.default.prepare('SELECT id FROM follows WHERE followerId = ? AND followingId = ?')
                .get(req.userId, user.id);
            isFollowing = !!follow;
        }
        res.json({
            ...(0, helpers_1.formatUser)(user),
            stats,
            isFollowing
        });
    }
    catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Update profile
router.put('/profile', auth_1.authenticate, (0, express_validator_1.body)('displayName').optional().trim().isLength({ min: 1, max: 50 }), (0, express_validator_1.body)('bio').optional().trim().isLength({ max: 500 }), (0, express_validator_1.body)('subscriptionPrice').optional().isFloat({ min: 0 }), (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { displayName, bio, subscriptionPrice } = req.body;
        const updates = [];
        const values = [];
        if (displayName !== undefined) {
            updates.push('displayName = ?');
            values.push(displayName);
        }
        if (bio !== undefined) {
            updates.push('bio = ?');
            values.push(bio);
        }
        if (subscriptionPrice !== undefined) {
            updates.push('subscriptionPrice = ?');
            values.push(subscriptionPrice);
        }
        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }
        values.push(req.userId);
        db_1.default.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);
        const user = db_1.default.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
        res.json((0, helpers_1.formatUser)(user));
    }
    catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Follow user
router.post('/:username/follow', auth_1.authenticate, (req, res) => {
    try {
        const { username } = req.params;
        const targetUser = db_1.default.prepare('SELECT id FROM users WHERE username = ?').get(username);
        if (!targetUser) {
            return res.status(404).json({ error: 'User not found' });
        }
        if (targetUser.id === req.userId) {
            return res.status(400).json({ error: 'Cannot follow yourself' });
        }
        // Check if already following
        const existing = db_1.default.prepare('SELECT id FROM follows WHERE followerId = ? AND followingId = ?')
            .get(req.userId, targetUser.id);
        if (existing) {
            return res.status(400).json({ error: 'Already following' });
        }
        db_1.default.prepare('INSERT INTO follows (followerId, followingId) VALUES (?, ?)').run(req.userId, targetUser.id);
        // Update counts
        db_1.default.prepare('UPDATE users SET followersCount = followersCount + 1 WHERE id = ?').run(targetUser.id);
        db_1.default.prepare('UPDATE users SET followingCount = followingCount + 1 WHERE id = ?').run(req.userId);
        res.json({ message: 'Successfully followed' });
    }
    catch (error) {
        console.error('Follow error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Unfollow user
router.delete('/:username/follow', auth_1.authenticate, (req, res) => {
    try {
        const { username } = req.params;
        const targetUser = db_1.default.prepare('SELECT id FROM users WHERE username = ?').get(username);
        if (!targetUser) {
            return res.status(404).json({ error: 'User not found' });
        }
        const result = db_1.default.prepare('DELETE FROM follows WHERE followerId = ? AND followingId = ?')
            .run(req.userId, targetUser.id);
        if (result.changes === 0) {
            return res.status(400).json({ error: 'Not following' });
        }
        // Update counts
        db_1.default.prepare('UPDATE users SET followersCount = followersCount - 1 WHERE id = ?').run(targetUser.id);
        db_1.default.prepare('UPDATE users SET followingCount = followingCount - 1 WHERE id = ?').run(req.userId);
        res.json({ message: 'Successfully unfollowed' });
    }
    catch (error) {
        console.error('Unfollow error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get user's followers
router.get('/:username/followers', (req, res) => {
    try {
        const { username } = req.params;
        const user = db_1.default.prepare('SELECT id FROM users WHERE username = ?').get(username);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        const followers = db_1.default.prepare(`
      SELECT u.* FROM users u
      INNER JOIN follows f ON f.followerId = u.id
      WHERE f.followingId = ?
      ORDER BY f.createdAt DESC
      LIMIT 50
    `).all(user.id);
        res.json(followers.map(helpers_1.formatUser));
    }
    catch (error) {
        console.error('Get followers error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get user's following
router.get('/:username/following', (req, res) => {
    try {
        const { username } = req.params;
        const user = db_1.default.prepare('SELECT id FROM users WHERE username = ?').get(username);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        const following = db_1.default.prepare(`
      SELECT u.* FROM users u
      INNER JOIN follows f ON f.followingId = u.id
      WHERE f.followerId = ?
      ORDER BY f.createdAt DESC
      LIMIT 50
    `).all(user.id);
        res.json(following.map(helpers_1.formatUser));
    }
    catch (error) {
        console.error('Get following error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Search users
router.get('/', (req, res) => {
    try {
        const { q, type } = req.query;
        let query = 'SELECT * FROM users';
        const params = [];
        if (q) {
            query += ' WHERE username LIKE ? OR displayName LIKE ?';
            params.push(`%${q}%`, `%${q}%`);
        }
        if (type === 'creators') {
            query += q ? ' AND isCreator = 1' : ' WHERE isCreator = 1';
        }
        query += ' ORDER BY followersCount DESC LIMIT 20';
        const users = db_1.default.prepare(query).all(...params);
        res.json(users.map(helpers_1.formatUser));
    }
    catch (error) {
        console.error('Search users error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
