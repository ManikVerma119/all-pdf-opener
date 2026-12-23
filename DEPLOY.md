# Deploy (Render)
1. Put this folder's contents in a GitHub repo (Dockerfile at the top level).
2. render.com > New > Web Service > pick the repo. Language: Docker.
3. Wait for "Live", then copy the link.
4. Supabase > Authentication > URL Configuration:
   Site URL = your link, Redirect URL = your-link/login
5. Run `supabase/setup.sql` again in Supabase.

## Automatic payments (Razorpay)
Without these, the app shows your UPI QR and you approve payments by hand.
In Render > Environment add:
- RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET (razorpay.com > Account & Settings > API Keys)
- SUPABASE_SERVICE_KEY (Supabase > Project Settings > API Keys, secret key). Never put it in code or GitHub.
- RAZORPAY_WEBHOOK_SECRET: any long password. In Razorpay add webhook `your-link/api/pay/webhook`, same secret, event `order.paid`.
Test with Razorpay test keys first.

Vercel/Netlify alone will NOT work: they do not run this Python server.
If the server crashes with "out of memory", choose a bigger instance.
