# KalaSetu – Local Artisan & Handicraft Marketplace

<p align="center">
  <img src="./KalaSetu%20App%20UI%20Showcase%20Poster%281%29.png" alt="KalaSetu Mobile App UI Showcase" width="100%">
</p>

<p align="center">
  **Connecting Artisans, Preserving Traditions.**
</p>

A digital marketplace connecting local artisans with customers to promote traditional Indian handicrafts, support artisan communities, and preserve cultural heritage.

## About

KalaSetu is a marketplace platform designed to bring traditional handicrafts into the digital world. It enables customers to explore handmade products, discover artisans, and connect with India's diverse craft traditions.

## Features

- **Marketplace:** Explore and discover handmade products.
- **Role-Based Access:** Customer, Artisan, NGO, and Admin roles.
- **Authentication:** User registration, login, and profile management.
- **Artisan Verification:** Verification workflows for artisans and NGOs.
- **Order Management:** Manage and track marketplace orders.
- **Community:** Artisan stories, community features, and events.
- **Responsive UI:** Designed for desktop, tablet, and mobile devices.
- **Android App:** Packaged as an Android application using Capacitor.

## Tech Stack

| Technology | Usage |
|---|---|
| React | Frontend development |
| JavaScript | Application logic |
| Supabase | Backend services and authentication |
| PostgreSQL | Database |
| HTML & CSS | UI and styling |
| Capacitor | Android application |
| Git & GitHub | Version control |

## Project Structure

```text
KalaSetu/
├── src/                   # React application
├── public/                # Static assets
├── android/               # Android native project
├── supabase/              # Backend functions/configuration
├── capacitor.config.json  # Capacitor configuration
├── package.json
└── README.md
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/pavithralakshmiv/Kala-Setu.git
cd Kala-Setu
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

Replace the values with your Supabase project credentials.

### 4. Run the application

```bash
npm run dev
```

### 5. Build the application

```bash
npm run build
```

## Android Build

KalaSetu can also be built as an Android application using Capacitor.

```bash
npm run build
npx cap sync android
```

To build the debug APK using Gradle:

```bash
cd android
.\gradlew assembleDebug
```

The APK is generated at:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

## Environment & Security

- Environment variables are excluded from version control.
- Supabase Row Level Security (RLS) policies are used to protect database access.
- Never expose private service-role keys in the frontend.

## Project Goal

To create a digital platform that supports local artisans, increases the visibility of traditional handicrafts, and connects handmade products with a wider audience.

---

<p align="center">
  **Built with the aim of supporting artisans and preserving India's craft heritage.**
</p>
