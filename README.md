# All PDF Opener

Needs: Node 20+, Python 3.10+, LibreOffice (for Word/Excel/PowerPoint/CSV tools).

## Run
    npm run dev
Wait for "Uvicorn running" (first run installs Python packages).

## Login setup (once)
1. Supabase > SQL Editor: run `supabase/setup.sql`.
2. Authentication > URL Configuration: Site URL `http://localhost:5173`, redirect `http://localhost:5173/login`.
3. Sign up on the website, confirm the email, then run:
   `update public.profiles set role='admin' where email='YOUR_EMAIL';`
4. Set your UPI ID and price in `src/utils/supabase.js`.

## Before going public
- Payments are verified by hand (no payment gateway yet).
- Host the backend with rate limits and sandboxed file conversion.
- Browser-only Pro tools are locked in the interface only.

## Automatic payment (local)
1. razorpay.com > Test mode > API Keys.
2. Copy `backend/.env.example` to `backend/.env` and fill the first three lines.
3. Run `supabase/setup.sql` once, then `npm run dev`.
