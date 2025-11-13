import { useEffect, useState } from 'react';
import { subscriptions as subscriptionsApi, tips as tipsApi } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import { DollarSign, Users, TrendingUp, Gift } from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuthStore();
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [receivedTips, setReceivedTips] = useState<any[]>([]);
  const [totalTips, setTotalTips] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [subsRes, tipsRes] = await Promise.all([
        subscriptionsApi.getSubscribers(),
        tipsApi.getReceived(),
      ]);

      setSubscribers(subsRes.data);
      setReceivedTips(tipsRes.data.tips);
      setTotalTips(tipsRes.data.total);
    } catch (error: any) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Dashboard</h1>

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Total Earnings</span>
            <DollarSign className="text-green-600" size={24} />
          </div>
          <p className="text-3xl font-bold">${user?.totalEarnings?.toFixed(2) || '0.00'}</p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Subscribers</span>
            <Users className="text-primary-600" size={24} />
          </div>
          <p className="text-3xl font-bold">{subscribers.length}</p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Followers</span>
            <TrendingUp className="text-blue-600" size={24} />
          </div>
          <p className="text-3xl font-bold">{user?.followersCount || 0}</p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Tips Received</span>
            <Gift className="text-yellow-600" size={24} />
          </div>
          <p className="text-3xl font-bold">${totalTips.toFixed(2)}</p>
        </div>
      </div>

      {/* Subscribers */}
      <div className="card p-6 mb-8">
        <h2 className="text-xl font-bold mb-4">Recent Subscribers</h2>
        {subscribers.length === 0 ? (
          <p className="text-gray-600">No subscribers yet</p>
        ) : (
          <div className="space-y-4">
            {subscribers.slice(0, 5).map((sub) => (
              <div key={sub.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white font-bold">
                    {sub.subscriberName[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium">{sub.subscriberName}</p>
                    <p className="text-sm text-gray-600">@{sub.subscriberUsername}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-primary-600">${sub.price}/mo</p>
                  <p className="text-sm text-gray-600 capitalize">{sub.tier} tier</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tips */}
      <div className="card p-6">
        <h2 className="text-xl font-bold mb-4">Recent Tips</h2>
        {receivedTips.length === 0 ? (
          <p className="text-gray-600">No tips received yet</p>
        ) : (
          <div className="space-y-4">
            {receivedTips.slice(0, 10).map((tip) => (
              <div key={tip.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center text-white font-bold">
                    {tip.fromDisplayName[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium">{tip.fromDisplayName}</p>
                    {tip.message && (
                      <p className="text-sm text-gray-600">{tip.message}</p>
                    )}
                  </div>
                </div>
                <p className="font-bold text-green-600">${tip.amount}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
