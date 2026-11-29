# Setup, configuration and deployment

Target: **Vercel** (Next.js) + **Supabase Cloud** (Postgres, Auth, Realtime). Both have free tiers
that are enough to launch.

## 1. Create the Supabase project

1. Create a project at supabase.com and pick the region closest to your customers.
2. Install the CLI (already a dev dependency) and link it:
   ```bash
   cd apps/replyflow
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push            # applies everything in supabase/migrations
   ```
   **Do not run `supabase/seed.sql` in production.** It creates test users with known passwords.
3. **Auth → URL Configuration:** set _Site URL_ to `https://your-domain.com` and add
   `https://your-domain.com/**` to _Redirect URLs_.
4. **Auth → Providers → Email:** keep _Confirm email_ **on** for production.
5. **Auth → SMTP:** configure a real SMTP sender (Resend, Postmark, etc.). Supabase's built-in
   sender is heavily rate-limited and meant for testing only.
6. Copy the _Project URL_, _publishable key_ and _secret key_ from Project Settings → API Keys.

## 2. Deploy to Vercel

1. Import the GitHub repository and set **Root Directory** to `apps/replyflow`. Vercel detects
   pnpm workspaces automatically.
2. Add environment variables (Production and Preview):

| Variable                                                                                  | Required | Notes                                                             |
| ----------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`                                                                     | ✅       | `https://your-domain.com`, no trailing slash                      |
| `NEXT_PUBLIC_SUPABASE_URL`                                                                | ✅       |                                                                   |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`                                                    | ✅       | Safe to expose; RLS protects data                                 |
| `SUPABASE_SECRET_KEY`                                                                     | ✅       | **Server only.** Never prefix with `NEXT_PUBLIC_`                 |
| `ANTHROPIC_API_KEY`                                                                       | optional | Enables real AI. `ANTHROPIC_MODEL` optionally overrides the model |
| `RESEND_API_KEY`, `EMAIL_FROM`                                                            | optional | Emails agent replies and invitations                              |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_BUSINESS` | optional | All four are required to enable billing                           |
| `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD`, `CRON_SECRET`                                    | optional | Public demo (see §4)                                              |

3. Deploy. `vercel.json` registers the nightly demo-reset cron.

### Custom domain

Vercel → Project → Domains → add `your-domain.com`, then follow the DNS instructions (A record or
CNAME). Update `NEXT_PUBLIC_APP_URL` and the Supabase Site URL/redirects to match, then redeploy.

## 3. Make yourself platform admin

Sign up through the app, then run in the Supabase SQL editor:

```sql
update public.profiles set is_platform_admin = true where email = 'you@your-domain.com';
```

Visit `/admin`.

## 4. Public demo workspace (recommended for sales)

1. In Supabase → Authentication → Users → **Add user**: create `demo@your-domain.com` with a
   strong password and _Auto confirm_ on. Optionally add two more users as fictional agents.
2. Seed it (SQL editor, run as `postgres`):
   ```sql
   select public.seed_demo_workspace(
     (select id from auth.users where email = 'demo@your-domain.com'),
     array(select id from auth.users where email in ('agent1@your-domain.com', 'agent2@your-domain.com'))
   );
   ```
3. Set `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD` and a random `CRON_SECRET` (`openssl rand -hex 32`)
   in Vercel. The **Explore the live demo** buttons appear, and the workspace resets nightly at 03:00 UTC.

The landing page is static. Redeploy after changing `DEMO_USER_*` so the button appears or disappears.

## 5. Stripe (when ready to charge)

1. Create two recurring monthly Prices (Pro $29, Business $79) and copy their `price_…` IDs.
2. Create a webhook endpoint at `https://your-domain.com/api/stripe/webhook` for
   `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`
   and `customer.subscription.deleted`. Copy its signing secret.
3. Configure the Customer Portal (Settings → Billing → Customer portal): allow plan switching
   between the two prices and cancellation.
4. Set the four `STRIPE_*` variables, redeploy, and test end to end in **test mode** with card
   `4242 4242 4242 4242` before switching to live keys.

## 6. Development environment

See the [README](../README.md#quick-start-local). Local Supabase uses ports 55321–55327 so it can
run next to other Supabase projects. The E2E suite starts its own server on port 3100.

## 7. Build verification

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm db:reset && pnpm test:e2e
```

GitHub Actions (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests and build on every push.
