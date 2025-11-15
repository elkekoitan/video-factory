# InfluenceHub 🚀

Modern influencer platform for content creators and fans. Create exclusive content, build your community, and monetize your influence.

## 🌟 Features

### For Content Creators
- **Monetization**
  - 3-tier subscription system (Bronze, Silver, Gold)
  - Tip system for instant earnings
  - Exclusive content for subscribers
  - Real-time earnings dashboard

### For Everyone
- **Social Features**
  - Follow your favorite creators
  - Like and comment on posts
  - Explore trending content
  - Direct messaging (coming soon)

- **Content**
  - Photo and video posts
  - Exclusive content for subscribers
  - Feed from followed creators
  - Explore page for discovery

### Analytics & Insights
- Earnings dashboard
- Subscriber management
- Follower statistics
- Engagement metrics

## 🏆 Competitive Analysis

Based on research of leading platforms (Instagram, TikTok, Patreon, OnlyFans), InfluenceHub combines:

1. **Instagram's** social features and engagement tools
2. **TikTok's** discovery algorithm and creator-friendly approach
3. **Patreon's** subscription tiers and exclusive content
4. **OnlyFans'** direct monetization and high revenue share

### Key Differentiators
- ✅ Multi-tier subscription model for flexible pricing
- ✅ Built-in tipping system
- ✅ Creator-focused analytics
- ✅ Clean, modern UI/UX
- ✅ Low barrier to entry for new creators

## 🛠️ Tech Stack

### Frontend
- **React 18** - Modern UI library
- **TypeScript** - Type-safe code
- **Vite** - Lightning-fast build tool
- **Tailwind CSS** - Utility-first styling
- **Zustand** - Lightweight state management
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Stripe.js** - Payment processing
- **Supabase Client** - Database client

### Backend
- **Node.js** - JavaScript runtime
- **Express** - Web framework
- **TypeScript** - Type-safe backend
- **Supabase (PostgreSQL)** - Production-ready database
- **Stripe** - Payment processing and subscriptions
- **JWT** - Secure authentication
- **bcrypt** - Password hashing

### Infrastructure
- **Supabase** - Database hosting and auth
- **Vercel** - Serverless deployment
- **Stripe** - Payment infrastructure

## 📦 Installation

### Prerequisites
- Node.js 18+ and npm

### Quick Start

1. **Clone the repository**
```bash
git clone <repository-url>
cd video-factory
```

2. **Install all dependencies**
```bash
npm run install:all
```

3. **Set up environment variables**

Backend (.env):
```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:
```env
# Server Configuration
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_your_secret_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here
STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
```

Frontend (.env):
```bash
cd frontend
cp .env.example .env
```

Edit `frontend/.env`:
```env
# API Configuration
VITE_API_URL=http://localhost:5000

# Stripe Configuration
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here

# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

4. **Start the application**

Open two terminal windows:

Terminal 1 - Backend:
```bash
npm run dev:backend
```

Terminal 2 - Frontend:
```bash
npm run dev:frontend
```

5. **Access the application**
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000

## 🎯 Usage

### For Creators

1. **Sign up** as a creator
2. **Set up your profile** with bio and subscription price
3. **Create posts** (public or exclusive)
4. **Monitor earnings** in the dashboard
5. **Engage** with your subscribers

### For Fans

1. **Sign up** as a fan
2. **Explore** and discover creators
3. **Follow** your favorites
4. **Subscribe** for exclusive content
5. **Send tips** to support creators

## 📚 API Documentation

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users/:username` - Get user profile
- `PUT /api/users/profile` - Update profile
- `POST /api/users/:username/follow` - Follow user
- `DELETE /api/users/:username/follow` - Unfollow user
- `GET /api/users/:username/followers` - Get followers
- `GET /api/users/:username/following` - Get following

### Posts
- `POST /api/posts` - Create post
- `GET /api/posts/feed` - Get feed
- `GET /api/posts/explore` - Get explore posts
- `GET /api/posts/:id` - Get post by ID
- `GET /api/posts/user/:username` - Get user posts
- `POST /api/posts/:id/like` - Like post
- `DELETE /api/posts/:id/like` - Unlike post
- `POST /api/posts/:id/comments` - Comment on post
- `GET /api/posts/:id/comments` - Get comments

### Subscriptions
- `POST /api/subscriptions` - Subscribe to creator
- `GET /api/subscriptions/my` - Get my subscriptions
- `GET /api/subscriptions/subscribers` - Get subscribers
- `DELETE /api/subscriptions/:id` - Cancel subscription
- `GET /api/subscriptions/check/:username` - Check subscription status

### Tips
- `POST /api/tips` - Send tip
- `GET /api/tips/received` - Get received tips
- `GET /api/tips/sent` - Get sent tips

## 🎨 Customization

### Branding
Edit `frontend/tailwind.config.js` to change colors:
```js
colors: {
  primary: {
    // Your brand colors
  }
}
```

### Features
- Add payment processing (Stripe, PayPal)
- Implement live streaming
- Add direct messaging
- Enable video uploads
- Add AI-powered recommendations

## 🚀 Deployment

InfluenceHub, Supabase ve Vercel ile production-ready deploy edilmiştir.

### Hızlı Deploy

1. **Supabase Kurulumu**
   - Yeni proje oluştur
   - `supabase/migrations/20250115000000_initial_schema.sql` dosyasını çalıştır
   - API keys'leri al

2. **Stripe Kurulumu**
   - Stripe hesabı oluştur
   - API keys'leri al
   - Webhook endpoint'i yapılandır

3. **Vercel Deploy**
   ```bash
   # Backend
   cd backend
   vercel

   # Frontend
   cd frontend
   vercel
   ```

4. **Environment Variables Ayarla**
   - Vercel Dashboard'da tüm environment variables'ları ekle

Detaylı deployment talimatları için [DEPLOYMENT.md](./DEPLOYMENT.md) dosyasına bakın.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT License - feel free to use this project for your own purposes.

## 🎯 Roadmap

### Phase 1 (Current)
- ✅ User authentication
- ✅ Profile management
- ✅ Posts and comments
- ✅ Follow system
- ✅ Subscriptions
- ✅ Tips

### Phase 2 (Completed)
- ✅ Payment integration (Stripe)
- ✅ Subscription management
- ✅ Paywall system
- ✅ Tip system with Stripe
- ✅ Webhook handling
- ⏳ File upload (images/videos)
- ⏳ Direct messaging
- ⏳ Notifications system
- ⏳ Email notifications

### Phase 3 (Future)
- ⏳ Live streaming
- ⏳ Stories feature
- ⏳ Advanced analytics
- ⏳ Mobile app
- ⏳ AI content recommendations

## 📞 Support

For issues and questions:
- Create an issue on GitHub
- Contact: support@influencehub.example

---

Built with ❤️ by developers who understand creators
