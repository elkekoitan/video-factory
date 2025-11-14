"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = __importDefault(require("../database/db"));
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Get overall analytics for user
router.get('/overview', auth_1.authenticate, (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        let dateFilter = '';
        const params = [req.userId];
        if (startDate && endDate) {
            dateFilter = 'AND p.createdAt BETWEEN ? AND ?';
            params.push(startDate, endDate);
        }
        // Overall stats
        const overallStats = db_1.default.prepare(`
      SELECT
        COUNT(p.id) as totalProducts,
        SUM(CASE WHEN p.status = 'published' THEN 1 ELSE 0 END) as publishedProducts,
        SUM(CASE WHEN p.status = 'draft' THEN 1 ELSE 0 END) as draftProducts,
        SUM(CASE WHEN p.status = 'scheduled' THEN 1 ELSE 0 END) as scheduledProducts,
        SUM(p.viewsCount) as totalViews,
        SUM(p.likesCount) as totalLikes,
        SUM(p.sharesCount) as totalShares,
        SUM(p.commentsCount) as totalComments,
        SUM(p.purchasesCount) as totalPurchases,
        SUM(p.revenue) as totalRevenue,
        AVG(p.revenue) as avgRevenue
      FROM social_products p
      WHERE p.userId = ? ${dateFilter}
    `).get(...params);
        // Top performing products
        const topProducts = db_1.default.prepare(`
      SELECT
        p.*,
        plat.displayName as platformName,
        plat.icon as platformIcon,
        pt.displayName as productTypeName
      FROM social_products p
      JOIN social_platforms plat ON p.platformId = plat.id
      JOIN product_types pt ON p.productTypeId = pt.id
      WHERE p.userId = ? AND p.status = 'published'
      ORDER BY p.revenue DESC, p.viewsCount DESC
      LIMIT 10
    `).all(req.userId);
        // Platform breakdown
        const platformBreakdown = db_1.default.prepare(`
      SELECT
        plat.displayName as platformName,
        plat.icon as platformIcon,
        plat.color as platformColor,
        COUNT(p.id) as productCount,
        SUM(p.viewsCount) as views,
        SUM(p.likesCount) as likes,
        SUM(p.purchasesCount) as purchases,
        SUM(p.revenue) as revenue
      FROM social_platforms plat
      LEFT JOIN social_products p ON plat.id = p.platformId AND p.userId = ?
      WHERE plat.isActive = 1
      GROUP BY plat.id
      HAVING productCount > 0
      ORDER BY revenue DESC
    `).all(req.userId);
        // Revenue trend (last 30 days)
        const revenueTrend = db_1.default.prepare(`
      SELECT
        date,
        SUM(revenue) as revenue,
        SUM(purchases) as purchases,
        SUM(views) as views
      FROM product_analytics pa
      JOIN social_products p ON pa.productId = p.id
      WHERE p.userId = ? AND pa.date >= date('now', '-30 days')
      GROUP BY date
      ORDER BY date ASC
    `).all(req.userId);
        res.json({
            overallStats,
            topProducts,
            platformBreakdown,
            revenueTrend
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Record product view
router.post('/products/:id/view', (req, res) => {
    try {
        const { id } = req.params;
        const { userId } = req.body;
        // Update product views count
        db_1.default.prepare('UPDATE social_products SET viewsCount = viewsCount + 1 WHERE id = ?').run(id);
        // Update daily analytics
        const today = new Date().toISOString().split('T')[0];
        const existing = db_1.default.prepare('SELECT * FROM product_analytics WHERE productId = ? AND date = ?').get(id, today);
        if (existing) {
            db_1.default.prepare(`
        UPDATE product_analytics
        SET views = views + 1, uniqueViews = uniqueViews + ?
        WHERE productId = ? AND date = ?
      `).run(userId ? 1 : 0, id, today);
        }
        else {
            db_1.default.prepare(`
        INSERT INTO product_analytics (productId, date, views, uniqueViews)
        VALUES (?, ?, 1, ?)
      `).run(id, today, userId ? 1 : 0);
        }
        res.json({ message: 'View recorded' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Record product like
router.post('/products/:id/like', auth_1.authenticate, (req, res) => {
    try {
        const { id } = req.params;
        // Update product likes count
        db_1.default.prepare('UPDATE social_products SET likesCount = likesCount + 1 WHERE id = ?').run(id);
        // Update daily analytics
        const today = new Date().toISOString().split('T')[0];
        const existing = db_1.default.prepare('SELECT * FROM product_analytics WHERE productId = ? AND date = ?').get(id, today);
        if (existing) {
            db_1.default.prepare(`
        UPDATE product_analytics
        SET likes = likes + 1
        WHERE productId = ? AND date = ?
      `).run(id, today);
        }
        else {
            db_1.default.prepare(`
        INSERT INTO product_analytics (productId, date, likes)
        VALUES (?, ?, 1)
      `).run(id, today);
        }
        res.json({ message: 'Like recorded' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Record product share
router.post('/products/:id/share', (req, res) => {
    try {
        const { id } = req.params;
        // Update product shares count
        db_1.default.prepare('UPDATE social_products SET sharesCount = sharesCount + 1 WHERE id = ?').run(id);
        // Update daily analytics
        const today = new Date().toISOString().split('T')[0];
        const existing = db_1.default.prepare('SELECT * FROM product_analytics WHERE productId = ? AND date = ?').get(id, today);
        if (existing) {
            db_1.default.prepare(`
        UPDATE product_analytics
        SET shares = shares + 1
        WHERE productId = ? AND date = ?
      `).run(id, today);
        }
        else {
            db_1.default.prepare(`
        INSERT INTO product_analytics (productId, date, shares)
        VALUES (?, ?, 1)
      `).run(id, today);
        }
        res.json({ message: 'Share recorded' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Purchase product
router.post('/products/:id/purchase', auth_1.authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const { transactionId } = req.body;
        const product = db_1.default.prepare('SELECT * FROM social_products WHERE id = ?').get(id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        if (!product.price) {
            return res.status(400).json({ error: 'Product is not for sale' });
        }
        // Create purchase record
        const purchaseResult = db_1.default.prepare(`
      INSERT INTO product_purchases (productId, userId, amount, transactionId, status)
      VALUES (?, ?, ?, ?, 'completed')
    `).run(id, req.userId, product.price, transactionId || null);
        // Update product stats
        db_1.default.prepare(`
      UPDATE social_products
      SET purchasesCount = purchasesCount + 1, revenue = revenue + ?
      WHERE id = ?
    `).run(product.price, id);
        // Update creator's total earnings
        db_1.default.prepare(`
      UPDATE users
      SET totalEarnings = totalEarnings + ?
      WHERE id = ?
    `).run(product.price, product.userId);
        // Update daily analytics
        const today = new Date().toISOString().split('T')[0];
        const existing = db_1.default.prepare('SELECT * FROM product_analytics WHERE productId = ? AND date = ?').get(id, today);
        if (existing) {
            db_1.default.prepare(`
        UPDATE product_analytics
        SET purchases = purchases + 1, revenue = revenue + ?
        WHERE productId = ? AND date = ?
      `).run(product.price, id, today);
        }
        else {
            db_1.default.prepare(`
        INSERT INTO product_analytics (productId, date, purchases, revenue)
        VALUES (?, ?, 1, ?)
      `).run(id, today, product.price);
        }
        const purchase = db_1.default.prepare('SELECT * FROM product_purchases WHERE id = ?').get(purchaseResult.lastInsertRowid);
        res.json({ purchase, message: 'Purchase successful' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get user's purchases
router.get('/purchases', auth_1.authenticate, (req, res) => {
    try {
        const purchases = db_1.default.prepare(`
      SELECT
        pp.*,
        p.title as productTitle,
        p.description as productDescription,
        p.thumbnailUrl,
        plat.displayName as platformName,
        plat.icon as platformIcon,
        u.displayName as creatorName,
        u.username as creatorUsername
      FROM product_purchases pp
      JOIN social_products p ON pp.productId = p.id
      JOIN social_platforms plat ON p.platformId = plat.id
      JOIN users u ON p.userId = u.id
      WHERE pp.userId = ?
      ORDER BY pp.createdAt DESC
    `).all(req.userId);
        res.json({ purchases });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Add product review
router.post('/products/:id/review', auth_1.authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const { rating, comment } = req.body;
        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ error: 'Rating must be between 1 and 5' });
        }
        // Check if user purchased the product
        const purchase = db_1.default.prepare(`
      SELECT * FROM product_purchases
      WHERE productId = ? AND userId = ? AND status = 'completed'
    `).get(id, req.userId);
        if (!purchase) {
            return res.status(403).json({ error: 'You must purchase this product to review it' });
        }
        // Check if review already exists
        const existing = db_1.default.prepare('SELECT * FROM product_reviews WHERE productId = ? AND userId = ?').get(id, req.userId);
        if (existing) {
            // Update existing review
            db_1.default.prepare(`
        UPDATE product_reviews
        SET rating = ?, comment = ?
        WHERE productId = ? AND userId = ?
      `).run(rating, comment || null, id, req.userId);
        }
        else {
            // Create new review
            db_1.default.prepare(`
        INSERT INTO product_reviews (productId, userId, rating, comment)
        VALUES (?, ?, ?, ?)
      `).run(id, req.userId, rating, comment || null);
        }
        const review = db_1.default.prepare('SELECT * FROM product_reviews WHERE productId = ? AND userId = ?').get(id, req.userId);
        res.json({ review });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get product reviews
router.get('/products/:id/reviews', (req, res) => {
    try {
        const { id } = req.params;
        const reviews = db_1.default.prepare(`
      SELECT
        pr.*,
        u.displayName,
        u.username,
        u.avatar
      FROM product_reviews pr
      JOIN users u ON pr.userId = u.id
      WHERE pr.productId = ?
      ORDER BY pr.createdAt DESC
    `).all(id);
        const stats = db_1.default.prepare(`
      SELECT
        COUNT(*) as totalReviews,
        AVG(rating) as avgRating,
        SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) as fiveStars,
        SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) as fourStars,
        SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) as threeStars,
        SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) as twoStars,
        SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) as oneStars
      FROM product_reviews
      WHERE productId = ?
    `).get(id);
        res.json({ reviews, stats });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
exports.default = router;
