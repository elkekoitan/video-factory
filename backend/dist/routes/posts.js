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
// Create post
router.post('/', auth_1.authenticate, (0, express_validator_1.body)('content').trim().isLength({ min: 1, max: 5000 }), (0, express_validator_1.body)('isExclusive').optional().isBoolean(), (0, express_validator_1.body)('price').optional().isFloat({ min: 0 }), (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { content, mediaUrl, mediaType, isExclusive, price } = req.body;
        const result = db_1.default.prepare(`
        INSERT INTO posts (userId, content, mediaUrl, mediaType, isExclusive, price)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(req.userId, content, mediaUrl || null, mediaType || null, isExclusive ? 1 : 0, price || null);
        // Update user's posts count
        db_1.default.prepare('UPDATE users SET postsCount = postsCount + 1 WHERE id = ?').run(req.userId);
        const post = db_1.default.prepare(`
        SELECT p.*, u.username, u.displayName, u.avatar, u.isVerified
        FROM posts p
        INNER JOIN users u ON p.userId = u.id
        WHERE p.id = ?
      `).get(result.lastInsertRowid);
        res.status(201).json(post);
    }
    catch (error) {
        console.error('Create post error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get feed (posts from followed users)
router.get('/feed', auth_1.authenticate, (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 20;
        const offset = (page - 1) * limit;
        const posts = db_1.default.prepare(`
      SELECT p.*, u.username, u.displayName, u.avatar, u.isVerified
      FROM posts p
      INNER JOIN users u ON p.userId = u.id
      WHERE p.userId IN (
        SELECT followingId FROM follows WHERE followerId = ?
      ) OR p.userId = ?
      ORDER BY p.createdAt DESC
      LIMIT ? OFFSET ?
    `).all(req.userId, req.userId, limit, offset);
        res.json(posts);
    }
    catch (error) {
        console.error('Get feed error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get explore posts (all public posts)
router.get('/explore', auth_1.optionalAuth, (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 20;
        const offset = (page - 1) * limit;
        const posts = db_1.default.prepare(`
      SELECT p.*, u.username, u.displayName, u.avatar, u.isVerified
      FROM posts p
      INNER JOIN users u ON p.userId = u.id
      WHERE p.isExclusive = 0
      ORDER BY p.createdAt DESC
      LIMIT ? OFFSET ?
    `).all(limit, offset);
        res.json(posts);
    }
    catch (error) {
        console.error('Get explore error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get post by ID
router.get('/:id', auth_1.optionalAuth, (req, res) => {
    try {
        const { id } = req.params;
        const post = db_1.default.prepare(`
      SELECT p.*, u.username, u.displayName, u.avatar, u.isVerified
      FROM posts p
      INNER JOIN users u ON p.userId = u.id
      WHERE p.id = ?
    `).get(id);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }
        // Check if user can access exclusive content
        if (post.isExclusive && post.userId !== req.userId) {
            if (!req.userId) {
                return res.status(401).json({ error: 'Authentication required' });
            }
            const subscription = db_1.default.prepare(`
        SELECT id FROM subscriptions
        WHERE subscriberId = ? AND creatorId = ? AND isActive = 1
      `).get(req.userId, post.userId);
            if (!subscription) {
                return res.status(403).json({ error: 'Subscription required' });
            }
        }
        // Check if current user liked
        if (req.userId) {
            const like = db_1.default.prepare('SELECT id FROM likes WHERE postId = ? AND userId = ?').get(id, req.userId);
            post.isLiked = !!like;
        }
        res.json(post);
    }
    catch (error) {
        console.error('Get post error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get user posts
router.get('/user/:username', auth_1.optionalAuth, (req, res) => {
    try {
        const { username } = req.params;
        const user = db_1.default.prepare('SELECT id FROM users WHERE username = ?').get(username);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        // Check subscription for exclusive content
        let canSeeExclusive = false;
        if (req.userId) {
            if (req.userId === user.id) {
                canSeeExclusive = true;
            }
            else {
                const subscription = db_1.default.prepare(`
          SELECT id FROM subscriptions
          WHERE subscriberId = ? AND creatorId = ? AND isActive = 1
        `).get(req.userId, user.id);
                canSeeExclusive = !!subscription;
            }
        }
        const posts = db_1.default.prepare(`
      SELECT p.*, u.username, u.displayName, u.avatar, u.isVerified
      FROM posts p
      INNER JOIN users u ON p.userId = u.id
      WHERE p.userId = ? ${!canSeeExclusive ? 'AND p.isExclusive = 0' : ''}
      ORDER BY p.createdAt DESC
      LIMIT 50
    `).all(user.id);
        res.json(posts);
    }
    catch (error) {
        console.error('Get user posts error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Like post
router.post('/:id/like', auth_1.authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const post = db_1.default.prepare('SELECT id FROM posts WHERE id = ?').get(id);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }
        // Check if already liked
        const existing = db_1.default.prepare('SELECT id FROM likes WHERE postId = ? AND userId = ?').get(id, req.userId);
        if (existing) {
            return res.status(400).json({ error: 'Already liked' });
        }
        db_1.default.prepare('INSERT INTO likes (postId, userId) VALUES (?, ?)').run(id, req.userId);
        db_1.default.prepare('UPDATE posts SET likesCount = likesCount + 1 WHERE id = ?').run(id);
        res.json({ message: 'Post liked' });
    }
    catch (error) {
        console.error('Like post error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Unlike post
router.delete('/:id/like', auth_1.authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const result = db_1.default.prepare('DELETE FROM likes WHERE postId = ? AND userId = ?').run(id, req.userId);
        if (result.changes === 0) {
            return res.status(400).json({ error: 'Not liked' });
        }
        db_1.default.prepare('UPDATE posts SET likesCount = likesCount - 1 WHERE id = ?').run(id);
        res.json({ message: 'Post unliked' });
    }
    catch (error) {
        console.error('Unlike post error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Comment on post
router.post('/:id/comments', auth_1.authenticate, (0, express_validator_1.body)('content').trim().isLength({ min: 1, max: 1000 }), (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { id } = req.params;
        const { content } = req.body;
        const post = db_1.default.prepare('SELECT id FROM posts WHERE id = ?').get(id);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }
        const result = db_1.default.prepare(`
        INSERT INTO comments (postId, userId, content) VALUES (?, ?, ?)
      `).run(id, req.userId, content);
        db_1.default.prepare('UPDATE posts SET commentsCount = commentsCount + 1 WHERE id = ?').run(id);
        const comment = db_1.default.prepare(`
        SELECT c.*, u.username, u.displayName, u.avatar
        FROM comments c
        INNER JOIN users u ON c.userId = u.id
        WHERE c.id = ?
      `).get(result.lastInsertRowid);
        res.status(201).json(comment);
    }
    catch (error) {
        console.error('Comment error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get post comments
router.get('/:id/comments', (req, res) => {
    try {
        const { id } = req.params;
        const comments = db_1.default.prepare(`
      SELECT c.*, u.username, u.displayName, u.avatar
      FROM comments c
      INNER JOIN users u ON c.userId = u.id
      WHERE c.postId = ?
      ORDER BY c.createdAt DESC
      LIMIT 100
    `).all(id);
        res.json(comments);
    }
    catch (error) {
        console.error('Get comments error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Delete post
router.delete('/:id', auth_1.authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const post = db_1.default.prepare('SELECT userId FROM posts WHERE id = ?').get(id);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }
        if (post.userId !== req.userId) {
            return res.status(403).json({ error: 'Not authorized' });
        }
        db_1.default.prepare('DELETE FROM posts WHERE id = ?').run(id);
        db_1.default.prepare('UPDATE users SET postsCount = postsCount - 1 WHERE id = ?').run(req.userId);
        res.json({ message: 'Post deleted' });
    }
    catch (error) {
        console.error('Delete post error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
