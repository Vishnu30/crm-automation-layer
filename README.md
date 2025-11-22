# Crypto CRM Automation Layer — Final Static Prototype

This is a clean, production-style static prototype of a **CRM automation layer** for a crypto exchange (e.g., CoinDCX).

## What it does

- Maps **Signal → Segment → Goal → Multi-step Playbook**.
- Contains crypto-specific automations:
  - KYC stuck
  - Deposit but no trade
  - UPI failures
  - Market dips
  - Dormant high-value traders
  - Referral joined but inactive
  - Large withdrawal risk flags
  - New trader education series
- Adds an *intelligence layer*:
  - **Global stats**: number of automations, unique signals, average steps.
  - **Channel intensity scoring**: Low / Medium / High based on step count.
  - **Overlap detection**: finds flows hitting the same segment & goal/category.
  - **Configurator**: takes goal, category & risk appetite and recommends a flow.
  - **JSON export**: exports a platform-agnostic automation contract including intelligence metadata.

## Files

- `index.html` — layout and three sections (Quick, Configurator, Export).
- `styles.css` — crypto-style dark theme, responsive.
- `app.js` — automation library + logic (cleaned, no duplicate blocks).
- `README.md` — this file.

## Run locally

1. Open `index.html` directly in the browser, **or**:
2. Use a local server for a cleaner experience:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

## Deploy on GitHub Pages

1. Create a public repo (e.g. `crm-automation-layer`).
2. Add these four files in the repository **root**.
3. In GitHub: Settings → Pages → Deploy from branch → `main` → root (`/`).
4. After it builds, your static CRM automation layer will be live.

