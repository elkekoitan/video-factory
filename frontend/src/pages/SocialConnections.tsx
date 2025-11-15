import { useState, useEffect } from 'react';
import api from '../lib/api';

const platforms = [
  { value: 'instagram', label: 'Instagram', icon: '📸', color: 'bg-pink-500' },
  { value: 'youtube', label: 'YouTube', icon: '▶️', color: 'bg-red-500' },
  { value: 'tiktok', label: 'TikTok', icon: '🎵', color: 'bg-black' },
  { value: 'twitter', label: 'Twitter', icon: '🐦', color: 'bg-blue-400' },
  { value: 'facebook', label: 'Facebook', icon: '👥', color: 'bg-blue-600' },
  { value: 'linkedin', label: 'LinkedIn', icon: '💼', color: 'bg-blue-700' },
  { value: 'twitch', label: 'Twitch', icon: '🎮', color: 'bg-purple-600' },
];

export default function SocialConnections() {
  const [connections, setConnections] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newConnection, setNewConnection] = useState({
    platform: 'instagram',
    platformUsername: '',
    followerCount: 0
  });

  useEffect(() => {
    loadConnections();
    loadStats();
  }, []);

  const loadConnections = async () => {
    try {
      const response = await api.get('/social-connections');
      setConnections(response.data.connections);
    } catch (error) {
      console.error('Failed to load connections:', error);
    }
  };

  const loadStats = async () => {
    try {
      const response = await api.get('/social-connections/stats');
      setStats(response.data.stats);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const addConnection = async () => {
    try {
      await api.post('/social-connections', newConnection);
      setShowAddModal(false);
      setNewConnection({ platform: 'instagram', platformUsername: '', followerCount: 0 });
      loadConnections();
      loadStats();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to add connection');
    }
  };

  const syncConnection = async (id: number) => {
    try {
      await api.post(`/social-connections/${id}/sync`);
      loadConnections();
      loadStats();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to sync connection');
    }
  };

  const deleteConnection = async (id: number) => {
    if (!confirm('Are you sure you want to remove this connection?')) return;

    try {
      await api.delete(`/social-connections/${id}`);
      loadConnections();
      loadStats();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to delete connection');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">🔗 Social Media Connections</h1>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600"
          >
            + Add Connection
          </button>
        </div>

        {/* Stats Overview */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="text-gray-500 text-sm">Total Connections</div>
              <div className="text-3xl font-bold">{stats.totalConnections}</div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="text-gray-500 text-sm">Active</div>
              <div className="text-3xl font-bold text-green-500">{stats.activeConnections}</div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="text-gray-500 text-sm">Total Followers</div>
              <div className="text-3xl font-bold">{stats.totalFollowers.toLocaleString()}</div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="text-gray-500 text-sm">Avg Engagement</div>
              <div className="text-3xl font-bold">{stats.averageEngagement}%</div>
            </div>
          </div>
        )}

        {/* Connections Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {connections.map((conn) => {
            const platform = platforms.find(p => p.value === conn.platform);
            return (
              <div key={conn.id} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`${platform?.color} text-white w-12 h-12 rounded-lg flex items-center justify-center text-2xl`}>
                      {platform?.icon}
                    </div>
                    <div>
                      <div className="font-semibold">{platform?.label}</div>
                      <div className="text-sm text-gray-500">@{conn.platformUsername}</div>
                    </div>
                  </div>
                  <div className={`w-3 h-3 rounded-full ${conn.isActive ? 'bg-green-500' : 'bg-gray-300'}`} />
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Followers</span>
                    <span className="font-semibold">{conn.followerCount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Engagement</span>
                    <span className="font-semibold">{conn.engagementRate}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Last Synced</span>
                    <span className="text-gray-500 text-xs">
                      {conn.lastSyncedAt ? new Date(conn.lastSyncedAt).toLocaleDateString() : 'Never'}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => syncConnection(conn.id)}
                    className="flex-1 bg-blue-500 text-white py-2 rounded-lg text-sm hover:bg-blue-600"
                  >
                    🔄 Sync
                  </button>
                  <button
                    onClick={() => deleteConnection(conn.id)}
                    className="px-4 bg-red-500 text-white py-2 rounded-lg text-sm hover:bg-red-600"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            );
          })}

          {/* Add New Card */}
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg p-6 hover:border-blue-500 hover:bg-blue-50 transition flex items-center justify-center min-h-[200px]"
          >
            <div className="text-center">
              <div className="text-4xl mb-2">➕</div>
              <div className="font-medium text-gray-600">Add Connection</div>
            </div>
          </button>
        </div>

        {/* Add Connection Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-8 max-w-md w-full">
              <h2 className="text-2xl font-bold mb-4">Add Social Connection</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Platform</label>
                  <select
                    value={newConnection.platform}
                    onChange={(e) => setNewConnection({ ...newConnection, platform: e.target.value })}
                    className="w-full p-2 border rounded-lg"
                  >
                    {platforms.map(p => (
                      <option key={p.value} value={p.value}>{p.icon} {p.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Username</label>
                  <input
                    type="text"
                    value={newConnection.platformUsername}
                    onChange={(e) => setNewConnection({ ...newConnection, platformUsername: e.target.value })}
                    placeholder="@username"
                    className="w-full p-2 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Follower Count</label>
                  <input
                    type="number"
                    value={newConnection.followerCount}
                    onChange={(e) => setNewConnection({ ...newConnection, followerCount: Number(e.target.value) })}
                    className="w-full p-2 border rounded-lg"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={addConnection}
                    className="flex-1 bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600"
                  >
                    Add
                  </button>
                  <button
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 bg-gray-200 py-2 rounded-lg hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
