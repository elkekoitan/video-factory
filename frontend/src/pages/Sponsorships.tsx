import { useState, useEffect } from 'react';
import api from '../lib/api';

export default function Sponsorships() {
  const [sponsorships, setSponsorships] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [newSponsorship, setNewSponsorship] = useState({
    brandName: '',
    brandEmail: '',
    dealType: 'sponsored_post',
    dealAmount: 0,
    status: 'pending'
  });

  useEffect(() => {
    loadSponsorships();
    loadStats();
  }, []);

  const loadSponsorships = async () => {
    try {
      const response = await api.get('/sponsorships');
      setSponsorships(response.data.sponsorships);
    } catch (error) {
      console.error('Failed to load sponsorships:', error);
    }
  };

  const loadStats = async () => {
    try {
      const response = await api.get('/sponsorships/stats/overview');
      setStats(response.data.stats);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const addSponsorship = async () => {
    try {
      await api.post('/sponsorships', newSponsorship);
      setShowModal(false);
      setNewSponsorship({
        brandName: '',
        brandEmail: '',
        dealType: 'sponsored_post',
        dealAmount: 0,
        status: 'pending'
      });
      loadSponsorships();
      loadStats();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to add sponsorship');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'negotiating': return 'bg-purple-100 text-purple-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">💼 Sponsorships & Deals</h1>
          <button
            onClick={() => setShowModal(true)}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600"
          >
            + Add Deal
          </button>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="text-gray-500 text-sm">Total Earnings</div>
              <div className="text-3xl font-bold text-green-600">${stats.totalEarnings.toLocaleString()}</div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="text-gray-500 text-sm">Active Deals</div>
              <div className="text-3xl font-bold">{stats.activeCount}</div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="text-gray-500 text-sm">Total Deals</div>
              <div className="text-3xl font-bold">{stats.byStatus?.reduce((sum: number, s: any) => sum + s.count, 0) || 0}</div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="text-gray-500 text-sm">Avg Deal Value</div>
              <div className="text-3xl font-bold">
                ${Math.round(stats.totalEarnings / (stats.activeCount || 1)).toLocaleString()}
              </div>
            </div>
          </div>
        )}

        {/* Sponsorships List */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold">Active Sponsorships</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-4">Brand</th>
                  <th className="text-left p-4">Type</th>
                  <th className="text-left p-4">Amount</th>
                  <th className="text-left p-4">Status</th>
                  <th className="text-left p-4">Start Date</th>
                  <th className="text-left p-4">End Date</th>
                  <th className="text-left p-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sponsorships.map((deal) => (
                  <tr key={deal.id} className="border-t hover:bg-gray-50">
                    <td className="p-4">
                      <div className="font-medium">{deal.brandName}</div>
                      {deal.brandEmail && (
                        <div className="text-sm text-gray-500">{deal.brandEmail}</div>
                      )}
                    </td>
                    <td className="p-4">
                      <span className="capitalize">{deal.dealType.replace('_', ' ')}</span>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold">${deal.dealAmount?.toLocaleString() || 0}</div>
                      <div className="text-sm text-gray-500">{deal.currency}</div>
                    </td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-sm ${getStatusColor(deal.status)}`}>
                        {deal.status}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-gray-600">
                      {deal.startDate ? new Date(deal.startDate).toLocaleDateString() : '-'}
                    </td>
                    <td className="p-4 text-sm text-gray-600">
                      {deal.endDate ? new Date(deal.endDate).toLocaleDateString() : '-'}
                    </td>
                    <td className="p-4">
                      <button className="text-blue-500 hover:text-blue-600">View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {sponsorships.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <div className="text-6xl mb-4">💼</div>
                <p>No sponsorships yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Add Sponsorship Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-8 max-w-md w-full">
              <h2 className="text-2xl font-bold mb-4">Add Sponsorship</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Brand Name</label>
                  <input
                    type="text"
                    value={newSponsorship.brandName}
                    onChange={(e) => setNewSponsorship({ ...newSponsorship, brandName: e.target.value })}
                    className="w-full p-2 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Brand Email</label>
                  <input
                    type="email"
                    value={newSponsorship.brandEmail}
                    onChange={(e) => setNewSponsorship({ ...newSponsorship, brandEmail: e.target.value })}
                    className="w-full p-2 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Deal Type</label>
                  <select
                    value={newSponsorship.dealType}
                    onChange={(e) => setNewSponsorship({ ...newSponsorship, dealType: e.target.value })}
                    className="w-full p-2 border rounded-lg"
                  >
                    <option value="sponsored_post">Sponsored Post</option>
                    <option value="brand_deal">Brand Deal</option>
                    <option value="affiliate">Affiliate</option>
                    <option value="product_placement">Product Placement</option>
                    <option value="ambassador">Brand Ambassador</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Deal Amount ($)</label>
                  <input
                    type="number"
                    value={newSponsorship.dealAmount}
                    onChange={(e) => setNewSponsorship({ ...newSponsorship, dealAmount: Number(e.target.value) })}
                    className="w-full p-2 border rounded-lg"
                  />
                </div>

                <div className="flex gap-2 mt-6">
                  <button
                    onClick={addSponsorship}
                    className="flex-1 bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600"
                  >
                    Add
                  </button>
                  <button
                    onClick={() => setShowModal(false)}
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
