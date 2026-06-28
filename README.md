<p align="center">
  <img src="frontend/public/images/brand/logo.jpeg" alt="Artisan Archive" width="80" />
</p>
<h1 align="center">The Artisan Archive</h1>

<p align="center">
  <strong>A bilingual marketplace connecting Egyptian artisans with buyers worldwide</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white" alt="Laravel 13" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/PHP-8.3-777BB4?logo=php&logoColor=white" alt="PHP 8.3" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/License-MIT-green" alt="MIT License" />
</p>

---

## 📖 Overview

**The Artisan Archive** is a full-stack, bilingual (Arabic & English) e-commerce platform designed to preserve and promote Egyptian handmade craftsmanship. The platform serves as a bridge between local artisans and buyers, offering a marketplace for handmade products, custom commission services, a social feed for artistic content, and real-time communication — all wrapped in a premium, responsive UI with full RTL support.

> **Graduation Project** — Faculty of Computers & Information, Suez University (2026)

---

## ✨ Features

### 🛒 Marketplace
- Browse & search handmade products and artisan services
- Advanced filtering by category, price range, and ratings
- Product reviews & star ratings
- Favorites / wishlist system

### 🎨 Commission System
- Request custom handmade pieces from artisans
- Multi-step negotiation workflow (request → respond → pay → deliver → confirm)
- Revision requests & dispute resolution
- Attachment support for reference images

### 📱 Social Feed
- Instagram-style feed for artisans to showcase their work
- Post creation with images and hashtags
- Like, comment, save, and share interactions
- Trending hashtags & curated artist discovery
- Follow/unfollow system

### 💬 Real-Time Chat
- Direct messaging between buyers and artisans
- WebSocket-powered real-time communication (Laravel Reverb)
- Message attachments support

### 💳 Payments & Wallet
- Stripe integration for secure card payments
- PayPal support
- Artist wallet system with balance tracking
- Withdrawal requests with admin approval
- Invoice generation (PDF)

### 🤖 AI Chatbot
- Gemini AI-powered customer support assistant
- Context-aware responses about platform features

### 🔐 Authentication & Accounts
- Email/password registration with email verification
- Google OAuth social login
- Role-based access (Buyer, Artist, Admin)
- Profile management with avatar uploads
- Saved addresses & payment methods

### 🌍 Internationalization
- Full Arabic (RTL) & English (LTR) support
- Locale-aware routing (`/ar/...`, `/en/...`)
- Default locale: Arabic

