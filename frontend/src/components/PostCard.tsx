import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Lock } from 'lucide-react';
import { posts as postsApi } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

interface PostCardProps {
  post: any;
}

const PostCard = ({ post }: PostCardProps) => {
  const { user } = useAuthStore();
  const [isLiked, setIsLiked] = useState(post.isLiked || false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);

  const handleLike = async () => {
    if (!user) {
      toast.error('Please login to like posts');
      return;
    }

    try {
      if (isLiked) {
        await postsApi.unlike(post.id);
        setIsLiked(false);
        setLikesCount(likesCount - 1);
      } else {
        await postsApi.like(post.id);
        setIsLiked(true);
        setLikesCount(likesCount + 1);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to like post');
    }
  };

  return (
    <div className="card p-6">
      <div className="flex items-center space-x-3 mb-4">
        <Link to={`/profile/${post.username}`}>
          <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white font-bold">
            {post.displayName[0].toUpperCase()}
          </div>
        </Link>
        <div className="flex-1">
          <Link to={`/profile/${post.username}`} className="font-bold hover:underline">
            {post.displayName}
          </Link>
          <p className="text-sm text-gray-500">@{post.username}</p>
        </div>
        {post.isExclusive && (
          <div className="flex items-center space-x-1 text-yellow-600 bg-yellow-50 px-3 py-1 rounded-full">
            <Lock size={16} />
            <span className="text-sm font-medium">Exclusive</span>
          </div>
        )}
      </div>

      <p className="text-gray-900 mb-4 whitespace-pre-wrap">{post.content}</p>

      {post.mediaUrl && (
        <div className="mb-4 rounded-lg overflow-hidden">
          {post.mediaType === 'image' ? (
            <img src={post.mediaUrl} alt="Post content" className="w-full" />
          ) : (
            <video src={post.mediaUrl} controls className="w-full" />
          )}
        </div>
      )}

      <div className="flex items-center space-x-6 pt-4 border-t border-gray-200">
        <button
          onClick={handleLike}
          className={`flex items-center space-x-2 transition-colors ${
            isLiked ? 'text-red-600' : 'text-gray-600 hover:text-red-600'
          }`}
        >
          <Heart size={20} fill={isLiked ? 'currentColor' : 'none'} />
          <span>{likesCount}</span>
        </button>

        <Link
          to={`/posts/${post.id}`}
          className="flex items-center space-x-2 text-gray-600 hover:text-primary-600 transition-colors"
        >
          <MessageCircle size={20} />
          <span>{post.commentsCount}</span>
        </Link>
      </div>
    </div>
  );
};

export default PostCard;
