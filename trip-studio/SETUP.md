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
3. Choose the branch that holds this work, then set:
   - **Build command**: leave empty
   - **Root directory** (under advanced settings): `trip-studio`
   - **Build output directory**: `web`
4. Press **Deploy**. You get an address such as `https://your-name.pages.dev`.

### Storage for full-size photos and videos

1. In Cloudflare, open **R2** and turn it on. Cloudflare asks for a payment card even though the first 10 GB are free.
2. Create a bucket, for example `trip-media`. Leave public access **off**.
3. Open your Pages project, then **Settings**, then **Bindings**. Add an **R2 bucket** binding: variable name `MEDIA`, bucket `trip-media`.
4. In the same Settings, under **Variables and Secrets**, add:
   - `SUPABASE_URL`: your Project URL
   - `SUPABASE_SECRET_KEY`: the **secret** key from Supabase (older projects call it **service_role**). Choose type **Secret**. Paste it only here. Never put it in chat, in `config.js` or in GitHub.
5. Deploy again. Open `https://your-address/api/status`. It should show `{"on":true}`.

Until this is done, the website still works and saves small copies only.

**Share links** need step 4 above (the two values), but not the bucket. If you ran `setup.sql` before share links existed, run it again. It is safe to run twice.

**Group trips** (everyone adds photos through one link) also need step 4, and the newest `setup.sql`. Run it again if you ran an older one. Photos your group adds count towards the space of the person who made the link. Without the bucket, only small copies are saved, so films look softer.

**Space per person** is 2 GB. To give someone more, add a row to the `storage_limits` table in Supabase with their user ID and the number of bytes (100 GB is `100000000000`).

**Bills:** set a billing notification in Cloudflare before you invite people.

**Backup:** R2 is one copy. Before launch, arrange a second one.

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
3. Choose **Save full size**, then open the trip on the other device and play a video.
4. Press **Share**, create a link, and open it in a private window without signing in. You should see the trip but no Save button. Turn the link off and reload: it should say the link has ended.
5. Send yourself a link in WhatsApp. It should show the trip's name and a picture.
6. Sign in with a different account. **My trips** must be empty.
5. Open the link on a phone, press **Add your photos**, type a name and add two photos. They should appear on the first device within about 15 seconds, or up to a minute if the page has been sitting idle.
6. Add a photo that was forwarded on WhatsApp. The page should ask where it was taken, or place it using other photos from the same time.
