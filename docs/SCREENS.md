# Screen map (75 screens → routes)

| # | Screen | Route / location |
|---|--------|------------------|
| 1 | Splash screen | `Splash` in `App.jsx` (once per session) |
| 2 | Onboarding | `/onboarding` |
| 3 | Welcome | `/welcome` |
| 4 | Login | `/login` |
| 5 | Registration | `/register` |
| 6 | Role selection | `/register` step 1 (customer / artisan / NGO – admin is never offered) |
| 7 | Forgot password | `/forgot-password` |
| 8 | Password reset | `/reset-password` |
| 9 | Email verification | `/verify-email` |
| 10 | Profile setup | `/profile-setup` |
| 11 | Customer home | `/home` |
| 12 | Explore marketplace | `/explore` |
| 13 | Product categories | `/categories` |
| 14 | Product search | search box (with suggestions) + `/explore?q=` |
| 15 | Search filters | filter panel / sheet on `/explore` |
| 16 | Product details | `/product/:id` |
| 17 | Artisan profile | `/artisans/:id` |
| 18 | Artisan storefront | `/artisans/:id` (Collection tab) and `/artisans` directory |
| 19 | Wishlist | `/wishlist` |
| 20 | Shopping cart | `/cart` |
| 21 | Checkout | `/checkout` |
| 22 | Payment selection | `/checkout` step 2 |
| 23 | Order confirmation | `/order-confirmation` |
| 24 | Order tracking | `/orders/:id` |
| 25 | Order history | `/orders` |
| 26 | Customer profile | `/account` |
| 27 | Address management | `/account` → Addresses |
| 28 | Notifications | `/notifications` |
| 29 | Reviews and ratings | `/product/:id#reviews` |
| 30 | Artisan dashboard | `/studio` |
| 31 | Artisan registration | `/register?role=artisan` → `/studio/onboarding` |
| 32 | Artisan verification | `/studio/verification` |
| 33 | Artisan profile management | `/studio/profile` |
| 34 | Add product | `/studio/products/new` |
| 35 | Edit product | `/studio/products/:id/edit` |
| 36 | Product inventory | `/studio/products` |
| 37 | Manage orders | `/studio/orders` |
| 38 | Sales analytics | `/studio/analytics` |
| 39 | Earnings dashboard | `/studio/analytics` (top cards) |
| 40 | Customer reviews | `/studio/reviews` |
| 41 | Artisan stories | `/studio/stories` |
| 42 | NGO dashboard | `/ngo` |
| 43 | NGO registration | `/register?role=ngo` → `/ngo/onboarding` |
| 44 | NGO profile | `/ngo/profile` |
| 45 | NGO verification | `/ngo/verification` |
| 46 | Discover artisans | `/ngo/artisans` |
| 47 | Artisan collaboration | `/ngo/artisans` (request) + `/ngo/collaborations` |
| 48 | Create workshop | `/ngo/events/new` (type: workshop) |
| 49 | Create exhibition | `/ngo/events/new` (type: exhibition) |
| 50 | Manage events | `/ngo/events` |
| 51 | Event registrations | `/ngo/events/:type/:id/registrations` (+ public sign-up on `/events`) |
| 52 | Explore Indian crafts | `/india`, `/stories` → Craft traditions |
| 53 | Regional craft discovery | `/india` (Discover by region) |
| 54 | Interactive India map | `/india` |
| 55 | State-wise handicraft information | `/india/:slug` |
| 56 | Traditional craft stories | `/stories` → Craft traditions |
| 57 | Artisan heritage stories | `/stories`, `/stories/:id` |
| 58 | Community feed | `/community` |
| 59 | Create a post | composer on `/community` |
| 60 | Artisan posts | `/community` → Artisans tab |
| 61 | Likes and comments | post cards on `/community` |
| 62 | Following | follow button on `/artisans/:id`; list in `/account` → Following |
| 63 | Community announcements | top of `/community`; NGO `/ngo/announcements`; admin `/admin/announcements` |
| 64 | Admin login | `/admin/login` |
| 65 | Admin dashboard | `/admin` |
| 66 | User management | `/admin/users` |
| 67 | Artisan verification | `/admin/verifications` (Artisans tab) |
| 68 | NGO verification | `/admin/verifications` (NGOs tab) |
| 69 | Product moderation | `/admin/products` |
| 70 | Order management | `/admin/orders` |
| 71 | Review moderation | `/admin/reviews` |
| 72 | Complaint management | `/admin/complaints` |
| 73 | Event management | `/admin/events` |
| 74 | Analytics and reports | `/admin/analytics` (charts + CSV reports) |
| 75 | Platform settings | `/admin/settings` (payments switches, categories) |
