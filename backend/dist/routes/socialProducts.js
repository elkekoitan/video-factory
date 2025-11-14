"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = __importDefault(require("../database/db"));
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Get all social platforms
router.get('/platforms', (req, res) => {
    try {
        const platforms = db_1.default.prepare(`
      SELECT * FROM social_platforms
      WHERE isActive = 1
      ORDER BY displayName
    `).all();
        res.json({ platforms });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get product types for a platform
router.get('/platforms/:platformId/types', (req, res) => {
    try {
        const { platformId } = req.params;
        const types = db_1.default.prepare(`
      SELECT * FROM product_types
      WHERE platformId = ? AND isActive = 1
      ORDER BY displayName
    `).all(platformId);
        res.json({ types });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Create a new product
router.post('/products', auth_1.authenticate, (req, res) => {
    try {
        const { platformId, productTypeId, title, description, mediaUrls, thumbnailUrl, price, isPremium, isExclusive, scheduledFor, tags } = req.body;
        if (!platformId || !productTypeId || !title) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const status = scheduledFor ? 'scheduled' : 'draft';
        const mediaUrlsStr = Array.isArray(mediaUrls) ? JSON.stringify(mediaUrls) : mediaUrls;
        const tagsStr = Array.isArray(tags) ? JSON.stringify(tags) : tags;
        const result = db_1.default.prepare(`
      INSERT INTO social_products (
        userId, platformId, productTypeId, title, description,
        mediaUrls, thumbnailUrl, price, isPremium, isExclusive,
        scheduledFor, status, tags, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `).run(req.userId, platformId, productTypeId, title, description || null, mediaUrlsStr || null, thumbnailUrl || null, price || null, isPremium ? 1 : 0, isExclusive ? 1 : 0, scheduledFor || null, status, tagsStr || null);
        const product = db_1.default.prepare('SELECT * FROM social_products WHERE id = ?').get(result.lastInsertRowid);
        res.json({ product });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get user's products
router.get('/products', auth_1.authenticate, (req, res) => {
    try {
        const { status, platformId, limit = 50, offset = 0 } = req.query;
        let query = `
      SELECT
        p.*,
        plat.name as platformName,
        plat.displayName as platformDisplayName,
        plat.icon as platformIcon,
        plat.color as platformColor,
        pt.displayName as productTypeName,
        pt.mediaType as productMediaType
      FROM social_products p
      JOIN social_platforms plat ON p.platformId = plat.id
      JOIN product_types pt ON p.productTypeId = pt.id
      WHERE p.userId = ?
    `;
        const params = [req.userId];
        if (status) {
            query += ' AND p.status = ?';
            params.push(status);
        }
        if (platformId) {
            query += ' AND p.platformId = ?';
            params.push(platformId);
        }
        query += ' ORDER BY p.createdAt DESC LIMIT ? OFFSET ?';
        params.push(Number(limit), Number(offset));
        const products = db_1.default.prepare(query).all(...params);
        // Parse JSON fields
        const parsedProducts = products.map((p) => ({
            ...p,
            mediaUrls: p.mediaUrls ? JSON.parse(p.mediaUrls) : null,
            tags: p.tags ? JSON.parse(p.tags) : null,
            metadata: p.metadata ? JSON.parse(p.metadata) : null
        }));
        res.json({ products: parsedProducts });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get single product
router.get('/products/:id', auth_1.authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const product = db_1.default.prepare(`
      SELECT
        p.*,
        plat.name as platformName,
        plat.displayName as platformDisplayName,
        plat.icon as platformIcon,
        plat.color as platformColor,
        pt.displayName as productTypeName,
        pt.description as productTypeDescription,
        pt.mediaType as productMediaType,
        pt.recommendedPrice,
        pt.priceRange
      FROM social_products p
      JOIN social_platforms plat ON p.platformId = plat.id
      JOIN product_types pt ON p.productTypeId = pt.id
      WHERE p.id = ? AND p.userId = ?
    `).get(id, req.userId);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        // Parse JSON fields
        const parsedProduct = {
            ...product,
            mediaUrls: product.mediaUrls ? JSON.parse(product.mediaUrls) : null,
            tags: product.tags ? JSON.parse(product.tags) : null,
            metadata: product.metadata ? JSON.parse(product.metadata) : null
        };
        res.json({ product: parsedProduct });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Update product
router.put('/products/:id', auth_1.authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, mediaUrls, thumbnailUrl, price, isPremium, isExclusive, scheduledFor, status, tags } = req.body;
        // Check ownership
        const existing = db_1.default.prepare('SELECT * FROM social_products WHERE id = ? AND userId = ?').get(id, req.userId);
        if (!existing) {
            return res.status(404).json({ error: 'Product not found' });
        }
        const updates = [];
        const params = [];
        if (title !== undefined) {
            updates.push('title = ?');
            params.push(title);
        }
        if (description !== undefined) {
            updates.push('description = ?');
            params.push(description);
        }
        if (mediaUrls !== undefined) {
            updates.push('mediaUrls = ?');
            params.push(Array.isArray(mediaUrls) ? JSON.stringify(mediaUrls) : mediaUrls);
        }
        if (thumbnailUrl !== undefined) {
            updates.push('thumbnailUrl = ?');
            params.push(thumbnailUrl);
        }
        if (price !== undefined) {
            updates.push('price = ?');
            params.push(price);
        }
        if (isPremium !== undefined) {
            updates.push('isPremium = ?');
            params.push(isPremium ? 1 : 0);
        }
        if (isExclusive !== undefined) {
            updates.push('isExclusive = ?');
            params.push(isExclusive ? 1 : 0);
        }
        if (scheduledFor !== undefined) {
            updates.push('scheduledFor = ?');
            params.push(scheduledFor);
        }
        if (status !== undefined) {
            updates.push('status = ?');
            params.push(status);
            if (status === 'published' && !existing.publishedAt) {
                updates.push('publishedAt = CURRENT_TIMESTAMP');
            }
        }
        if (tags !== undefined) {
            updates.push('tags = ?');
            params.push(Array.isArray(tags) ? JSON.stringify(tags) : tags);
        }
        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }
        updates.push('updatedAt = CURRENT_TIMESTAMP');
        params.push(id, req.userId);
        const query = `UPDATE social_products SET ${updates.join(', ')} WHERE id = ? AND userId = ?`;
        db_1.default.prepare(query).run(...params);
        const product = db_1.default.prepare('SELECT * FROM social_products WHERE id = ?').get(id);
        res.json({ product });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Delete product
router.delete('/products/:id', auth_1.authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const result = db_1.default.prepare('DELETE FROM social_products WHERE id = ? AND userId = ?').run(id, req.userId);
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json({ message: 'Product deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Publish product
router.post('/products/:id/publish', auth_1.authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const product = db_1.default.prepare('SELECT * FROM social_products WHERE id = ? AND userId = ?').get(id, req.userId);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        db_1.default.prepare(`
      UPDATE social_products
      SET status = 'published', publishedAt = CURRENT_TIMESTAMP, updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(id);
        const updated = db_1.default.prepare('SELECT * FROM social_products WHERE id = ?').get(id);
        res.json({ product: updated });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get product analytics
router.get('/products/:id/analytics', auth_1.authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const { startDate, endDate } = req.query;
        // Check ownership
        const product = db_1.default.prepare('SELECT * FROM social_products WHERE id = ? AND userId = ?').get(id, req.userId);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        let query = 'SELECT * FROM product_analytics WHERE productId = ?';
        const params = [id];
        if (startDate) {
            query += ' AND date >= ?';
            params.push(startDate);
        }
        if (endDate) {
            query += ' AND date <= ?';
            params.push(endDate);
        }
        query += ' ORDER BY date DESC';
        const analytics = db_1.default.prepare(query).all(...params);
        // Parse JSON fields
        const parsedAnalytics = analytics.map((a) => ({
            ...a,
            demographics: a.demographics ? JSON.parse(a.demographics) : null,
            trafficSources: a.trafficSources ? JSON.parse(a.trafficSources) : null
        }));
        res.json({ analytics: parsedAnalytics });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get platform statistics for user
router.get('/stats/platforms', auth_1.authenticate, (req, res) => {
    try {
        const stats = db_1.default.prepare(`
      SELECT
        plat.id,
        plat.name,
        plat.displayName,
        plat.icon,
        plat.color,
        COUNT(p.id) as totalProducts,
        SUM(CASE WHEN p.status = 'published' THEN 1 ELSE 0 END) as publishedProducts,
        SUM(p.viewsCount) as totalViews,
        SUM(p.likesCount) as totalLikes,
        SUM(p.purchasesCount) as totalPurchases,
        SUM(p.revenue) as totalRevenue
      FROM social_platforms plat
      LEFT JOIN social_products p ON plat.id = p.platformId AND p.userId = ?
      WHERE plat.isActive = 1
      GROUP BY plat.id
      ORDER BY totalProducts DESC, plat.displayName
    `).all(req.userId);
        res.json({ stats });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Cross-platform schedule
router.post('/cross-platform-schedule', auth_1.authenticate, (req, res) => {
    try {
        const { title, content, mediaUrls, scheduledFor, platforms } = req.body;
        if (!title || !content || !scheduledFor || !platforms || platforms.length === 0) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const mediaUrlsStr = Array.isArray(mediaUrls) ? JSON.stringify(mediaUrls) : mediaUrls;
        const platformsStr = Array.isArray(platforms) ? JSON.stringify(platforms) : platforms;
        const result = db_1.default.prepare(`
      INSERT INTO cross_platform_schedules (
        userId, title, content, mediaUrls, scheduledFor, platforms, status
      ) VALUES (?, ?, ?, ?, ?, ?, 'pending')
    `).run(req.userId, title, content, mediaUrlsStr || null, scheduledFor, platformsStr);
        const schedule = db_1.default.prepare('SELECT * FROM cross_platform_schedules WHERE id = ?').get(result.lastInsertRowid);
        res.json({ schedule });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get user's cross-platform schedules
router.get('/cross-platform-schedules', auth_1.authenticate, (req, res) => {
    try {
        const schedules = db_1.default.prepare(`
      SELECT * FROM cross_platform_schedules
      WHERE userId = ?
      ORDER BY scheduledFor DESC
    `).all(req.userId);
        const parsed = schedules.map((s) => ({
            ...s,
            mediaUrls: s.mediaUrls ? JSON.parse(s.mediaUrls) : null,
            platforms: s.platforms ? JSON.parse(s.platforms) : null,
            createdProductIds: s.createdProductIds ? JSON.parse(s.createdProductIds) : null
        }));
        res.json({ schedules: parsed });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
exports.default = router;
