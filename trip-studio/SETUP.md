# Switching on accounts and saved trips

You do these steps once. No coding needed. Set aside about an hour.

**Never share** your passwords, the database password, or any key named "secret" or "service_role", in chat or in this project.

## 1. Create the database (Supabase)

1. Go to supabase.com and sign up.
2. Press **New project**. Give it a name, let it create a database password, save that password somewhere safe, and pick the region closest to your users (Mumbai for India).
3. When it is ready, open **SQL Editor** on the left and start a new query.
4. Copy everything in `trip-studio/cloud/setup.sql`, paste it in and press **Run**. It should say "Success".
5. Open **Project Settings**, then **API** (also called **API Keys**). Copy two values: the **Project URL** and the **publishable** key (older projects call it **anon public**). These two are safe to share. Send them to Claude, or paste them into `trip-studio/cloud/config.js` and run `build.sh`.

## 2. Put the website online (Cloudflare Pages)

1. Go to cloudflare.com and sign up.
2. Open **Workers & Pages**, create a **Pages** project and connect it to this GitHub repository.
3. Choose the branch that holds this work. Leave the build command empty. Set the build output folder to `trip-studio/web`.
4. Press **Deploy**. You get an address such as `https://your-name.pages.dev`.

## 3. Tell Supabase about the website

In Supabase, open **Authentication**, then **URL Configuration**. Put your website address in **Site URL**, and add the same address followed by `/**` under **Redirect URLs**.

## 4. Email codes

1. In **Authentication**, then **Emails**, open the **Magic Link** and **Confirm signup** templates. In both, replace the link with this line and save:
   `Your Trip Studio code is {{ .Token }}`
2. Supabase's built-in email is only for testing: it sends very few messages and may reach only your own team. Before launch, connect an email service under **SMTP Settings**.

## 5. Google sign-in

Under **Authentication**, then **Providers**, open **Google**. Supabase shows a callback address and links to the steps for getting a Client ID and secret from Google Cloud. Paste both into Supabase, not into this project. Until this is done, set `google: false` in `config.js` to hide the button.

## 6. Check it

1. Open the website, add a few photos and press **Save trip**.
2. Open it on another device, sign in with the same account and open the trip.
3. Sign in with a different account. **My trips** must be empty.
