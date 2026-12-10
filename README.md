# Next Level Lighting website

Next.js site with a product catalog, online store (Stripe), quote form and admin page.
Data lives in Supabase; the site is hosted on Vercel.

## Pages
- `/` home · `/products` shop · `/products/[slug]` product page
- `/about` · `/contact` quote form · `/cart` cart + checkout
- `/admin` — sign in to edit products, upload photos, see orders and quote requests

## Setup
1. **Supabase** — create a new project, open SQL Editor, paste `supabase/schema.sql`, Run.
   Then Authentication → Users → Add user (your email), and run the "make yourself an admin" lines at the bottom of the file.
2. **Vercel** — import this GitHub repo, add the variables from `.env.example`, Deploy.
3. **Stripe** — add `STRIPE_SECRET_KEY`. Create a webhook pointing to
   `https://YOUR-SITE/api/stripe-webhook` for events `checkout.session.completed` and
   `checkout.session.expired`, and put its signing secret in `STRIPE_WEBHOOK_SECRET`.

## Branding
- Replace `public/logo.svg` with the real logo (keep the name, or update `components/Header.js`).
- Brand colors are at the top of `app/globals.css`.
