"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isSubscriptionActive = exports.calculateSubscriptionEndDate = exports.formatUser = exports.generateToken = exports.comparePassword = exports.hashPassword = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const hashPassword = async (password) => {
    return bcryptjs_1.default.hash(password, 10);
};
exports.hashPassword = hashPassword;
const comparePassword = async (password, hash) => {
    return bcryptjs_1.default.compare(password, hash);
};
exports.comparePassword = comparePassword;
const generateToken = (userId) => {
    return jsonwebtoken_1.default.sign({ userId }, process.env.JWT_SECRET || 'fallback-secret', {
        expiresIn: '30d'
    });
};
exports.generateToken = generateToken;
const formatUser = (user) => {
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
};
exports.formatUser = formatUser;
const calculateSubscriptionEndDate = (months = 1) => {
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + months);
    return endDate.toISOString();
};
exports.calculateSubscriptionEndDate = calculateSubscriptionEndDate;
const isSubscriptionActive = (endDate) => {
    return new Date(endDate) > new Date();
};
exports.isSubscriptionActive = isSubscriptionActive;
