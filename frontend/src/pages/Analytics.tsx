import { useState, useEffect } from 'react';
import api from '../lib/api';

export default function Analytics() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [performance, setPerformance] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAnalytics();
    loadPerformance();
  }, []);

  const loadAnalytics = async () => {
    try {
      const response = await api.get('/analytics');
      setAnalytics(response.data.analytics);
    } catch (error: any) {
      if (error.response?.status === 404) {
        // No analytics yet
      }
    }
  };

  const loadPerformance = async () => {
    try {
      const response = await api.get('/analytics/content-performance');
      setPerformance(response.data);
    } catch (error) {
      console.error('Failed to load performance:', error);
    }
  };

  const runAnalysis = async () => {
    setLoading(true);
    try {
      const response = await api.post('/analytics/analyze');
      setAnalytics(response.data.analysis);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to run analysis');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">📊 Analytics & Insights</h1>
          <button
            onClick={runAnalysis}
            disabled={loading}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 disabled:bg-gray-300"
          >
            {loading ? '🔄 Analyzing...' : '🤖 Run AI Analysis'}
          </button>
        </div>

        {/* User Profile Analysis */}
        {analytics && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Your Profile</h2>
              <div className="space-y-3">
                <div>
                  <span className="text-gray-600">Personality Type:</span>
                  <span className="ml-2 font-semibold">{analytics.personalityType}</span>
                </div>
                <div>
                  <span className="text-gray-600">Content Style:</span>
                  <span className="ml-2 font-semibold">{analytics.contentStyle}</span>
                </div>
                <div>
                  <span className="text-gray-600">Top Topics:</span>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {analytics.topTopics?.map((topic: string, i: number) => (
                      <span key={i} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Engagement Patterns</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Avg Engagement Rate:</span>
                  <span className="font-semibold">{analytics.engagementPatterns?.averageEngagementRate}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Best Content Type:</span>
                  <span className="font-semibold">{analytics.engagementPatterns?.bestPerformingContentType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Optimal Video Length:</span>
                  <span className="font-semibold">{analytics.engagementPatterns?.optimalVideoLength}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Best Posting Times */}
        {analytics && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">⏰ Best Posting Times</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {analytics.bestPostingTimes?.map((time: string, i: number) => (
                <div key={i} className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                  <div className="font-semibold text-green-800">{time}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Strengths & Weaknesses */}
        {analytics && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4 text-green-600">💪 Strengths</h2>
              <ul className="space-y-2">
                {analytics.strengthsWeaknesses?.strengths?.map((strength: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-green-500">✓</span>
                    <span className="text-sm">{strength}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4 text-orange-600">📈 Areas to Improve</h2>
              <ul className="space-y-2">
                {analytics.strengthsWeaknesses?.weaknesses?.map((weakness: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-orange-500">⚠</span>
                    <span className="text-sm">{weakness}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Recommendations */}
        {analytics && (
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg shadow-md p-6 text-white mb-8">
            <h2 className="text-xl font-semibold mb-4">🎯 AI Recommendations</h2>
            <ul className="space-y-3">
              {analytics.recommendations?.map((rec: string, i: number) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="text-yellow-300">→</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Content Performance */}
        {performance && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">📈 Content Performance</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left p-3">Platform</th>
                    <th className="text-left p-3">Type</th>
                    <th className="text-right p-3">Posts</th>
                    <th className="text-right p-3">Avg Views</th>
                    <th className="text-right p-3">Avg Likes</th>
                    <th className="text-right p-3">Engagement</th>
                  </tr>
                </thead>
                <tbody>
                  {performance.performance?.map((item: any, i: number) => (
                    <tr key={i} className="border-t">
                      <td className="p-3 font-medium">{item.platform}</td>
                      <td className="p-3">{item.contentType}</td>
                      <td className="p-3 text-right">{item.totalPosts}</td>
                      <td className="p-3 text-right">{Math.round(item.avgViews || 0).toLocaleString()}</td>
                      <td className="p-3 text-right">{Math.round(item.avgLikes || 0).toLocaleString()}</td>
                      <td className="p-3 text-right">{(item.avgEngagement || 0).toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!analytics && !loading && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <div className="text-6xl mb-4">📊</div>
            <h3 className="text-xl font-semibold mb-2">No Analytics Available</h3>
            <p className="text-gray-600 mb-4">Run an AI analysis to get insights about your content</p>
            <button
              onClick={runAnalysis}
              className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600"
            >
              🤖 Run Analysis Now
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
