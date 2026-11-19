# Taking Bay's live

This guide gets the store running on the internet. Allow about an hour, plus however long Razorpay
takes to verify the business. Everything below is free to start, except the domain.

Set up every account **in the store owner's name** so nothing needs transferring later.

---

## 1. Put the code on GitHub

1. Create a **private** GitHub repository (for example `bays-store`).
2. From this project folder:
   ```bash
   git remote add origin https://github.com/<owner>/bays-store.git
   git push -u origin main
   ```

## 2. Create the database (Neon)

1. Sign up at **neon.tech** and create a project with database name `bays`.
   - **Region:** the site's servers are set to Vercel's US East region (`iad1` in `vercel.json`), so pick **AWS US East (Ohio or N. Virginia)**.
   - **For a store serving India**, pick **AWS Asia Pacific (Singapore)** instead, which is the nearest Neon region. Then change `vercel.json` to `"regions": ["sin1"]`.
   - The website and database must be in the same region, otherwise pages load slowly.
2. Copy the **pooled** connection string. It ends in `?sslmode=require` and is your `DATABASE_URL`.

## 3. Deploy on Vercel

1. Sign up at **vercel.com** with the GitHub account, then **Add New → Project** and import the repo.
2. Before clicking Deploy, add these **Environment Variables**:

| Name | Value |
|---|---|
| `DATABASE_URL` | Neon connection string from step 2 |
| `AUTH_SECRET` | A long random string. Generate one with `npx auth secret` or `openssl rand -base64 32` |
| `NEXT_PUBLIC_SITE_URL` | `https://<your-project>.vercel.app` for now (change it when you add a domain) |
| `CRON_SECRET` | Another long random string |

3. Click **Deploy**. The build creates the database tables automatically (`npm run vercel-build`).
4. **Create your admin login and load the starting products** (one time, all in the browser):
   - In Vercel, open **Settings → Environment Variables** and add `SETUP_TOKEN` = any secret phrase of 12+ characters. Then **Deployments → ⋯ → Redeploy**.
   - Open `https://<your-site>/setup`, enter that phrase, your name, email and a password, and keep "Load the … demo products" ticked.
   - You're taken to sign in, then on to `/admin`. The setup page locks itself once an admin exists. You can now delete `SETUP_TOKEN` in Vercel.
   - (Developers can do the same from a terminal: `DATABASE_URL=… SEED_ADMIN_EMAIL=… SEED_ADMIN_PASSWORD=… npm run db:seed`.)
5. Optional but recommended: **Storage → Create → Blob** in the Vercel project. This switches on
   photo uploads in the admin (it adds `BLOB_READ_WRITE_TOKEN` for you). Redeploy afterwards.

The site is now live. Sign in at `/login` with the admin email, then open `/admin`.

## 4. Set up the store in the admin

The dashboard has a **"Before you go live"** checklist. Work through it:

- **Store settings:** legal business name, GSTIN, FSSAI number, address, customer email and phone,
  grievance officer, the state you're registered in, and delivery charges.
- **Delivery areas:** add every PIN code you deliver to, and tick "cold-chain" where you can deliver milk.
- **Products & stock:** add real products with photos, prices (MRP, GST-inclusive) and stock. Then
  archive the 5 demo products or untick "Demo listing" on them.
- **Discount codes:** optional.
- Read the **Shipping & returns, Terms and Privacy** pages. They are templates, so have them
  reviewed and tell the developer what to change.

## Demo or portfolio copy: simulated payments

To let people try checkout without any payment account, add `DEMO_STORE` = `true` in Vercel and redeploy. A yellow "Demo store" banner appears on every page, and checkout shows a simulated payment screen. Nothing is charged. If Razorpay keys are added later, they take over. **Never set `DEMO_STORE` on the real store.**

## 5. Turn on real payments (Razorpay)

1. Sign up at **razorpay.com** and complete business verification (KYC). You'll need PAN, a bank
   account, a GSTIN if you have one, and the live website URL.
2. Start with **Test Mode** keys: Settings → API Keys → Generate. Add them in Vercel:
   - `RAZORPAY_KEY_ID` and `NEXT_PUBLIC_RAZORPAY_KEY_ID` both get the Key ID (`rzp_test_…`)
   - `RAZORPAY_KEY_SECRET` gets the Key Secret
3. Add a **webhook**: Settings → Webhooks → Add.
   - URL: `https://<your-site>/api/webhooks/razorpay`
   - Events: `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`
   - Pick a secret and add it in Vercel as `RAZORPAY_WEBHOOK_SECRET`
4. Redeploy, then place a test order using Razorpay's test cards or UPI (`success@razorpay`).
5. Once KYC is approved, swap all three keys for the **Live** ones (`rzp_live_…`), create the
   webhook again in Live mode, and redeploy.

## 6. Order emails (Resend)

Customers get emails for order confirmation, shipping and password reset.

1. Sign up at **resend.com** and verify the store's domain (it gives you DNS records to add).
2. Add these in Vercel: `RESEND_API_KEY`, plus `MAIL_FROM` = `Bay's <orders@yourdomain.in>`.

Without this, orders still work, but no emails are sent.

## 7. Custom domain

In Vercel, open **Settings → Domains**, add `bays.in` (or whichever domain you bought), and set
the DNS records Vercel shows at your domain registrar. Then update `NEXT_PUBLIC_SITE_URL`,
`AUTH_URL` and the Razorpay webhook URL to the new domain, and redeploy.

## 8. Optional extras

- **Google sign-in:** set `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` from Google Cloud Console.
  The redirect URI is `https://<site>/api/auth/callback/google`.
- **More staff logins:** staff register like customers. To give someone admin access, change their
  `role` in the `User` table (Neon → Tables). Roles are `STORE_MANAGER`, `INVENTORY_MANAGER` and
  `CUSTOMER_SUPPORT`.

---

## Running it on a computer (developers)

```bash
cp .env.example .env          # set DATABASE_URL to a local Postgres; add PAYMENT_MODE="simulated"
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev                   # http://localhost:3000
```

`PAYMENT_MODE="simulated"` shows a fake payment screen so checkout can be tested without
Razorpay. It's blocked in production.
