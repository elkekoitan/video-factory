import { useState } from 'react';
import { Lock } from 'lucide-react';
import { posts as postsApi } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

interface CreatePostProps {
  onPostCreated: (post: any) => void;
}

const CreatePost = ({ onPostCreated }: CreatePostProps) => {
  const { user } = useAuthStore();
  const [content, setContent] = useState('');
  const [isExclusive, setIsExclusive] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    try {
      setLoading(true);
      const response = await postsApi.create({
        content,
        isExclusive,
      });
      onPostCreated(response.data);
      setContent('');
      setIsExclusive(false);
      toast.success('Post created!');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  if (!user?.isCreator) {
    return null;
  }

  return (
    <div className="card p-6">
      <form onSubmit={handleSubmit}>
        <textarea
          className="w-full input resize-none"
          rows={4}
          placeholder="What's on your mind?"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />

        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isExclusive}
                onChange={(e) => setIsExclusive(e.target.checked)}
                className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
              />
              <Lock size={18} className="text-gray-600" />
              <span className="text-sm text-gray-700">Exclusive for subscribers</span>
            </label>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || !content.trim()}
          >
            {loading ? 'Posting...' : 'Post'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreatePost;
