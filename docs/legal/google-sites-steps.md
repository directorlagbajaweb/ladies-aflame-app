# Publishing the three pages on Google Sites

You need: a computer with a web browser, and the Google account
**ladiesaflame.app@gmail.com**. It takes about 30 minutes. Google Sites is
free. Google changes its menus now and then: if a button has moved, look for
the same words nearby.

It is now live (published with the site name **ladiesaflameapp**). The result
is one site with a home page and three public pages:

- https://sites.google.com/view/ladiesaflameapp/home

- https://sites.google.com/view/ladiesaflameapp/privacy
- https://sites.google.com/view/ladiesaflameapp/Terms
- https://sites.google.com/view/ladiesaflameapp/delete-account

The app's Sign up screen already links to the first two, so publish them
before testers use the app.

## Before you start

1. The placeholders are already filled in (Ladies Aflame Ministry, age 18,
   Supabase region West US (North California), effective date 9 December
   2026). If any of these changes, edit the files first.
2. Ideally, have someone with legal knowledge read the privacy policy and
   terms first.

The files are written in Markdown (`#` marks a heading, `**…**` bold text).
Google Sites doesn't read Markdown, so in step 4 you'll paste plain text and
turn the headings into headings by hand. To get clean text, open the file in a
Markdown viewer (for example the preview in VS Code: open the file, then press
Cmd+Shift+V) and copy from the preview; that keeps headings and bold text, and
drops the `#` and `**` marks.

## 1. Create the site

1. Sign in to Google as **ladiesaflame.app@gmail.com** (check the account
   picture at the top right).
2. Go to **sites.google.com**.
3. Under "Start a new site", click **Blank site**.
4. At the top left, click **Untitled site** and name it **Ladies Aflame**.
   (This is only the file name in your Drive.)
5. Click the large title on the page header ("Your page title") and type
   **Ladies Aflame**.

## 2. Make the pages

The home page always lives at the site's main address, so it stays a short
welcome page, and the three documents are pages of their own.

1. On the right, open the **Pages** tab. The first page is **Home**: leave it.
2. Click **+** (at the bottom of the Pages tab), then **New page**. Name it
   **Privacy Policy**. Open **Advanced** (or **Custom path**) and set the path
   to **privacy**. Click **Done**.
3. Click **+** again, **New page**: **Terms of Use**, path **Terms** (with a
   capital T, as the live site has it). **Done**.
4. Click **+** again, **New page**: **Delete your account**, path
   **delete-account**. **Done**.
5. Open **Home** and add one short paragraph, for example: "Ladies Aflame is a
   free app for daily devotionals, the King James Bible and Bible stories.
   Questions: ladiesaflame.app@gmail.com". The three pages appear in the
   site's menu by themselves.

## 3. Choose a calm look

1. On the right, open **Themes** and choose **Simple** (or any plain theme).
2. For each page, click the page header picture and choose **Title only**, so
   the text starts at the top.

## 4. Paste each document

For each page (open it from the **Pages** tab):

1. Click in the empty area below the header and paste the copied text
   (Cmd+V).
2. Check the headings: select each heading line (for example "What we
   collect if you create an account") and choose **Heading** from the text
   style menu. Use **Title** for the very first line, or delete it since the
   page header already shows the title.
3. Check the email address and the web addresses: select each one, click the
   **link** button (🔗) and paste the same address, so they can be tapped.
   For the email, the link is `mailto:ladiesaflame.app@gmail.com`.
4. Read the page through once for any leftover `#`, `**` or `[`.

Paste `privacy-policy.md` on **Privacy Policy**, `terms.md` on **Terms of
Use**, and `delete-account.md` on **Delete your account**.

## 5. Publish

1. Click **Publish** (top right).
2. Web address: type **ladiesaflameapp**, so the site lives at
   `sites.google.com/view/ladiesaflameapp`. If Google says it's taken, stop and
   tell me: the app's links and the Play Console entries must then use the
   name you choose instead.
3. Click **Manage** next to "Who can view my site" and make sure it says
   **Anyone** (public). Under "Search settings", you can leave search engines
   allowed.
4. Click **Publish**.

## 6. Check

On your phone, **not signed in to Google** (use a private browser tab), open
each address:

- https://sites.google.com/view/ladiesaflameapp/privacy
- https://sites.google.com/view/ladiesaflameapp/Terms
- https://sites.google.com/view/ladiesaflameapp/delete-account

Each should open its page, readable on a small screen, with no sign-in
request. Then, in the app (Expo Go is fine): **Sign up** → tap **Terms** and
**Privacy Policy** at the bottom: each should open its page.

## Later changes

Edit the page in Google Sites and click **Publish** again; the addresses stay
the same. Change the effective date at the top of the page when the
privacy policy or terms change.

When the ministry has its own domain, the final pages move there; the app's
links (`src/content/legal.ts`) and the Play Console URLs then change to the
new addresses (RELEASE-CHECKLIST.md, Accounts → Needs the domain).
