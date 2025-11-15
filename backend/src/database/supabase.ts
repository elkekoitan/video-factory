import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

// Create Supabase client with service role key for backend operations
export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Database helper functions
export const db = {
  // Users
  async getUser(id: string) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },

  async getUserByUsername(username: string) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async getUserByEmail(email: string) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async createUser(userData: {
    username: string;
    email: string;
    password: string;
    display_name: string;
  }) {
    const { data, error } = await supabase
      .from('users')
      .insert([userData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateUser(id: string, updates: any) {
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Posts
  async getPosts(filters: any = {}) {
    let query = supabase
      .from('posts')
      .select('*, users!posts_user_id_fkey(id, username, display_name, avatar, is_verified)')
      .order('created_at', { ascending: false });

    if (filters.userId) {
      query = query.eq('user_id', filters.userId);
    }

    if (filters.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  async getPost(id: string) {
    const { data, error } = await supabase
      .from('posts')
      .select('*, users!posts_user_id_fkey(id, username, display_name, avatar, is_verified)')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },

  async createPost(postData: any) {
    const { data, error } = await supabase
      .from('posts')
      .insert([postData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Subscriptions
  async getSubscription(subscriberId: string, creatorId: string) {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('subscriber_id', subscriberId)
      .eq('creator_id', creatorId)
      .eq('is_active', true)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async getUserSubscriptions(userId: string) {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*, users!subscriptions_creator_id_fkey(id, username, display_name, avatar)')
      .eq('subscriber_id', userId)
      .eq('is_active', true);

    if (error) throw error;
    return data;
  },

  async getCreatorSubscribers(creatorId: string) {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*, users!subscriptions_subscriber_id_fkey(id, username, display_name, avatar)')
      .eq('creator_id', creatorId)
      .eq('is_active', true);

    if (error) throw error;
    return data;
  },

  async createSubscription(subscriptionData: any) {
    const { data, error } = await supabase
      .from('subscriptions')
      .insert([subscriptionData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateSubscription(id: string, updates: any) {
    const { data, error } = await supabase
      .from('subscriptions')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Tips
  async getTips(filters: any = {}) {
    let query = supabase.from('tips').select('*');

    if (filters.toUserId) {
      query = query.eq('to_user_id', filters.toUserId);
    }

    if (filters.fromUserId) {
      query = query.eq('from_user_id', filters.fromUserId);
    }

    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  async createTip(tipData: any) {
    const { data, error } = await supabase
      .from('tips')
      .insert([tipData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateTip(id: string, updates: any) {
    const { data, error } = await supabase
      .from('tips')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Likes
  async getLike(postId: string, userId: string) {
    const { data, error } = await supabase
      .from('likes')
      .select('*')
      .eq('post_id', postId)
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async createLike(postId: string, userId: string) {
    const { data, error } = await supabase
      .from('likes')
      .insert([{ post_id: postId, user_id: userId }])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteLike(postId: string, userId: string) {
    const { error } = await supabase
      .from('likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);

    if (error) throw error;
  },

  // Follows
  async getFollow(followerId: string, followingId: string) {
    const { data, error } = await supabase
      .from('follows')
      .select('*')
      .eq('follower_id', followerId)
      .eq('following_id', followingId)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async createFollow(followerId: string, followingId: string) {
    const { data, error } = await supabase
      .from('follows')
      .insert([{ follower_id: followerId, following_id: followingId }])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteFollow(followerId: string, followingId: string) {
    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', followerId)
      .eq('following_id', followingId);

    if (error) throw error;
  },

  // Comments
  async getComments(postId: string) {
    const { data, error } = await supabase
      .from('comments')
      .select('*, users!comments_user_id_fkey(id, username, display_name, avatar)')
      .eq('post_id', postId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data;
  },

  async createComment(commentData: any) {
    const { data, error } = await supabase
      .from('comments')
      .insert([commentData])
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};

export default supabase;
