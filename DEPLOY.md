# Deploy on Render (Blueprint)

1. Push this repo to GitHub (the `.env` file must NOT be committed; it is already in .gitignore).
2. render.com -> New -> Blueprint -> pick the repo -> it reads `render.yaml`.
3. When asked, fill in:
   - STAFF_EMAIL / STAFF_PASSWORD: your dashboard login (created automatically on first start)
   - TELEGRAM_BOT_TOKEN / LLM_API_KEY: only for the bot (or delete the bot block in render.yaml to skip it)
4. Click Apply and wait for the build (about 5-10 min).
5. Open `https://chat-order-dashboard.onrender.com` (or the URL Render shows for the dashboard) and log in.

If Render added a suffix to a service name, the URLs in render.yaml are wrong. In the Render dashboard,
set these variables to the REAL URLs, then redeploy the dashboard (clear build cache):
- API service:       BETTER_AUTH_URL, DASHBOARD_URL  = dashboard URL
- Dashboard service: API_URL = API URL; NEXT_PUBLIC_APP_URL, BETTER_AUTH_URL = dashboard URL
- Bot service:       API_BASE_URL = API URL
