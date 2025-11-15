import React, { useState } from 'react';
import { CreditCard, Loader } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface SubscriptionButtonProps {
  creatorId: string;
  creatorName: string;
  tier: 'bronze' | 'silver' | 'gold';
  price: number;
  priceId: string;
  isSubscribed?: boolean;
  onSuccess?: () => void;
}

const tierColors = {
  bronze: 'from-orange-600 to-orange-700',
  silver: 'from-gray-400 to-gray-600',
  gold: 'from-yellow-500 to-yellow-600',
};

const tierNames = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
};

const SubscriptionButton: React.FC<SubscriptionButtonProps> = ({
  creatorId,
  creatorName,
  tier,
  price,
  priceId,
  isSubscribed = false,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false);

  const handleSubscribe = async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Please login to subscribe');
        return;
      }

      // Create checkout session
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/payments/checkout/subscription`,
        {
          creatorId,
          tier,
          priceId,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Redirect to Stripe Checkout
      if (response.data.url) {
        window.location.href = response.data.url;
      }
    } catch (error: any) {
      console.error('Subscription error:', error);
      toast.error(error.response?.data?.error || 'Failed to create subscription');
    } finally {
      setLoading(false);
    }
  };

  if (isSubscribed) {
    return (
      <button
        disabled
        className="bg-green-100 text-green-700 px-6 py-3 rounded-lg font-semibold cursor-not-allowed"
      >
        ✓ Subscribed
      </button>
    );
  }

  return (
    <button
      onClick={handleSubscribe}
      disabled={loading}
      className={`bg-gradient-to-r ${tierColors[tier]} text-white px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition-all duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      {loading ? (
        <>
          <Loader className="w-5 h-5 animate-spin" />
          Processing...
        </>
      ) : (
        <>
          <CreditCard className="w-5 h-5" />
          Subscribe {tierNames[tier]} - ${price}/month
        </>
      )}
    </button>
  );
};

export default SubscriptionButton;
