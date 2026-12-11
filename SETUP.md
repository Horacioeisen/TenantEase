# TenantEase: quick start

This folder is a complete project. Your Supabase URL and publishable key are already in `.env`.

## 1. Run the front end
    npm install
    npm run dev
Open the address it prints (usually http://localhost:5173). You should see the loading screen, then the login page.

## 2. Create the database tables (one time, in the Supabase website)
1. Open your project on supabase.com, then **SQL Editor** > **New query**.
2. Paste everything from `supabase/schema.sql` and click **Run**. It should say "Success".
   (If you get "already exists" errors, you ran it before. That's fine.)

## 3. Turn off email confirmation (for testing)
**Authentication** > **Sign In / Providers** > **Email** > switch **Confirm email** off > **Save**.

## 4. Make yourself the first manager
1. In the app, click **Create an account** and register with your email.
2. In Supabase **SQL Editor** run (use your email):

       update public.profiles set role = 'manager' where email = 'you@example.com';

3. Sign out, then sign in again.

## 5. Turn on AI analysis and Add/Remove user (deploy the two functions)
Run these in the project folder:

    npx supabase login
    npx supabase init              (answer "n" to the editor questions)
    npx supabase link --project-ref ostqzwdrclzpzeektjly
    npx supabase secrets set GEMINI_API_KEY=your-free-key-from-aistudio.google.com/apikey
    npx supabase functions deploy analyze-complaint
    npx supabase functions deploy manage-users

Until this is done, the complaint form still works (it uses a simple keyword fallback) but
**Add user / Remove user** will not. The default AI model is `gemini-3.1-flash-lite`; if Google renames
it, run `npx supabase secrets set GEMINI_MODEL=new-model-name`.

## Notes
- Never put the `service_role` / secret key in the app or in `.env`.
- Free Gemini limits are small. Use test photos, not real tenants' photos, while testing.
- Complaint photos are stored in a public bucket with random file names. Make it private before real use.
- If something fails: F12 > Console in the browser, and Supabase > Edge Functions > Logs.
