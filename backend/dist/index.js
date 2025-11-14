"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const db_1 = require("./database/db");
// Import routes
const auth_1 = __importDefault(require("./routes/auth"));
const users_1 = __importDefault(require("./routes/users"));
const posts_1 = __importDefault(require("./routes/posts"));
const subscriptions_1 = __importDefault(require("./routes/subscriptions"));
const tips_1 = __importDefault(require("./routes/tips"));
const socialProducts_1 = __importDefault(require("./routes/socialProducts"));
const productAnalytics_1 = __importDefault(require("./routes/productAnalytics"));
// Load environment variables
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
// Initialize database
(0, db_1.initializeDatabase)();
// Middleware
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
}));
app.use((0, morgan_1.default)('dev'));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
// Static files for uploads
app.use('/uploads', express_1.default.static(path_1.default.join(__dirname, '../uploads')));
// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'InfluenceHub API is running' });
});
// API Routes
app.use('/api/auth', auth_1.default);
app.use('/api/users', users_1.default);
app.use('/api/posts', posts_1.default);
app.use('/api/subscriptions', subscriptions_1.default);
app.use('/api/tips', tips_1.default);
app.use('/api/social', socialProducts_1.default);
app.use('/api/analytics', productAnalytics_1.default);
// Error handling
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        error: err.message || 'Internal server error'
    });
});
// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});
// Start server
app.listen(PORT, () => {
    console.log(`
  🚀 InfluenceHub API Server is running!

  📍 URL: http://localhost:${PORT}
  🏥 Health: http://localhost:${PORT}/health
  📚 API: http://localhost:${PORT}/api

  Environment: ${process.env.NODE_ENV || 'development'}
  `);
});
exports.default = app;
