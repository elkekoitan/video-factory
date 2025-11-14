import { useEffect, useState } from 'react';
import { socialProducts as socialProductsApi } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Plus, Filter, Package, TrendingUp, DollarSign, Eye } from 'lucide-react';

interface Product {
  id: number;
  title: string;
  description: string;
  platformName: string;
  platformDisplayName: string;
  platformIcon: string;
  platformColor: string;
  productTypeName: string;
  price: number;
  status: string;
  viewsCount: number;
  purchasesCount: number;
  revenue: number;
  createdAt: string;
}

const SocialProducts = () => {
  const { user } = useAuthStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [platforms, setPlatforms] = useState<any[]>([]);
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, [selectedPlatform, selectedStatus]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [productsRes, platformsRes, statsRes] = await Promise.all([
        socialProductsApi.getAll({
          platformId: selectedPlatform !== 'all' ? selectedPlatform : undefined,
          status: selectedStatus !== 'all' ? selectedStatus : undefined,
        }),
        socialProductsApi.getPlatforms(),
        socialProductsApi.getPlatformStats(),
      ]);

      setProducts(productsRes.data.products);
      setPlatforms(platformsRes.data.platforms);
      setStats(statsRes.data.stats);
    } catch (error: any) {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      await socialProductsApi.delete(id);
      toast.success('Product deleted successfully');
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete product');
    }
  };

  const handlePublish = async (id: number) => {
    try {
      await socialProductsApi.publish(id);
      toast.success('Product published successfully');
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to publish product');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published':
        return 'bg-green-100 text-green-800';
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      case 'draft':
        return 'bg-gray-100 text-gray-800';
      case 'archived':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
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
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Social Media Products</h1>
        <Link
          to="/products/create"
          className="btn-primary flex items-center space-x-2"
        >
          <Plus size={20} />
          <span>Create Product</span>
        </Link>
      </div>

      {/* Platform Stats Overview */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Total Products</span>
            <Package className="text-primary-600" size={24} />
          </div>
          <p className="text-3xl font-bold">
            {stats?.reduce((acc: number, s: any) => acc + s.totalProducts, 0) || 0}
          </p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Total Views</span>
            <Eye className="text-blue-600" size={24} />
          </div>
          <p className="text-3xl font-bold">
            {stats?.reduce((acc: number, s: any) => acc + (s.totalViews || 0), 0).toLocaleString() || 0}
          </p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Total Revenue</span>
            <DollarSign className="text-green-600" size={24} />
          </div>
          <p className="text-3xl font-bold">
            ${stats?.reduce((acc: number, s: any) => acc + (s.totalRevenue || 0), 0).toFixed(2) || '0.00'}
          </p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Platforms Used</span>
            <TrendingUp className="text-purple-600" size={24} />
          </div>
          <p className="text-3xl font-bold">
            {stats?.filter((s: any) => s.totalProducts > 0).length || 0}
          </p>
        </div>
      </div>

      {/* Platform Breakdown */}
      {stats && stats.filter((s: any) => s.totalProducts > 0).length > 0 && (
        <div className="card p-6 mb-8">
          <h2 className="text-xl font-bold mb-4">Platform Breakdown</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats
              .filter((s: any) => s.totalProducts > 0)
              .map((stat: any) => (
                <div
                  key={stat.id}
                  className="p-4 rounded-lg border-2"
                  style={{ borderColor: stat.color }}
                >
                  <div className="flex items-center space-x-2 mb-3">
                    <span className="text-2xl">{stat.icon}</span>
                    <span className="font-bold">{stat.displayName}</span>
                  </div>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Products:</span>
                      <span className="font-medium">{stat.totalProducts}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Views:</span>
                      <span className="font-medium">{stat.totalViews?.toLocaleString() || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Revenue:</span>
                      <span className="font-medium text-green-600">
                        ${(stat.totalRevenue || 0).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card p-4 mb-6">
        <div className="flex items-center space-x-4">
          <Filter size={20} className="text-gray-600" />
          <select
            value={selectedPlatform}
            onChange={(e) => setSelectedPlatform(e.target.value)}
            className="input"
          >
            <option value="all">All Platforms</option>
            {platforms.map((platform) => (
              <option key={platform.id} value={platform.id}>
                {platform.icon} {platform.displayName}
              </option>
            ))}
          </select>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="input"
          >
            <option value="all">All Status</option>
            <option value="draft">Draft</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Products List */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <Package className="mx-auto mb-4 text-gray-400" size={64} />
            <p className="text-gray-600 text-lg mb-4">No products found</p>
            <Link to="/products/create" className="btn-primary">
              Create Your First Product
            </Link>
          </div>
        ) : (
          products.map((product) => (
            <div key={product.id} className="card overflow-hidden">
              <div
                className="h-2"
                style={{ backgroundColor: product.platformColor }}
              ></div>
              <div className="p-6">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-2xl">{product.platformIcon}</span>
                    <div>
                      <p className="font-medium text-sm text-gray-600">
                        {product.platformDisplayName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {product.productTypeName}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(product.status)}`}>
                    {product.status}
                  </span>
                </div>

                <h3 className="font-bold text-lg mb-2">{product.title}</h3>
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                  {product.description || 'No description'}
                </p>

                <div className="grid grid-cols-3 gap-2 mb-4 text-sm">
                  <div className="text-center p-2 bg-gray-50 rounded">
                    <p className="text-gray-600 text-xs">Views</p>
                    <p className="font-bold">{product.viewsCount}</p>
                  </div>
                  <div className="text-center p-2 bg-gray-50 rounded">
                    <p className="text-gray-600 text-xs">Sales</p>
                    <p className="font-bold">{product.purchasesCount}</p>
                  </div>
                  <div className="text-center p-2 bg-gray-50 rounded">
                    <p className="text-gray-600 text-xs">Revenue</p>
                    <p className="font-bold text-green-600">
                      ${product.revenue.toFixed(2)}
                    </p>
                  </div>
                </div>

                {product.price && (
                  <div className="mb-4">
                    <span className="text-2xl font-bold text-primary-600">
                      ${product.price}
                    </span>
                  </div>
                )}

                <div className="flex space-x-2">
                  <Link
                    to={`/products/${product.id}`}
                    className="btn-secondary flex-1 text-center"
                  >
                    View Details
                  </Link>
                  {product.status === 'draft' && (
                    <button
                      onClick={() => handlePublish(product.id)}
                      className="btn-primary flex-1"
                    >
                      Publish
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(product.id)}
                    className="btn-secondary text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default SocialProducts;
