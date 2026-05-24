# Legal docs

These are draft templates — **have them reviewed by a lawyer before launch**,
especially the limitation-of-liability and governing-law clauses.

## What to do before submitting to App Store

1. Replace `[INSERT LAUNCH DATE]` and `[INSERT JURISDICTION]` placeholders.
2. Host the two files at the URLs the app links to:
   - `privacy-policy.md` → **https://simransachdeva.com/pikpik/privacy**
   - `terms-of-use.md` → **https://simransachdeva.com/pikpik/terms**
3. The URLs are defined in `constants/config.ts` under `URLS`. If you host at
   different paths, update that file.
4. In App Store Connect, set the "Privacy Policy URL" field to the same URL.
5. The paywall in the app shows tappable "Terms of Use" and "Privacy Policy"
   links — verify they open the live URLs on a real device before submission.

## Quick hosting options

- GitHub Pages (free): point `pikpik.app` at a GitHub repo, convert these to
  HTML (or use a Jekyll/Hugo theme).
- Vercel / Netlify (free tier): drop the markdown into a Next.js or static
  site and deploy.
- Notion or Carrd: paste the content in, set the custom domain.
