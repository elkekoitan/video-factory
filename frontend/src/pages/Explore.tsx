import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { posts as postsApi, users as usersApi } from '../lib/api';
import PostCard from '../components/PostCard';
import toast from 'react-hot-toast';
import { Search, TrendingUp } from 'lucide-react';

const Explore = () => {
  const [posts, setPosts] = useState<any[]>([]);
  const [creators, setCreators] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'posts' | 'creators'>('posts');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [postsRes, creatorsRes] = await Promise.all([
        postsApi.getExplore(),
        usersApi.search('', 'creators'),
      ]);
      setPosts(postsRes.data);
      setCreators(creatorsRes.data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    try {
      const response = await usersApi.search(searchQuery, activeTab === 'creators' ? 'creators' : undefined);
      if (activeTab === 'creators') {
        setCreators(response.data);
      }
    } catch (error) {
      toast.error('Search failed');
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-4 flex items-center">
          <TrendingUp className="mr-2" />
          Explore
        </h1>

        <form onSubmit={handleSearch} className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search creators..."
            className="input pl-12"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </form>
      </div>

      <div className="flex space-x-4 mb-6 border-b border-gray-200">
        <button
          className={`pb-2 px-4 font-medium transition-colors ${
            activeTab === 'posts'
              ? 'text-primary-600 border-b-2 border-primary-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
          onClick={() => setActiveTab('posts')}
        >
          Posts
        </button>
        <button
          className={`pb-2 px-4 font-medium transition-colors ${
            activeTab === 'creators'
              ? 'text-primary-600 border-b-2 border-primary-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
          onClick={() => setActiveTab('creators')}
        >
          Creators
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
        </div>
      ) : activeTab === 'posts' ? (
        <div className="max-w-2xl mx-auto space-y-6">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {creators.map((creator) => (
            <Link
              key={creator.id}
              to={`/profile/${creator.username}`}
              className="card p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                  {creator.displayName[0].toUpperCase()}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg">{creator.displayName}</h3>
                  <p className="text-gray-600">@{creator.username}</p>
                  <p className="text-sm text-gray-500 mt-1">
                    {creator.followersCount} followers
                  </p>
                </div>
              </div>
              {creator.bio && (
                <p className="mt-4 text-gray-600 line-clamp-2">{creator.bio}</p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Explore;
