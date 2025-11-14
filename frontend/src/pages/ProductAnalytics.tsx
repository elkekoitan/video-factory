import { useEffect, useState } from 'react';
import { analytics as analyticsApi } from '../lib/api';
import toast from 'react-hot-toast';
import {
  TrendingUp,
  DollarSign,
  Eye,
  ShoppingCart,
  Share2,
  ThumbsUp,
  BarChart3,
  PieChart,
} from 'lucide-react';

const ProductAnalytics = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30');

  useEffect(() => {
    loadAnalytics();
  }, [dateRange]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const res = await analyticsApi.getOverview();
      setData(res.data);
    } catch (error: any) {
      toast.error('Failed to load analytics');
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

  const { overallStats, topProducts, platformBreakdown, revenueTrend } = data || {};

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Product Analytics</h1>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="input"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last year</option>
        </select>
      </div>

      {/* Overall Stats */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Total Revenue</span>
            <DollarSign className="text-green-600" size={24} />
          </div>
          <p className="text-3xl font-bold">
            ${overallStats?.totalRevenue?.toFixed(2) || '0.00'}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Avg: ${overallStats?.avgRevenue?.toFixed(2) || '0.00'} per product
          </p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Total Views</span>
            <Eye className="text-blue-600" size={24} />
          </div>
          <p className="text-3xl font-bold">
            {overallStats?.totalViews?.toLocaleString() || 0}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            {overallStats?.publishedProducts || 0} published products
          </p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Total Sales</span>
            <ShoppingCart className="text-purple-600" size={24} />
          </div>
          <p className="text-3xl font-bold">
            {overallStats?.totalPurchases || 0}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Across {overallStats?.totalProducts || 0} products
          </p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Engagement</span>
            <TrendingUp className="text-orange-600" size={24} />
          </div>
          <p className="text-3xl font-bold">
            {((overallStats?.totalLikes || 0) + (overallStats?.totalShares || 0)).toLocaleString()}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            {overallStats?.totalLikes || 0} likes, {overallStats?.totalShares || 0} shares
          </p>
        </div>
      </div>

      {/* Product Status Breakdown */}
      {overallStats && (
        <div className="card p-6 mb-8">
          <h2 className="text-xl font-bold mb-4 flex items-center">
            <PieChart className="mr-2" size={24} />
            Product Status
          </h2>
          <div className="grid md:grid-cols-4 gap-4">
            <div className="p-4 bg-green-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Published</p>
              <p className="text-2xl font-bold text-green-600">
                {overallStats.publishedProducts || 0}
              </p>
            </div>
            <div className="p-4 bg-yellow-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Draft</p>
              <p className="text-2xl font-bold text-yellow-600">
                {overallStats.draftProducts || 0}
              </p>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Scheduled</p>
              <p className="text-2xl font-bold text-blue-600">
                {overallStats.scheduledProducts || 0}
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Total</p>
              <p className="text-2xl font-bold text-gray-600">
                {overallStats.totalProducts || 0}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Platform Breakdown */}
      {platformBreakdown && platformBreakdown.length > 0 && (
        <div className="card p-6 mb-8">
          <h2 className="text-xl font-bold mb-4 flex items-center">
            <BarChart3 className="mr-2" size={24} />
            Platform Performance
          </h2>
          <div className="space-y-4">
            {platformBreakdown.map((platform: any) => (
              <div
                key={platform.platformName}
                className="p-4 rounded-lg border-2"
                style={{ borderColor: platform.platformColor }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{platform.platformIcon}</span>
                    <div>
                      <p className="font-bold">{platform.platformName}</p>
                      <p className="text-sm text-gray-600">
                        {platform.productCount} products
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-green-600">
                      ${(platform.revenue || 0).toFixed(2)}
                    </p>
                    <p className="text-sm text-gray-600">revenue</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="text-center p-2 bg-gray-50 rounded">
                    <p className="text-gray-600">Views</p>
                    <p className="font-bold">
                      {platform.views?.toLocaleString() || 0}
                    </p>
                  </div>
                  <div className="text-center p-2 bg-gray-50 rounded">
                    <p className="text-gray-600">Likes</p>
                    <p className="font-bold">
                      {platform.likes?.toLocaleString() || 0}
                    </p>
                  </div>
                  <div className="text-center p-2 bg-gray-50 rounded">
                    <p className="text-gray-600">Sales</p>
                    <p className="font-bold">{platform.purchases || 0}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Revenue Trend */}
      {revenueTrend && revenueTrend.length > 0 && (
        <div className="card p-6 mb-8">
          <h2 className="text-xl font-bold mb-4">Revenue Trend (Last 30 Days)</h2>
          <div className="space-y-2">
            {revenueTrend.slice(-10).map((day: any) => (
              <div key={day.date} className="flex items-center space-x-4">
                <span className="text-sm text-gray-600 w-24">{day.date}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-8 relative overflow-hidden">
                  <div
                    className="bg-green-500 h-full rounded-full flex items-center justify-end pr-2"
                    style={{
                      width: `${Math.min(
                        100,
                        (day.revenue / Math.max(...revenueTrend.map((d: any) => d.revenue))) * 100
                      )}%`,
                    }}
                  >
                    <span className="text-white text-xs font-medium">
                      ${day.revenue.toFixed(2)}
                    </span>
                  </div>
                </div>
                <span className="text-sm text-gray-600 w-20 text-right">
                  {day.purchases} sales
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Performing Products */}
      {topProducts && topProducts.length > 0 && (
        <div className="card p-6">
          <h2 className="text-xl font-bold mb-4">Top Performing Products</h2>
          <div className="space-y-4">
            {topProducts.map((product: any, index: number) => (
              <div
                key={product.id}
                className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white font-bold">
                  #{index + 1}
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-xl">{product.platformIcon}</span>
                    <p className="font-bold">{product.title}</p>
                  </div>
                  <p className="text-sm text-gray-600">
                    {product.productTypeName} • {product.platformName}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-green-600">
                    ${product.revenue.toFixed(2)}
                  </p>
                  <p className="text-sm text-gray-600">
                    {product.viewsCount} views • {product.purchasesCount} sales
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!overallStats?.totalProducts && (
        <div className="text-center py-12">
          <BarChart3 className="mx-auto mb-4 text-gray-400" size={64} />
          <p className="text-gray-600 text-lg mb-4">No analytics data available</p>
          <p className="text-gray-500">
            Create and publish some products to see analytics
          </p>
        </div>
      )}
    </div>
  );
};

export default ProductAnalytics;
