# KalaSetu – Local Artisan & Handicraft Marketplace

**Connecting Artisans, Preserving Traditions.**

KalaSetu is a digital marketplace designed to connect local artisans, customers, NGOs and communities through traditional Indian handicrafts. It brings handmade products, artisan stories, craft heritage and community engagement together in one platform.

## ✨ Overview

KalaSetu aims to support local artisans and promote India's traditional craft heritage by providing a digital space to showcase, discover and explore handcrafted products.

## 🚀 Features

- **Marketplace:** Explore and discover handcrafted products.
- **Artisan Profiles:** Dedicated spaces for artisans and their products.
- **Multi-role Platform:** Customer, Artisan, NGO and Admin experiences.
- **Craft Heritage:** Discover Indian art forms, crafts and cultural traditions.
- **Community:** Community feed and engagement features.
- **Shopping Experience:** Cart, orders and product details.
- **Search & Discovery:** Find crafts and products.
- **Dashboards:** Role-specific interfaces and management tools.
- **Admin Console:** Platform administration and moderation features.
- **Demo Mode:** Explore the application without configuring a backend.
- **Progressive Web App:** PWA support for a modern app-like experience.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React | Frontend |
| Vite | Development server and build tool |
| Tailwind CSS | Styling |
| React Router | Navigation |
| Framer Motion | Animations |
| Recharts | Charts and visualizations |
| Lucide | Icons |
| React Hook Form | Form handling |
| Zod | Validation |
| Supabase | Database, authentication, storage and backend |
| PostgreSQL | Database |
| Vercel | Deployment |

## 👥 User Roles

- **Customer:** Discover crafts, explore products and shop.
- **Artisan:** Showcase and manage handcrafted products.
- **NGO:** Community and organization-related features.
- **Admin:** Platform management and moderation.

## 💻 Run Locally

### 1. Clone the repository

\`\`\`bash
git clone https://github.com/pavithralakshmiv/KalaSetu.git

cd KalaSetu
\`\`\`

### 2. Install dependencies

\`\`\`bash
npm install
\`\`\`

### 3. Start the development server

\`\`\`bash
npm run dev
\`\`\`

### 4. Open in your browser

http://localhost:5173

## 🧪 Demo Mode

KalaSetu supports users to explore the platform without connecting Supabase.

**Demo password:** \`Demo@1234\`

| Role | Demo Email |
|---|---|
| Customer | customer@demo.kalasetu |
| Artisan | artisan@demo.kalasetu |
| NGO | ngo@demo.kalasetu |
| Admin | admin@demo.kalasetu |

Admin login: \`/admin/login\`

Demo mode uses sample data stored in the browser and is intended for exploration and testing.

## ☁️ Backend Setup

KalaSetu uses Supabase for authentication, database, storage and backend services.

1. Create a project on [Supabase](https://supabase.com).
2. Execute the SQL setup files available in the \`supabase/\` directory in the documented order.
3. Configure the environment variables using the provided \`.env.example\`.
4. Run the application with \`npm run dev\`.

## 📂 Project Structure

\`\`\`
KalaSetu/
├── public/
├── src/
│   ├── components/
│   ├── context/
│   ├── hooks/
│   ├── layouts/
│   ├── lib/
│   ├── pages/
│   └── services/
├── supabase/
├── scripts/
├── docs/
├── package.json
└── README.md
\`\`\`

## 🔍 Testing

Run the project's checks with:

\`\`\`bash
npm run check
\`\`\`

## 🌱 Vision

KalaSetu aims to make traditional handicrafts more discoverable, help local artisans reach wider audiences and create a digital community around India's rich cultural heritage.

---

*Built to celebrate craftsmanship, culture and creativity.*
