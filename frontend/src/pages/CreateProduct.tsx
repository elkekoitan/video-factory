import { useEffect, useState } from 'react';
import { socialProducts as socialProductsApi } from '../lib/api';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Save, Send, Sparkles } from 'lucide-react';

const CreateProduct = () => {
  const navigate = useNavigate();
  const [platforms, setPlatforms] = useState<any[]>([]);
  const [productTypes, setProductTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    platformId: '',
    productTypeId: '',
    title: '',
    description: '',
    price: '',
    isPremium: false,
    isExclusive: false,
    tags: '',
    scheduledFor: '',
  });

  const [selectedPlatform, setSelectedPlatform] = useState<any>(null);
  const [selectedProductType, setSelectedProductType] = useState<any>(null);

  useEffect(() => {
    loadPlatforms();
  }, []);

  useEffect(() => {
    if (formData.platformId) {
      loadProductTypes(Number(formData.platformId));
    }
  }, [formData.platformId]);

  const loadPlatforms = async () => {
    try {
      const res = await socialProductsApi.getPlatforms();
      setPlatforms(res.data.platforms);
    } catch (error: any) {
      toast.error('Failed to load platforms');
    }
  };

  const loadProductTypes = async (platformId: number) => {
    try {
      const res = await socialProductsApi.getProductTypes(platformId);
      setProductTypes(res.data.types);
      const platform = platforms.find((p) => p.id === platformId);
      setSelectedPlatform(platform);
    } catch (error: any) {
      toast.error('Failed to load product types');
    }
  };

  const handlePlatformSelect = (platformId: string) => {
    setFormData({
      ...formData,
      platformId,
      productTypeId: '',
    });
    setSelectedProductType(null);
  };

  const handleProductTypeSelect = (productTypeId: string) => {
    const type = productTypes.find((t) => t.id === Number(productTypeId));
    setSelectedProductType(type);
    setFormData({
      ...formData,
      productTypeId,
      price: type?.recommendedPrice || '',
    });
  };

  const handleSubmit = async (status: 'draft' | 'published') => {
    try {
      if (!formData.platformId || !formData.productTypeId || !formData.title) {
        toast.error('Please fill in all required fields');
        return;
      }

      setLoading(true);

      const productData = {
        platformId: Number(formData.platformId),
        productTypeId: Number(formData.productTypeId),
        title: formData.title,
        description: formData.description,
        price: formData.price ? parseFloat(formData.price) : null,
        isPremium: formData.isPremium,
        isExclusive: formData.isExclusive,
        tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()) : [],
        scheduledFor: formData.scheduledFor || null,
      };

      const res = await socialProductsApi.create(productData);

      if (status === 'published') {
        await socialProductsApi.publish(res.data.product.id);
      }

      toast.success(
        status === 'published'
          ? 'Product published successfully!'
          : 'Product saved as draft!'
      );
      navigate('/products');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <button
          onClick={() => navigate('/products')}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft size={20} />
          <span>Back to Products</span>
        </button>
        <h1 className="text-3xl font-bold">Create New Product</h1>
        <p className="text-gray-600 mt-2">
          Create content products for your social media platforms
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-center mb-8">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                step >= s
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              {s}
            </div>
            {s < 3 && (
              <div
                className={`w-20 h-1 ${
                  step > s ? 'bg-primary-600' : 'bg-gray-200'
                }`}
              ></div>
            )}
          </div>
        ))}
      </div>

      {/* Step 1: Platform Selection */}
      {step === 1 && (
        <div className="card p-8">
          <h2 className="text-2xl font-bold mb-6">Select Platform</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {platforms.map((platform) => (
              <button
                key={platform.id}
                onClick={() => {
                  handlePlatformSelect(platform.id.toString());
                  setStep(2);
                }}
                className={`p-6 rounded-lg border-2 transition-all hover:shadow-lg ${
                  formData.platformId === platform.id.toString()
                    ? 'border-primary-600 bg-primary-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                style={{
                  borderColor:
                    formData.platformId === platform.id.toString()
                      ? platform.color
                      : undefined,
                }}
              >
                <div className="text-4xl mb-3">{platform.icon}</div>
                <div className="font-bold text-lg mb-1">
                  {platform.displayName}
                </div>
                <div className="text-sm text-gray-600">
                  {platform.description}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 2: Product Type Selection */}
      {step === 2 && (
        <div className="card p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">
              Select Product Type for {selectedPlatform?.displayName}
            </h2>
            <button
              onClick={() => setStep(1)}
              className="btn-secondary"
            >
              Change Platform
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {productTypes.map((type) => (
              <button
                key={type.id}
                onClick={() => {
                  handleProductTypeSelect(type.id.toString());
                  setStep(3);
                }}
                className={`p-6 rounded-lg border-2 text-left transition-all hover:shadow-lg ${
                  formData.productTypeId === type.id.toString()
                    ? 'border-primary-600 bg-primary-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="font-bold text-lg">{type.displayName}</div>
                  <span className="px-2 py-1 bg-gray-100 rounded text-xs">
                    {type.mediaType}
                  </span>
                </div>
                <div className="text-sm text-gray-600 mb-3">
                  {type.description}
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Recommended:</span>
                  <span className="font-bold text-green-600">
                    ${type.recommendedPrice}
                  </span>
                </div>
                {type.priceRange && (
                  <div className="text-xs text-gray-500 mt-1">
                    Range: ${type.priceRange}
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 3: Product Details */}
      {step === 3 && (
        <div className="card p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">Product Details</h2>
            <button
              onClick={() => setStep(2)}
              className="btn-secondary"
            >
              Change Type
            </button>
          </div>

          {selectedPlatform && selectedProductType && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg flex items-center space-x-4">
              <span className="text-3xl">{selectedPlatform.icon}</span>
              <div>
                <p className="font-bold">{selectedPlatform.displayName}</p>
                <p className="text-sm text-gray-600">
                  {selectedProductType.displayName}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-6">
            <div>
              <label className="label">
                Product Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                className="input"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="Enter a catchy title for your product"
              />
            </div>

            <div>
              <label className="label">Description</label>
              <textarea
                className="input"
                rows={4}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Describe what makes this product special..."
              ></textarea>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="label">
                  Price (USD)
                  {selectedProductType?.recommendedPrice && (
                    <span className="text-sm text-gray-500 ml-2">
                      (Recommended: ${selectedProductType.recommendedPrice})
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  step="0.01"
                  className="input"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({ ...formData, price: e.target.value })
                  }
                  placeholder="0.00"
                />
                {selectedProductType?.priceRange && (
                  <p className="text-xs text-gray-500 mt-1">
                    Suggested range: ${selectedProductType.priceRange}
                  </p>
                )}
              </div>

              <div>
                <label className="label">Schedule For (Optional)</label>
                <input
                  type="datetime-local"
                  className="input"
                  value={formData.scheduledFor}
                  onChange={(e) =>
                    setFormData({ ...formData, scheduledFor: e.target.value })
                  }
                />
              </div>
            </div>

            <div>
              <label className="label">Tags (comma-separated)</label>
              <input
                type="text"
                className="input"
                value={formData.tags}
                onChange={(e) =>
                  setFormData({ ...formData, tags: e.target.value })
                }
                placeholder="fitness, workout, motivation"
              />
            </div>

            <div className="flex items-center space-x-6">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isPremium}
                  onChange={(e) =>
                    setFormData({ ...formData, isPremium: e.target.checked })
                  }
                  className="w-4 h-4"
                />
                <span className="text-sm">
                  <Sparkles className="inline mr-1" size={16} />
                  Premium Content
                </span>
              </label>

              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isExclusive}
                  onChange={(e) =>
                    setFormData({ ...formData, isExclusive: e.target.checked })
                  }
                  className="w-4 h-4"
                />
                <span className="text-sm">Exclusive (Subscribers Only)</span>
              </label>
            </div>

            <div className="flex space-x-4 pt-6">
              <button
                onClick={() => handleSubmit('draft')}
                disabled={loading}
                className="btn-secondary flex-1 flex items-center justify-center space-x-2"
              >
                <Save size={20} />
                <span>{loading ? 'Saving...' : 'Save as Draft'}</span>
              </button>
              <button
                onClick={() => handleSubmit('published')}
                disabled={loading}
                className="btn-primary flex-1 flex items-center justify-center space-x-2"
              >
                <Send size={20} />
                <span>{loading ? 'Publishing...' : 'Publish Now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateProduct;
