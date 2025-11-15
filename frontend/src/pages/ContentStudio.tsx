import { useState, useEffect } from 'react';
import api from '../lib/api';

interface Platform {
  value: string;
  label: string;
  icon: string;
}

const platforms: Platform[] = [
  { value: 'instagram', label: 'Instagram', icon: '📸' },
  { value: 'youtube', label: 'YouTube', icon: '▶️' },
  { value: 'tiktok', label: 'TikTok', icon: '🎵' },
  { value: 'twitter', label: 'Twitter', icon: '🐦' },
  { value: 'facebook', label: 'Facebook', icon: '👥' },
  { value: 'linkedin', label: 'LinkedIn', icon: '💼' },
];

const contentTypes: Record<string, string[]> = {
  instagram: ['post', 'story', 'reel'],
  youtube: ['video', 'short'],
  tiktok: ['video', 'short'],
  twitter: ['tweet', 'article'],
  facebook: ['post', 'story'],
  linkedin: ['post', 'article'],
};

export default function ContentStudio() {
  const [platform, setPlatform] = useState('instagram');
  const [contentType, setContentType] = useState('post');
  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState('casual');
  const [keywords, setKeywords] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const response = await api.get('/content/history?limit=10');
      setHistory(response.data.history);
    } catch (error) {
      console.error('Failed to load history:', error);
    }
  };

  const generateContent = async () => {
    setLoading(true);
    try {
      const response = await api.post('/content/generate', {
        platform,
        contentType,
        topic,
        tone,
        keywords: keywords.split(',').map(k => k.trim()).filter(Boolean),
        length: 'medium'
      });

      setGeneratedContent(response.data);
      loadHistory();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to generate content');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="text-3xl font-bold mb-8">🎨 AI Content Studio</h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Content Generator */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Generate Content</h2>

            <div className="space-y-4">
              {/* Platform Selection */}
              <div>
                <label className="block text-sm font-medium mb-2">Platform</label>
                <div className="grid grid-cols-3 gap-2">
                  {platforms.map(p => (
                    <button
                      key={p.value}
                      onClick={() => {
                        setPlatform(p.value);
                        setContentType(contentTypes[p.value][0]);
                      }}
                      className={`p-3 rounded-lg border-2 transition ${
                        platform === p.value
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="text-2xl mb-1">{p.icon}</div>
                      <div className="text-xs font-medium">{p.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Content Type */}
              <div>
                <label className="block text-sm font-medium mb-2">Content Type</label>
                <select
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value)}
                  className="w-full p-2 border rounded-lg"
                >
                  {contentTypes[platform].map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              {/* Topic */}
              <div>
                <label className="block text-sm font-medium mb-2">Topic</label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Digital Marketing Tips"
                  className="w-full p-2 border rounded-lg"
                />
              </div>

              {/* Tone */}
              <div>
                <label className="block text-sm font-medium mb-2">Tone</label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full p-2 border rounded-lg"
                >
                  <option value="casual">Casual</option>
                  <option value="professional">Professional</option>
                  <option value="friendly">Friendly</option>
                  <option value="inspiring">Inspiring</option>
                  <option value="educational">Educational</option>
                </select>
              </div>

              {/* Keywords */}
              <div>
                <label className="block text-sm font-medium mb-2">Keywords (comma-separated)</label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="marketing, growth, social media"
                  className="w-full p-2 border rounded-lg"
                />
              </div>

              <button
                onClick={generateContent}
                disabled={loading}
                className="w-full bg-blue-500 text-white py-3 rounded-lg font-semibold hover:bg-blue-600 disabled:bg-gray-300"
              >
                {loading ? '🎨 Generating...' : '✨ Generate Content'}
              </button>
            </div>
          </div>

          {/* Generated Content */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Generated Content</h2>

            {generatedContent ? (
              <div className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-medium mb-2">Content</h3>
                  <p className="whitespace-pre-wrap">{generatedContent.content}</p>
                </div>

                <div>
                  <h3 className="font-medium mb-2">Hashtags</h3>
                  <div className="flex flex-wrap gap-2">
                    {generatedContent.hashtags?.map((tag: string, i: number) => (
                      <span key={i} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-medium mb-2">Suggestions</h3>
                  <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                    {generatedContent.suggestions?.map((suggestion: string, i: number) => (
                      <li key={i}>{suggestion}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex gap-2">
                  <button className="flex-1 bg-green-500 text-white py-2 rounded-lg hover:bg-green-600">
                    Save
                  </button>
                  <button className="flex-1 bg-gray-200 py-2 rounded-lg hover:bg-gray-300">
                    Copy
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center text-gray-400 py-12">
                <div className="text-6xl mb-4">🎨</div>
                <p>Generate content to see it here</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent History */}
        <div className="mt-8 bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Recent Content</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {history.map((item) => (
              <div key={item.id} className="border rounded-lg p-4 hover:shadow-lg transition">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">{item.platform}</span>
                  <span className={`text-xs px-2 py-1 rounded ${
                    item.status === 'published' ? 'bg-green-100 text-green-800' :
                    item.status === 'draft' ? 'bg-gray-100 text-gray-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {item.status}
                  </span>
                </div>
                <h3 className="font-medium mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600 line-clamp-2">{item.content}</p>
                <div className="mt-2 text-xs text-gray-400">
                  {new Date(item.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
