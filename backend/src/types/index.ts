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

export interface AuthRequest extends Express.Request {
  userId?: number;
}
