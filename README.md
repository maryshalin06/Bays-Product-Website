# Bay's — online store

Storefront and admin panel for Bay's (masala, milk, oils, jewels, silks and oil refill stations).

- **Stack:** Next.js 16 (App Router), PostgreSQL with Prisma 7, Auth.js, Razorpay, Tailwind CSS 4
- **Storefront:** home, shop and search, categories, products, cart, checkout (Razorpay), order tracking, accounts, wishlist, refill stations, policies
- **Admin (`/admin`):** dashboard and go-live checklist, orders (ship, deliver, cancel, refund, CSV export), products and stock, discount codes, delivery PIN codes, store settings
- **Safety:** prices and stock are always re-checked on the server, stock is reserved atomically so it can't oversell, Razorpay signatures are verified, staff roles are enforced, and admin actions are audit-logged

**Going live: see [DEPLOY.md](DEPLOY.md).**
