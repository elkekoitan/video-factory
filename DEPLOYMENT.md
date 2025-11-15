# InfluenceHub Deployment Guide

Bu dokümantasyon, InfluenceHub'ı Supabase ve Vercel üzerinde nasıl deploy edeceğinizi gösterir.

## 📋 Gereksinimler

- Node.js 18+
- npm veya yarn
- Supabase hesabı ([supabase.com](https://supabase.com))
- Vercel hesabı ([vercel.com](https://vercel.com))
- Stripe hesabı ([stripe.com](https://stripe.com))

## 🗄️ Supabase Kurulumu

### 1. Yeni Proje Oluştur

1. [Supabase Dashboard](https://app.supabase.com)'a gidin
2. "New Project" butonuna tıklayın
3. Proje adı ve şifre belirleyin
4. Region seçin (en yakın bölge)
5. "Create new project" butonuna tıklayın

### 2. Database Schema Oluştur

1. Supabase Dashboard'da "SQL Editor" sekmesine gidin
2. `supabase/migrations/20250115000000_initial_schema.sql` dosyasının içeriğini kopyalayın
3. SQL Editor'a yapıştırın ve "Run" butonuna tıklayın

### 3. Environment Variables Al

Supabase Dashboard'da "Settings" > "API" sekmesine gidin ve aşağıdaki bilgileri alın:

- **Project URL**: `SUPABASE_URL` olarak kullanılacak
- **anon public key**: Frontend için `VITE_SUPABASE_ANON_KEY`
- **service_role key**: Backend için `SUPABASE_SERVICE_ROLE_KEY` (Dikkat: Bu key'i asla frontend'de kullanmayın!)

## 💳 Stripe Kurulumu

### 1. Stripe Hesabı Oluştur

1. [Stripe Dashboard](https://dashboard.stripe.com/register)'a gidin
2. Hesap oluşturun

### 2. API Keys Al

1. Stripe Dashboard'da "Developers" > "API keys" sekmesine gidin
2. **Publishable key**: `STRIPE_PUBLISHABLE_KEY` / `VITE_STRIPE_PUBLISHABLE_KEY`
3. **Secret key**: `STRIPE_SECRET_KEY`

### 3. Webhook Endpoint Oluştur

1. "Developers" > "Webhooks" sekmesine gidin
2. "Add endpoint" butonuna tıklayın
3. Endpoint URL: `https://your-backend-url.vercel.app/api/webhooks/stripe`
4. Dinlenecek event'ler:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
5. Webhook signing secret'ı kopyalayın: `STRIPE_WEBHOOK_SECRET`

## 🚀 Vercel Deployment

### Backend Deployment

1. **Vercel CLI Yükle**
   ```bash
   npm install -g vercel
   ```

2. **Backend Directory'ye Git**
   ```bash
   cd backend
   ```

3. **Vercel'e Deploy Et**
   ```bash
   vercel
   ```

4. **Environment Variables Ekle**

   Vercel Dashboard'da proje ayarlarına girin ve şu environment variables'ları ekleyin:

   ```env
   NODE_ENV=production
   PORT=5000
   FRONTEND_URL=https://your-frontend-url.vercel.app

   # JWT
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

   # Supabase
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

   # Stripe
   STRIPE_SECRET_KEY=sk_live_your_secret_key
   STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
   STRIPE_PUBLISHABLE_KEY=pk_live_your_publishable_key
   ```

5. **Production Deploy**
   ```bash
   vercel --prod
   ```

### Frontend Deployment

1. **Frontend Directory'ye Git**
   ```bash
   cd frontend
   ```

2. **Environment Variables Dosyası Oluştur**

   `.env.production` dosyası oluşturun:
   ```env
   VITE_API_URL=https://your-backend-url.vercel.app
   VITE_STRIPE_PUBLISHABLE_KEY=pk_live_your_publishable_key
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your_anon_key
   ```

3. **Vercel'e Deploy Et**
   ```bash
   vercel
   ```

4. **Environment Variables Ekle**

   Vercel Dashboard'da yukarıdaki environment variables'ları ekleyin.

5. **Production Deploy**
   ```bash
   vercel --prod
   ```

## 🔄 Alternatif: Monorepo Deploy

Tek bir Vercel projesi olarak deploy etmek için:

1. **Root Directory'de Deploy Et**
   ```bash
   vercel
   ```

2. **Build Settings**
   - Build Command: `npm run build:backend && npm run build:frontend`
   - Output Directory: bırakın boş (vercel.json kullanılacak)

## ✅ Deploy Sonrası Kontroller

### 1. Backend Kontrolü

```bash
curl https://your-backend-url.vercel.app/health
```

Yanıt:
```json
{
  "status": "ok",
  "message": "InfluenceHub API is running"
}
```

### 2. Database Bağlantısı

Backend loglarını kontrol edin:
```bash
vercel logs your-backend-url
```

### 3. Stripe Webhook Test

1. Stripe Dashboard > Webhooks sekmesinde endpoint'inizi bulun
2. "Send test webhook" butonuna tıklayın
3. Backend loglarında webhook event'ini görmelisiniz

### 4. Frontend Test

1. Frontend URL'nizi tarayıcıda açın
2. Kayıt ol / Giriş yap
3. Bir creator'a subscribe olmayı deneyin
4. Tip göndermeyi test edin

## 🔧 Troubleshooting

### Backend 500 Error

- Environment variables doğru mu kontrol edin
- Vercel logs: `vercel logs`
- Supabase connection string doğru mu?

### Stripe Webhook Çalışmıyor

- Webhook URL doğru mu?
- Webhook secret doğru mu?
- Backend'de `/api/webhooks/stripe` endpoint'i erişilebilir mi?

### Frontend Build Hatası

- `.env.production` dosyası var mı?
- Tüm VITE_ ile başlayan değişkenler tanımlı mı?

## 📊 Database Backup

Supabase otomatik olarak backup alır, ancak manuel backup için:

1. Supabase Dashboard > Settings > Database
2. "Download backup" butonuna tıklayın

## 🔐 Güvenlik Notları

1. **ASLA** service role key'i frontend'de kullanmayın
2. **ASLA** Stripe secret key'i frontend'de kullanmayın
3. JWT_SECRET'ı güçlü bir değer yapın
4. Production'da Stripe test key'leri yerine live key'leri kullanın
5. CORS ayarlarını production URL'ler ile güncelleyin

## 📈 Monitoring

### Vercel Analytics

Vercel Dashboard'da "Analytics" sekmesinden performans metriklerini takip edin.

### Stripe Dashboard

Ödeme istatistikleri için Stripe Dashboard kullanın.

### Supabase Logs

Database query performance için Supabase Dashboard > Logs

## 🎉 Deploy Tamamlandı!

Artık InfluenceHub platformunuz production'da!

- 🌐 Frontend: https://your-app.vercel.app
- 🔌 Backend API: https://your-api.vercel.app
- 💾 Database: Supabase
- 💳 Payments: Stripe

## 🆘 Destek

Sorun yaşarsanız:

1. GitHub Issues'da sorun bildirin
2. Vercel ve Supabase loglarını kontrol edin
3. Environment variables'ları kontrol edin
