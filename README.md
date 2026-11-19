# Bay's — online store

Storefront and admin panel for Bay's (masala, milk, oils, jewels, silks and oil refill stations).

- **Stack:** Next.js 16 (App Router), PostgreSQL with Prisma 7, Auth.js, Razorpay, Tailwind CSS 4
- **Storefront:** home, shop and search, categories, products, cart, checkout (Razorpay), order tracking, accounts, wishlist, refill stations, policies
- **Admin (`/admin`):** dashboard and go-live checklist, orders (ship, deliver, cancel, refund, CSV export), products and stock, discount codes, delivery PIN codes, store settings
- **Safety:** prices and stock are always re-checked on the server, stock is reserved atomically so it can't oversell, Razorpay signatures are verified, staff roles are enforced, and admin actions are audit-logged

**Going live: see [DEPLOY.md](DEPLOY.md).**

## Try it on your computer

You need **Node.js 20+** (nodejs.org) and **Docker Desktop** (docker.com), both running.

```bash
git clone <repo url> bays-store
cd bays-store
docker compose up -d                 # starts a local database
cp .env.local-example .env           # Windows: copy .env.local-example .env
npm install
npm run setup:local                  # creates tables + demo products + admin login
npm run dev
```

Open **http://localhost:3000**.

- Payments are simulated: checkout shows a test payment screen, and no money moves.
- Use a delivery PIN code that's already set up, such as **560034** (Bengaluru, Karnataka).
- For the admin, go to **http://localhost:3000/admin** and sign in with `admin@bays.test` / `ChangeMe123`.
