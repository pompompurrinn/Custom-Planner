MY PLANNER — OFFLINE PWA STARTER

WHAT THIS IS
A first working version of a personal planner PWA. It includes:
- Daily task list with optional times, completion, drag-and-drop ordering, moving tasks, copying another day's tasks, and saving templates.
- Monthly calendar with events, tasks and tracker-entry indicators.
- Custom trackers (checklist, documentation/log, rating, and custom text fields).
- Local IndexedDB storage.
- Export/import JSON backup.
- Changeable themes and accent colour.
- Service worker caching for offline use.

IMPORTANT
This is a starter build, not a fully hardened production app. Test it and export backups regularly.
Browser/PWA storage can be cleared by iOS or by deleting website data. Export backups to your Mac/iCloud Drive/Files.
A PWA is not a native iOS app. Some native features, such as dependable background reminders and home-screen widgets, are limited.
Data is stored in the browser storage on the device where you use the app. It does not automatically sync between devices.

HOW TO TEST ON YOUR MAC
1. Unzip the folder.
2. Open Terminal and change directory into this folder.
3. Run: python3 -m http.server 8000
4. Open http://localhost:8000 in Safari or Chrome on your Mac.
5. For offline testing, open the app once while online, then use browser dev tools/network offline mode or disconnect the Mac from Wi-Fi.

HOW TO INSTALL ON IPHONE
A PWA must be served from HTTPS (or localhost) for service workers. Do not try to install by opening index.html directly.
1. Publish the folder to a free HTTPS static host (for example GitHub Pages) or run a temporary HTTPS server accessible to your iPhone.
2. Open the HTTPS address in Safari on the iPhone.
3. Let it load fully while online.
4. Tap Share -> Add to Home Screen. If offered, enable Open as Web App.
5. Open it from the Home Screen while online once more so the service worker caches all app files.
6. Test in Airplane Mode.
The host is only needed for the initial visit and future app updates; the cached app can run offline.

FREE HOSTING
GitHub Pages can host static files free for a public repository. If you use it, note that anyone who knows the public site URL can access the app shell. The planner records themselves are stored locally in the browser and are not uploaded to GitHub. Do not put personal records or backups in the repository.
For private source code, keep a local copy on your Mac; public static hosting does not mean your local IndexedDB data is public.

BACKUP
Use My data -> Export all my data. Keep the downloaded JSON backup somewhere safe. Importing a backup replaces the current local planner data.
