import React from 'react';
import { Lock, CreditCard } from 'lucide-react';

interface PaywallProps {
  creator: {
    id: string;
    username: string;
    displayName: string;
    avatar?: string;
  };
  message?: string;
  onSubscribe?: () => void;
}

const Paywall: React.FC<PaywallProps> = ({ creator, message, onSubscribe }) => {
  return (
    <div className="bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg p-8 text-center">
      <div className="max-w-md mx-auto">
        <div className="mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mb-4">
            <Lock className="w-8 h-8 text-purple-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Exclusive Content
          </h2>
          <p className="text-gray-600">
            {message || `Subscribe to ${creator.displayName} to unlock this content`}
          </p>
        </div>

        {creator.avatar && (
          <div className="mb-6">
            <img
              src={creator.avatar}
              alt={creator.displayName}
              className="w-20 h-20 rounded-full mx-auto border-4 border-white shadow-lg"
            />
          </div>
        )}

        <div className="space-y-3">
          <button
            onClick={onSubscribe}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 transition-all duration-200 flex items-center justify-center gap-2 shadow-lg"
          >
            <CreditCard className="w-5 h-5" />
            Subscribe Now
          </button>

          <a
            href={`/profile/${creator.username}`}
            className="block w-full text-gray-600 hover:text-gray-900 transition-colors"
          >
            View Profile
          </a>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <p className="text-sm text-gray-500">
            Get access to all exclusive content from {creator.displayName}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Paywall;
