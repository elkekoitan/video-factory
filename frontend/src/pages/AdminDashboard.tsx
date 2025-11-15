import { useState, useEffect } from 'react';
import api from '../lib/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);

  useEffect(() => {
    loadStats();
    loadUsers();
    loadAnalytics();
  }, []);

  const loadStats = async () => {
    try {
      const response = await api.get('/admin/stats/platform');
      setStats(response.data.stats);
    } catch (error: any) {
      if (error.response?.status === 403) {
        alert('Admin access required');
      }
    }
  };

  const loadUsers = async () => {
    try {
      const response = await api.get('/admin/users?limit=10');
      setUsers(response.data.users);
    } catch (error) {
      console.error('Failed to load users:', error);
    }
  };

  const loadAnalytics = async () => {
    try {
      const response = await api.get('/admin/analytics/content');
      setAnalytics(response.data.analytics);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="text-3xl font-bold mb-8">👑 Admin Dashboard</h1>

        {/* Platform Stats */}
        {stats && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-gray-500 text-sm">Total Users</div>
                <div className="text-3xl font-bold">{stats.users.total}</div>
                <div className="text-sm text-green-600">+{stats.users.newLastWeek} this week</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-gray-500 text-sm">Creators</div>
                <div className="text-3xl font-bold">{stats.users.creators}</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-gray-500 text-sm">Total Content</div>
                <div className="text-3xl font-bold">{stats.content.totalGeneratedContent}</div>
                <div className="text-sm text-green-600">+{stats.content.newLastWeek} this week</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-gray-500 text-sm">Total Revenue</div>
                <div className="text-3xl font-bold">${stats.sponsorships.totalValue.toLocaleString()}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-gray-500 text-sm">Social Connections</div>
                <div className="text-3xl font-bold">{stats.socialConnections}</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-gray-500 text-sm">Sponsorships</div>
                <div className="text-3xl font-bold">{stats.sponsorships.total}</div>
              </div>
            </div>
          </>
        )}

        {/* Recent Users */}
        <div className="bg-white rounded-lg shadow-md mb-8">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold">Recent Users</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-4">Username</th>
                  <th className="text-left p-4">Email</th>
                  <th className="text-left p-4">Type</th>
                  <th className="text-left p-4">Joined</th>
                  <th className="text-left p-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-t hover:bg-gray-50">
                    <td className="p-4 font-medium">{user.username}</td>
                    <td className="p-4 text-sm text-gray-600">{user.email}</td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-sm ${
                        user.isCreator ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {user.isCreator ? 'Creator' : 'User'}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-gray-600">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4">
                      {user.isVerified && (
                        <span className="text-blue-500">✓ Verified</span>
                      )}
                      {user.isAdmin && (
                        <span className="text-red-500 ml-2">👑 Admin</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Content Analytics */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Content by Platform</h2>
              <div className="space-y-3">
                {analytics.byPlatform?.map((item: any, i: number) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="capitalize">{item.platform}</span>
                    <div className="text-right">
                      <div className="font-semibold">{item.count}</div>
                      <div className="text-sm text-gray-500">{item.avgEngagement?.toFixed(2)}% engagement</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Content Status</h2>
              <div className="space-y-3">
                {analytics.byStatus?.map((item: any, i: number) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="capitalize">{item.status}</span>
                    <span className="font-semibold">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
