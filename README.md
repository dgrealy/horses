# Little Horses: TV + phones

## Put it online (free Cloudflare and GitHub accounts)
1. **GitHub:** create a new private repository. Choose "uploading an existing file" and drag in everything from this folder, keeping the `public` and `functions` folders.
2. **Cloudflare database:** Storage & Databases > D1 > Create, name it `little-horses`. Open its **Console**, paste the contents of `schema.sql` and run it. If it only runs one line, run the lines one at a time.
3. **Get your key:** in the same console run `SELECT v FROM settings WHERE k='key';` and copy the result.
4. **Cloudflare Pages:** Workers & Pages > Create > Pages > Connect to Git > pick the repository. Framework preset: None. Build command: leave empty. Build output directory: `public`.
5. **Connect the database:** in the Pages project, Settings > Bindings > Add > D1 database. Variable name `DB`, database `little-horses`. Then redeploy (Deployments > Retry deployment).

Cloudflare's menu names change now and then; look for the closest match.

## Play
- **On the TV's browser:** open `https://YOUR-SITE.pages.dev/tv`. It shows a QR code; scan it with a phone that has already joined and tap **Yes, connect it**.
- The first phone needs the key: open `https://YOUR-SITE.pages.dev/?k=YOURKEY` on it once. Other phones scan the QR code on the TV.
- On each phone, enter a name, pick a colour, press **Start game**. Empty colours are bots.
- Optional: in the phone browser, "Add to Home Screen".

## Check once on your phones
- Scanning opens the game, not "Scan the QR code".
- After Add to Home Screen, the icon still opens the game (important on iPhone).
- Lock the phone mid-game, unlock: you keep your colour.

## Change the key (locks everyone out until they scan again)
`UPDATE settings SET v=lower(hex(randomblob(12))) WHERE k='key';`, then reopen the TV page with the new key.

There is one game per site. Anyone with the link or QR code can join it.