### 🛡️ Admin Panel
- Built with [Filament v5](https://filamentphp.com/) admin panel
- Manage users, products, orders, commissions, categories
- Refund & withdrawal request moderation
- Shipping rate configuration
- Platform settings management

### 📦 Order Management
- Shopping cart with quantity management
- Governorate-based shipping rates (Egypt)
- Order tracking with status updates
- Delivery confirmation flow
- Refund request system

---

## 🏗️ Architecture

```
Graduation-Project/
├── frontend/          # Next.js 16 (React 19 + TypeScript)
│   ├── app/           # App Router (locale-based routing)
│   ├── components/    # Shared & UI components (shadcn/ui)
│   ├── hooks/         # Custom React hooks
│   ├── i18n/          # Internationalization config
│   ├── lib/           # Utilities & API client
│   ├── messages/      # Translation files (ar.json, en.json)
│   ├── stores/        # Zustand state management
│   └── types/         # TypeScript type definitions
│
└── backend/           # Laravel 13 (PHP 8.3)
    ├── app/
    │   ├── Filament/   # Admin panel resources & widgets
    │   ├── Http/       # Controllers, Middleware, Requests
    │   ├── Models/     # Eloquent models (31 models)
    │   ├── Services/   # Business logic layer
    │   ├── Events/     # Broadcasting events
    │   └── Mail/       # Email templates
    ├── database/       # Migrations, seeders, factories
    ├── routes/         # API & web routes
    └── config/         # Application configuration
```

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| **Next.js 16** | React framework with App Router & SSR |
| **React 19** | UI library |
| **TypeScript 5** | Type safety |
| **Tailwind CSS 4** | Utility-first styling |
| **shadcn/ui** | Accessible component library |
| **next-intl** | Internationalization (i18n) |
| **TanStack Query** | Server state & data fetching |
| **Zustand** | Client-side state management |
| **React Hook Form + Zod** | Form handling & validation |
| **Axios** | HTTP client |
| **Lucide React** | Icon library |
| **Sonner** | Toast notifications |
| **next-themes** | Dark/light mode |
| **Laravel Echo + Pusher.js** | Real-time WebSocket client |
| **Stripe.js** | Payment processing (client) |

### Backend
| Technology | Purpose |
|---|---|
| **Laravel 13** | PHP framework |
| **Laravel Sanctum** | SPA token authentication |
| **Laravel Socialite** | Google OAuth integration |
| **Laravel Reverb** | WebSocket server |
| **Filament v5** | Admin panel |
| **Spatie Permission** | Role & permission management |
| **Stripe PHP** | Payment processing (server) |
| **DomPDF** | Invoice PDF generation |
| **MySQL** | Relational database |

---

## 🚀 Getting Started

### Prerequisites

- **PHP** ≥ 8.3
- **Composer** ≥ 2.x
- **Node.js** ≥ 20.x
- **npm** ≥ 10.x
- **MySQL** ≥ 8.0

### 1. Clone the Repository

```bash
git clone https://github.com/abdalla-sobhy/Artisanal-Archive.git
```

### 2. Backend Setup

```bash
cd backend

# Install PHP dependencies
composer install

# Copy environment file & generate app key
cp .env.example .env
php artisan key:generate

# Configure your .env file with:
#   - Database credentials (DB_DATABASE, DB_USERNAME, DB_PASSWORD)
#   - Google OAuth keys (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET)
#   - Stripe keys (STRIPE_KEY, STRIPE_SECRET, STRIPE_WEBHOOK_SECRET)
#   - Gemini AI key (GEMINI_API_KEY)
#   - Mail configuration

# Run database migrations
php artisan migrate

# (Optional) Seed the database
php artisan db:seed

# Create storage symlink
php artisan storage:link

# Start the development server
composer dev
# This concurrently starts: Laravel server, Queue worker, Pail logs, and Vite
```

### 3. Frontend Setup

```bash
cd frontend

# Install Node dependencies
npm install

# Create environment file
cp .env.local.example .env.local
# Configure NEXT_PUBLIC_API_URL (default: http://localhost:8000)

# Start the development server
npm run dev
```

### 4. Access the Application

| Service | URL |
|---|---|
| Frontend | [http://localhost:3000](http://localhost:3000) |
| Backend API | [http://localhost:8000/api](http://localhost:8000/api) |
| Admin Panel | [http://localhost:8000/admin](http://localhost:8000/admin) |

---

## 📡 API Structure

All API endpoints are prefixed with `/api/v1/` and organized as follows:

| Module | Endpoints | Auth |
|---|---|---|
| **Auth** | Register, Login, Google OAuth, Password Reset, Email Verification | Public |
| **Products** | CRUD, Image Upload, Search, Filtering | Mixed |
| **Services** | CRUD, Image Upload, Browse | Mixed |
| **Cart** | Add, Update, Remove, Clear | 🔒 |
| **Orders** | Create, Track, Cancel, Invoice | 🔒 |
| **Commissions** | Request, Negotiate, Pay, Deliver, Dispute | 🔒 |
| **Chat** | Conversations, Messages (real-time) | 🔒 |
| **Wallet** | Balance, Transactions, Withdraw | 🔒 |
| **Payments** | Stripe Intent, PayPal Create/Capture | 🔒 |
| **Feed & Posts** | CRUD, Like, Comment, Save, Follow | Mixed |
| **Favorites** | Toggle, List | 🔒 |
| **Notifications** | List, Mark Read | 🔒 |
| **Search** | Unified search across products, services, artists | Public |

---

## 🎨 Design System

The frontend uses a custom design system built on top of shadcn/ui with:

- **Typography**: Be Vietnam Pro (body), Manrope (display headings), Tajawal (Arabic text)
- **Color Palette**: Teal-based primary with semantic accent colors
- **Components**: Fully accessible, following WAI-ARIA patterns
- **Responsive**: Mobile-first design, optimized for all screen sizes
- **RTL Support**: Complete right-to-left layout for Arabic locale
- **Dark Mode**: System-aware theme switching via `next-themes`

---

## 📂 Key Frontend Pages

| Route | Description |
|---|---|
| `/` | Landing page with hero, categories, featured products |
| `/products` | Product marketplace with filters |
| `/products/[id]` | Product detail page |
| `/services` | Service marketplace |
| `/feed` | Social media-style artisan feed |
| `/posts/[id]` | Individual post detail |
| `/cart` | Shopping cart |
| `/checkout` | Checkout flow |
| `/orders` | Order history |
| `/commissions` | Commission requests |
| `/chat` | Real-time messaging |
| `/favorites` | Saved favorites |
| `/profile` | User profile & settings |
| `/artist/dashboard` | Artist analytics dashboard |
| `/artist/products` | Artist product management |
| `/artist/services` | Artist service management |
| `/artist/posts` | Artist post management |
| `/artist/wallet` | Earnings & withdrawals |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<p align="center">
  Made with ❤️ in Egypt
</p>
