import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { posts as postsApi } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import PostCard from '../components/PostCard';
import CreatePost from '../components/CreatePost';
import toast from 'react-hot-toast';

const Home = () => {
  const { isAuthenticated } = useAuthStore();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPosts();
  }, [isAuthenticated]);

  const loadPosts = async () => {
    try {
      setLoading(true);
      const response = isAuthenticated
        ? await postsApi.getFeed()
        : await postsApi.getExplore();
      setPosts(response.data);
    } catch (error) {
      toast.error('Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  const handlePostCreated = (newPost: any) => {
    setPosts([newPost, ...posts]);
  };

  if (!isAuthenticated) {
    return (
      <div className="text-center py-16">
        <h1 className="text-5xl font-bold mb-6">Welcome to InfluenceHub</h1>
        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
          The modern platform for content creators and their fans. Create exclusive content,
          build your community, and monetize your influence.
        </p>

        <div className="flex justify-center space-x-4 mb-16">
          <Link to="/register" className="btn btn-primary text-lg px-8 py-3">
            Get Started
          </Link>
          <Link to="/explore" className="btn btn-secondary text-lg px-8 py-3">
            Explore Creators
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto mt-16">
          <div className="card p-6">
            <div className="text-4xl mb-4">💰</div>
            <h3 className="text-xl font-bold mb-2">Monetize Your Content</h3>
            <p className="text-gray-600">
              Set up subscriptions, receive tips, and sell exclusive content
            </p>
          </div>
          <div className="card p-6">
            <div className="text-4xl mb-4">🎨</div>
            <h3 className="text-xl font-bold mb-2">Create Freely</h3>
            <p className="text-gray-600">
              Share photos, videos, and exclusive content with your community
            </p>
          </div>
          <div className="card p-6">
            <div className="text-4xl mb-4">📈</div>
            <h3 className="text-xl font-bold mb-2">Grow Your Audience</h3>
            <p className="text-gray-600">
              Connect with fans and build a loyal following
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <CreatePost onPostCreated={handlePostCreated} />

      <div className="mt-8 space-y-6">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          </div>
        ) : posts.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-gray-600">No posts yet. Follow some creators to see their content!</p>
            <Link to="/explore" className="btn btn-primary mt-4">
              Explore Creators
            </Link>
          </div>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </div>
  );
};

export default Home;
