"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeDatabase = initializeDatabase;
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
// Ensure data directory exists
const dataDir = path_1.default.join(__dirname, '../../data');
if (!fs_1.default.existsSync(dataDir)) {
    fs_1.default.mkdirSync(dataDir, { recursive: true });
}
const dbPath = path_1.default.join(dataDir, 'influencehub.db');
const db = new better_sqlite3_1.default(dbPath);
// Enable foreign keys
db.pragma('foreign_keys = ON');
// Initialize database schema
function initializeDatabase() {
    // Users table
    db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      displayName TEXT NOT NULL,
      bio TEXT,
      avatar TEXT,
      coverImage TEXT,
      isCreator INTEGER DEFAULT 0,
      isVerified INTEGER DEFAULT 0,
      subscriptionPrice REAL,
      followersCount INTEGER DEFAULT 0,
      followingCount INTEGER DEFAULT 0,
      postsCount INTEGER DEFAULT 0,
      totalEarnings REAL DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
    // Posts table
    db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      content TEXT NOT NULL,
      mediaUrl TEXT,
      mediaType TEXT CHECK(mediaType IN ('image', 'video')),
      isExclusive INTEGER DEFAULT 0,
      price REAL,
      likesCount INTEGER DEFAULT 0,
      commentsCount INTEGER DEFAULT 0,
      viewsCount INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
    // Subscriptions table
    db.exec(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subscriberId INTEGER NOT NULL,
      creatorId INTEGER NOT NULL,
      tier TEXT CHECK(tier IN ('bronze', 'silver', 'gold')) NOT NULL,
      price REAL NOT NULL,
      startDate TEXT DEFAULT CURRENT_TIMESTAMP,
      endDate TEXT NOT NULL,
      isActive INTEGER DEFAULT 1,
      FOREIGN KEY (subscriberId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (creatorId) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(subscriberId, creatorId)
    )
  `);
    // Comments table
    db.exec(`
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      postId INTEGER NOT NULL,
      userId INTEGER NOT NULL,
      content TEXT NOT NULL,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (postId) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
    // Likes table
    db.exec(`
    CREATE TABLE IF NOT EXISTS likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      postId INTEGER NOT NULL,
      userId INTEGER NOT NULL,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (postId) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(postId, userId)
    )
  `);
    // Follows table
    db.exec(`
    CREATE TABLE IF NOT EXISTS follows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      followerId INTEGER NOT NULL,
      followingId INTEGER NOT NULL,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (followerId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (followingId) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(followerId, followingId),
      CHECK(followerId != followingId)
    )
  `);
    // Tips table
    db.exec(`
    CREATE TABLE IF NOT EXISTS tips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fromUserId INTEGER NOT NULL,
      toUserId INTEGER NOT NULL,
      amount REAL NOT NULL,
      message TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (fromUserId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (toUserId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
    // Notifications table
    db.exec(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      relatedUserId INTEGER,
      relatedPostId INTEGER,
      isRead INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
    // Social Platforms table - Defines all supported social media platforms
    db.exec(`
    CREATE TABLE IF NOT EXISTS social_platforms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      displayName TEXT NOT NULL,
      icon TEXT,
      color TEXT,
      description TEXT,
      isActive INTEGER DEFAULT 1,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
    // Product Types table - Templates for different product types per platform
    db.exec(`
    CREATE TABLE IF NOT EXISTS product_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      platformId INTEGER NOT NULL,
      name TEXT NOT NULL,
      displayName TEXT NOT NULL,
      description TEXT,
      mediaType TEXT CHECK(mediaType IN ('image', 'video', 'audio', 'text', 'mixed')),
      maxDuration INTEGER,
      maxFiles INTEGER DEFAULT 1,
      supportsThumbnail INTEGER DEFAULT 0,
      supportsScheduling INTEGER DEFAULT 1,
      recommendedPrice REAL,
      priceRange TEXT,
      isActive INTEGER DEFAULT 1,
      metadata TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (platformId) REFERENCES social_platforms(id) ON DELETE CASCADE,
      UNIQUE(platformId, name)
    )
  `);
    // Social Products table - Actual products created by creators
    db.exec(`
    CREATE TABLE IF NOT EXISTS social_products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      platformId INTEGER NOT NULL,
      productTypeId INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      mediaUrls TEXT,
      thumbnailUrl TEXT,
      price REAL,
      isPremium INTEGER DEFAULT 0,
      isExclusive INTEGER DEFAULT 0,
      scheduledFor TEXT,
      publishedAt TEXT,
      status TEXT CHECK(status IN ('draft', 'scheduled', 'published', 'archived')) DEFAULT 'draft',
      viewsCount INTEGER DEFAULT 0,
      likesCount INTEGER DEFAULT 0,
      sharesCount INTEGER DEFAULT 0,
      commentsCount INTEGER DEFAULT 0,
      purchasesCount INTEGER DEFAULT 0,
      revenue REAL DEFAULT 0,
      tags TEXT,
      metadata TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (platformId) REFERENCES social_platforms(id) ON DELETE CASCADE,
      FOREIGN KEY (productTypeId) REFERENCES product_types(id) ON DELETE CASCADE
    )
  `);
    // Product Analytics table - Detailed analytics per product
    db.exec(`
    CREATE TABLE IF NOT EXISTS product_analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      productId INTEGER NOT NULL,
      date TEXT NOT NULL,
      views INTEGER DEFAULT 0,
      uniqueViews INTEGER DEFAULT 0,
      likes INTEGER DEFAULT 0,
      shares INTEGER DEFAULT 0,
      comments INTEGER DEFAULT 0,
      purchases INTEGER DEFAULT 0,
      revenue REAL DEFAULT 0,
      avgWatchTime INTEGER,
      completionRate REAL,
      clickThroughRate REAL,
      conversionRate REAL,
      demographics TEXT,
      trafficSources TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (productId) REFERENCES social_products(id) ON DELETE CASCADE,
      UNIQUE(productId, date)
    )
  `);
    // Cross Platform Schedules - Schedule posts across multiple platforms
    db.exec(`
    CREATE TABLE IF NOT EXISTS cross_platform_schedules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      mediaUrls TEXT,
      scheduledFor TEXT NOT NULL,
      platforms TEXT NOT NULL,
      status TEXT CHECK(status IN ('pending', 'processing', 'completed', 'failed')) DEFAULT 'pending',
      createdProductIds TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
    // Platform Connections - User's connected social media accounts
    db.exec(`
    CREATE TABLE IF NOT EXISTS platform_connections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      platformId INTEGER NOT NULL,
      platformUsername TEXT,
      accessToken TEXT,
      refreshToken TEXT,
      expiresAt TEXT,
      isActive INTEGER DEFAULT 1,
      lastSyncAt TEXT,
      metadata TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (platformId) REFERENCES social_platforms(id) ON DELETE CASCADE,
      UNIQUE(userId, platformId)
    )
  `);
    // Product Purchases - Track who purchased which products
    db.exec(`
    CREATE TABLE IF NOT EXISTS product_purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      productId INTEGER NOT NULL,
      userId INTEGER NOT NULL,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'USD',
      status TEXT CHECK(status IN ('pending', 'completed', 'refunded')) DEFAULT 'completed',
      transactionId TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (productId) REFERENCES social_products(id) ON DELETE CASCADE,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
    // Product Reviews - User reviews for products
    db.exec(`
    CREATE TABLE IF NOT EXISTS product_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      productId INTEGER NOT NULL,
      userId INTEGER NOT NULL,
      rating INTEGER CHECK(rating >= 1 AND rating <= 5) NOT NULL,
      comment TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (productId) REFERENCES social_products(id) ON DELETE CASCADE,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(productId, userId)
    )
  `);
    // Initialize default platforms and product types
    initializePlatformsAndProductTypes();
    console.log('Database initialized successfully');
}
// Initialize default social platforms and their product types
function initializePlatformsAndProductTypes() {
    const platforms = [
        { name: 'instagram', displayName: 'Instagram', icon: '📸', color: '#E4405F', description: 'Visual content platform for photos and videos' },
        { name: 'tiktok', displayName: 'TikTok', icon: '🎵', color: '#000000', description: 'Short-form video platform' },
        { name: 'youtube', displayName: 'YouTube', icon: '▶️', color: '#FF0000', description: 'Video sharing platform' },
        { name: 'twitter', displayName: 'Twitter/X', icon: '🐦', color: '#1DA1F2', description: 'Microblogging and social networking' },
        { name: 'linkedin', displayName: 'LinkedIn', icon: '💼', color: '#0077B5', description: 'Professional networking platform' },
        { name: 'facebook', displayName: 'Facebook', icon: '👥', color: '#4267B2', description: 'Social networking platform' },
        { name: 'twitch', displayName: 'Twitch', icon: '🎮', color: '#9146FF', description: 'Live streaming platform' },
        { name: 'onlyfans', displayName: 'OnlyFans', icon: '💎', color: '#00AFF0', description: 'Subscription-based content platform' }
    ];
    platforms.forEach(platform => {
        const existing = db.prepare('SELECT id FROM social_platforms WHERE name = ?').get(platform.name);
        if (!existing) {
            const result = db.prepare(`
        INSERT INTO social_platforms (name, displayName, icon, color, description)
        VALUES (?, ?, ?, ?, ?)
      `).run(platform.name, platform.displayName, platform.icon, platform.color, platform.description);
            const platformId = result.lastInsertRowid;
            // Initialize product types for each platform
            initializeProductTypesForPlatform(platformId, platform.name);
        }
    });
}
function initializeProductTypesForPlatform(platformId, platformName) {
    const productTypes = {
        instagram: [
            { name: 'photo_post', displayName: 'Photo Post', description: 'Single photo post', mediaType: 'image', maxFiles: 1, recommendedPrice: 5.99, priceRange: '2.99-19.99' },
            { name: 'carousel_post', displayName: 'Carousel Post', description: 'Multiple photos in one post', mediaType: 'image', maxFiles: 10, recommendedPrice: 9.99, priceRange: '4.99-29.99' },
            { name: 'reel', displayName: 'Reel', description: 'Short video (up to 90s)', mediaType: 'video', maxDuration: 90, supportsThumbnail: 1, recommendedPrice: 7.99, priceRange: '3.99-24.99' },
            { name: 'story', displayName: 'Story', description: '24-hour expiring content', mediaType: 'mixed', maxFiles: 1, recommendedPrice: 2.99, priceRange: '0.99-9.99' },
            { name: 'igtv', displayName: 'IGTV', description: 'Long-form video content', mediaType: 'video', maxDuration: 3600, supportsThumbnail: 1, recommendedPrice: 14.99, priceRange: '9.99-49.99' },
            { name: 'live_session', displayName: 'Live Session', description: 'Live video broadcast', mediaType: 'video', recommendedPrice: 19.99, priceRange: '9.99-99.99' }
        ],
        tiktok: [
            { name: 'short_video', displayName: 'Short Video', description: 'Short-form video (up to 10 min)', mediaType: 'video', maxDuration: 600, supportsThumbnail: 1, recommendedPrice: 4.99, priceRange: '1.99-19.99' },
            { name: 'live_stream', displayName: 'Live Stream', description: 'Live streaming session', mediaType: 'video', recommendedPrice: 24.99, priceRange: '14.99-99.99' },
            { name: 'duet_template', displayName: 'Duet Template', description: 'Video for duets/stitches', mediaType: 'video', maxDuration: 300, recommendedPrice: 6.99, priceRange: '2.99-14.99' }
        ],
        youtube: [
            { name: 'long_video', displayName: 'Long Video', description: 'Standard YouTube video', mediaType: 'video', supportsThumbnail: 1, recommendedPrice: 19.99, priceRange: '9.99-99.99' },
            { name: 'short', displayName: 'YouTube Short', description: 'Short-form vertical video', mediaType: 'video', maxDuration: 60, supportsThumbnail: 1, recommendedPrice: 3.99, priceRange: '1.99-14.99' },
            { name: 'live_stream', displayName: 'Live Stream', description: 'Live streaming video', mediaType: 'video', recommendedPrice: 29.99, priceRange: '14.99-199.99' },
            { name: 'community_post', displayName: 'Community Post', description: 'Text/image community update', mediaType: 'mixed', recommendedPrice: 4.99, priceRange: '1.99-9.99' },
            { name: 'premiere', displayName: 'Premiere Video', description: 'Scheduled premiere video', mediaType: 'video', supportsThumbnail: 1, recommendedPrice: 24.99, priceRange: '14.99-149.99' }
        ],
        twitter: [
            { name: 'tweet', displayName: 'Tweet', description: 'Standard tweet', mediaType: 'text', maxFiles: 4, recommendedPrice: 2.99, priceRange: '0.99-9.99' },
            { name: 'thread', displayName: 'Thread', description: 'Tweet thread', mediaType: 'text', recommendedPrice: 4.99, priceRange: '1.99-14.99' },
            { name: 'space', displayName: 'Space', description: 'Audio conversation', mediaType: 'audio', recommendedPrice: 14.99, priceRange: '9.99-49.99' },
            { name: 'article', displayName: 'Long Article', description: 'Long-form article', mediaType: 'text', recommendedPrice: 9.99, priceRange: '4.99-29.99' }
        ],
        linkedin: [
            { name: 'post', displayName: 'Post', description: 'Standard LinkedIn post', mediaType: 'mixed', recommendedPrice: 9.99, priceRange: '4.99-29.99' },
            { name: 'article', displayName: 'Article', description: 'Long-form article', mediaType: 'text', recommendedPrice: 19.99, priceRange: '9.99-79.99' },
            { name: 'newsletter', displayName: 'Newsletter', description: 'Newsletter edition', mediaType: 'text', recommendedPrice: 14.99, priceRange: '9.99-49.99' },
            { name: 'video_post', displayName: 'Video Post', description: 'Video content', mediaType: 'video', supportsThumbnail: 1, recommendedPrice: 14.99, priceRange: '9.99-49.99' }
        ],
        facebook: [
            { name: 'post', displayName: 'Post', description: 'Photo/video post', mediaType: 'mixed', maxFiles: 10, recommendedPrice: 4.99, priceRange: '1.99-19.99' },
            { name: 'story', displayName: 'Story', description: '24-hour story', mediaType: 'mixed', recommendedPrice: 2.99, priceRange: '0.99-9.99' },
            { name: 'live_video', displayName: 'Live Video', description: 'Live broadcast', mediaType: 'video', recommendedPrice: 19.99, priceRange: '9.99-99.99' },
            { name: 'reel', displayName: 'Reel', description: 'Short-form video', mediaType: 'video', maxDuration: 90, supportsThumbnail: 1, recommendedPrice: 6.99, priceRange: '2.99-24.99' }
        ],
        twitch: [
            { name: 'live_stream', displayName: 'Live Stream', description: 'Live gaming/content stream', mediaType: 'video', recommendedPrice: 29.99, priceRange: '14.99-199.99' },
            { name: 'clip', displayName: 'Clip', description: 'Stream highlight clip', mediaType: 'video', maxDuration: 60, recommendedPrice: 3.99, priceRange: '1.99-9.99' },
            { name: 'vod', displayName: 'VOD', description: 'Video on demand', mediaType: 'video', supportsThumbnail: 1, recommendedPrice: 9.99, priceRange: '4.99-39.99' }
        ],
        onlyfans: [
            { name: 'exclusive_photo', displayName: 'Exclusive Photo', description: 'Premium photo content', mediaType: 'image', maxFiles: 10, recommendedPrice: 14.99, priceRange: '4.99-99.99' },
            { name: 'exclusive_video', displayName: 'Exclusive Video', description: 'Premium video content', mediaType: 'video', supportsThumbnail: 1, recommendedPrice: 29.99, priceRange: '9.99-199.99' },
            { name: 'ppv_content', displayName: 'PPV Content', description: 'Pay-per-view content', mediaType: 'mixed', recommendedPrice: 49.99, priceRange: '19.99-299.99' },
            { name: 'message_content', displayName: 'Message Content', description: 'Private message content', mediaType: 'mixed', recommendedPrice: 24.99, priceRange: '9.99-149.99' }
        ]
    };
    const types = productTypes[platformName] || [];
    types.forEach(type => {
        const existing = db.prepare('SELECT id FROM product_types WHERE platformId = ? AND name = ?').get(platformId, type.name);
        if (!existing) {
            db.prepare(`
        INSERT INTO product_types (
          platformId, name, displayName, description, mediaType,
          maxDuration, maxFiles, supportsThumbnail, recommendedPrice, priceRange
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(platformId, type.name, type.displayName, type.description, type.mediaType, type.maxDuration || null, type.maxFiles || 1, type.supportsThumbnail || 0, type.recommendedPrice, type.priceRange);
        }
    });
}
exports.default = db;
