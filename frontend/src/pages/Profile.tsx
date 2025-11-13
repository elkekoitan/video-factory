import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { users as usersApi, posts as postsApi, subscriptions as subscriptionsApi, tips as tipsApi } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import PostCard from '../components/PostCard';
import toast from 'react-hot-toast';
import { DollarSign, Users, FileText, Award } from 'lucide-react';

const Profile = () => {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser } = useAuthStore();
  const [user, setUser] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [showSubscribeModal, setShowSubscribeModal] = useState(false);
  const [showTipModal, setShowTipModal] = useState(false);
  const [tipAmount, setTipAmount] = useState('');
  const [tipMessage, setTipMessage] = useState('');

  useEffect(() => {
    if (username) {
      loadProfile();
    }
  }, [username]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const [userRes, postsRes] = await Promise.all([
        usersApi.getByUsername(username!),
        postsApi.getByUser(username!),
      ]);

      setUser(userRes.data);
      setPosts(postsRes.data);
      setIsFollowing(userRes.data.isFollowing);

      // Check subscription status
      if (currentUser && userRes.data.isCreator) {
        const subRes = await subscriptionsApi.checkStatus(username!);
        setIsSubscribed(subRes.data.isSubscribed);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async () => {
    try {
      if (isFollowing) {
        await usersApi.unfollow(username!);
        setIsFollowing(false);
        toast.success('Unfollowed');
      } else {
        await usersApi.follow(username!);
        setIsFollowing(true);
        toast.success('Following');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to follow');
    }
  };

  const handleSubscribe = async (tier: string) => {
    try {
      await subscriptionsApi.subscribe({
        creatorUsername: username,
        tier,
      });
      setIsSubscribed(true);
      setShowSubscribeModal(false);
      toast.success('Subscribed successfully!');
      loadProfile();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to subscribe');
    }
  };

  const handleSendTip = async () => {
    try {
      await tipsApi.send({
        toUsername: username,
        amount: parseFloat(tipAmount),
        message: tipMessage,
      });
      setShowTipModal(false);
      setTipAmount('');
      setTipMessage('');
      toast.success('Tip sent successfully!');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to send tip');
    }
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
      </div>
    );
  }

  if (!user) {
    return <div className="text-center py-8">User not found</div>;
  }

  const isOwnProfile = currentUser?.id === user.id;

  return (
    <div>
      {/* Profile Header */}
      <div className="card p-8 mb-8">
        <div className="flex items-start space-x-6">
          <div className="w-24 h-24 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white text-4xl font-bold">
            {user.displayName[0].toUpperCase()}
          </div>

          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-2">
              <h1 className="text-3xl font-bold">{user.displayName}</h1>
              {user.isVerified && (
                <Award className="text-primary-600" size={24} />
              )}
            </div>
            <p className="text-gray-600 mb-4">@{user.username}</p>

            {user.bio && <p className="text-gray-700 mb-4">{user.bio}</p>}

            <div className="flex items-center space-x-6 text-sm text-gray-600 mb-4">
              <div className="flex items-center space-x-2">
                <Users size={16} />
                <span><strong>{user.stats?.followers || 0}</strong> followers</span>
              </div>
              <div className="flex items-center space-x-2">
                <Users size={16} />
                <span><strong>{user.stats?.following || 0}</strong> following</span>
              </div>
              <div className="flex items-center space-x-2">
                <FileText size={16} />
                <span><strong>{user.stats?.posts || 0}</strong> posts</span>
              </div>
            </div>

            {!isOwnProfile && currentUser && (
              <div className="flex space-x-3">
                <button
                  onClick={handleFollow}
                  className={`btn ${isFollowing ? 'btn-secondary' : 'btn-primary'}`}
                >
                  {isFollowing ? 'Unfollow' : 'Follow'}
                </button>

                {user.isCreator && !isSubscribed && (
                  <button
                    onClick={() => setShowSubscribeModal(true)}
                    className="btn btn-primary"
                  >
                    Subscribe ${user.subscriptionPrice || 9.99}/mo
                  </button>
                )}

                {user.isCreator && isSubscribed && (
                  <div className="px-4 py-2 bg-green-100 text-green-700 rounded-lg font-medium">
                    Subscribed ✓
                  </div>
                )}

                <button
                  onClick={() => setShowTipModal(true)}
                  className="btn btn-secondary flex items-center space-x-2"
                >
                  <DollarSign size={18} />
                  <span>Send Tip</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Posts */}
      <div className="max-w-2xl mx-auto space-y-6">
        {posts.length === 0 ? (
          <div className="card p-8 text-center text-gray-600">
            No posts yet
          </div>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </div>

      {/* Subscribe Modal */}
      {showSubscribeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="card p-8 max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold mb-6">Subscribe to {user.displayName}</h2>

            <div className="space-y-4">
              {['bronze', 'silver', 'gold'].map((tier) => (
                <button
                  key={tier}
                  onClick={() => handleSubscribe(tier)}
                  className="w-full card p-6 hover:shadow-md transition-shadow text-left"
                >
                  <h3 className="text-xl font-bold capitalize mb-2">{tier} Tier</h3>
                  <p className="text-2xl font-bold text-primary-600">
                    ${(user.subscriptionPrice || 9.99) * (tier === 'bronze' ? 1 : tier === 'silver' ? 2 : 3)}/mo
                  </p>
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowSubscribeModal(false)}
              className="w-full btn btn-secondary mt-4"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Tip Modal */}
      {showTipModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="card p-8 max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold mb-6">Send Tip to {user.displayName}</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount ($)
                </label>
                <input
                  type="number"
                  className="input"
                  value={tipAmount}
                  onChange={(e) => setTipAmount(e.target.value)}
                  min="1"
                  step="0.01"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message (optional)
                </label>
                <textarea
                  className="input resize-none"
                  rows={3}
                  value={tipMessage}
                  onChange={(e) => setTipMessage(e.target.value)}
                />
              </div>

              <button
                onClick={handleSendTip}
                className="w-full btn btn-primary"
                disabled={!tipAmount || parseFloat(tipAmount) <= 0}
              >
                Send ${tipAmount || '0'}
              </button>

              <button
                onClick={() => setShowTipModal(false)}
                className="w-full btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
