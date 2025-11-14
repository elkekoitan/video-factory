export interface User {
  id: number;
  username: string;
  email: string;
  password: string;
  displayName: string;
  bio?: string;
  avatar?: string;
  coverImage?: string;
  isCreator: boolean;
  isVerified: boolean;
  subscriptionPrice?: number;
  createdAt: string;
}

export interface Post {
  id: number;
  userId: number;
  content: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  isExclusive: boolean;
  price?: number;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
}

export interface Subscription {
  id: number;
  subscriberId: number;
  creatorId: number;
  tier: 'bronze' | 'silver' | 'gold';
  price: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface Comment {
  id: number;
  postId: number;
  userId: number;
  content: string;
  createdAt: string;
}

export interface Like {
  id: number;
  postId: number;
  userId: number;
  createdAt: string;
}

export interface Follow {
  id: number;
  followerId: number;
  followingId: number;
  createdAt: string;
}

export interface Tip {
  id: number;
  fromUserId: number;
  toUserId: number;
  amount: number;
  message?: string;
  createdAt: string;
}

export interface SocialPlatform {
  id: number;
  name: string;
  displayName: string;
  icon?: string;
  color?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export interface ProductType {
  id: number;
  platformId: number;
  name: string;
  displayName: string;
  description?: string;
  mediaType: 'image' | 'video' | 'audio' | 'text' | 'mixed';
  maxDuration?: number;
  maxFiles: number;
  supportsThumbnail: boolean;
  supportsScheduling: boolean;
  recommendedPrice?: number;
  priceRange?: string;
  isActive: boolean;
  metadata?: string;
  createdAt: string;
}

export interface SocialProduct {
  id: number;
  userId: number;
  platformId: number;
  productTypeId: number;
  title: string;
  description?: string;
  mediaUrls?: string;
  thumbnailUrl?: string;
  price?: number;
  isPremium: boolean;
  isExclusive: boolean;
  scheduledFor?: string;
  publishedAt?: string;
  status: 'draft' | 'scheduled' | 'published' | 'archived';
  viewsCount: number;
  likesCount: number;
  sharesCount: number;
  commentsCount: number;
  purchasesCount: number;
  revenue: number;
  tags?: string;
  metadata?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductAnalytics {
  id: number;
  productId: number;
  date: string;
  views: number;
  uniqueViews: number;
  likes: number;
  shares: number;
  comments: number;
  purchases: number;
  revenue: number;
  avgWatchTime?: number;
  completionRate?: number;
  clickThroughRate?: number;
  conversionRate?: number;
  demographics?: string;
  trafficSources?: string;
  createdAt: string;
}

export interface CrossPlatformSchedule {
  id: number;
  userId: number;
  title: string;
  content: string;
  mediaUrls?: string;
  scheduledFor: string;
  platforms: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdProductIds?: string;
  createdAt: string;
}

export interface PlatformConnection {
  id: number;
  userId: number;
  platformId: number;
  platformUsername?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
  isActive: boolean;
  lastSyncAt?: string;
  metadata?: string;
  createdAt: string;
}

export interface ProductPurchase {
  id: number;
  productId: number;
  userId: number;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'refunded';
  transactionId?: string;
  createdAt: string;
}

export interface ProductReview {
  id: number;
  productId: number;
  userId: number;
  rating: number;
  comment?: string;
  createdAt: string;
}
