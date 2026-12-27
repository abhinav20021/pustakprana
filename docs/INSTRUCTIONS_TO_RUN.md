# PustakPrana — Instructions to Run

## 1. Try the Hosted Web App (No Setup Needed)
Open the **Demo Link** (HTTPS URL):
- `/` — Landing page & feature showcase
- `/scan?sim=1` — Instant interactive **Physics: Ohm's Law** sample (works offline, no camera or GPU required)
- `/scan?sim=biology` — Instant **Biology: Human Heart** sample
- `/scan?sim=blurry` — Instant **Zero-Hallucination Abstention** demo
- `/scan` — Live rear-camera textbook scanner (uses **Demo Mode** if no GPU URL is configured)

## 2. Run the Web App Locally (CPU-only laptop friendly)
Prerequisites: **Node.js 20+** and **npm**.
```bash
cd web-app
npm install
npm run dev
```
Open the printed HTTPS URL (`https://localhost:5173`, or `https://<LAN-IP>:5173` on a phone over Wi-Fi — accept the self-signed dev cert once to unlock camera & mic).

Production build:
```bash
cd web-app
npm run build
```

## 3. Run the Patram 1.5 7B + Sarvam AI Backend on Kaggle GPU (Free T4)
1. Create a new Kaggle Notebook with **Accelerator -> GPU T4** and **Internet -> ON**.
2. Upload `model-server/Patram15_Kaggle_Server.ipynb`.
3. Under **Add-ons -> Secrets**, add:
   - `NGROK_AUTHTOKEN` (required for public HTTPS tunnel)
   - `SARVAM_API_KEY` (optional — enables Sarvam `saaras:v3` STT & `bulbul:v3` TTS; otherwise falls back to browser Web Speech)
   - `HF_TOKEN` (optional if repo requires auth)
4. Run Cells 1 through 5. Copy the printed `https://xxxx.ngrok-free.dev` URL.
5. In the PustakPrana web app, tap the **Settings** gear icon, paste the URL into **PATRAM_API_URL**, tap **Test /health**, and save. (Saved in `localStorage` — no rebuild required.)

## 4. Reproduce the 32-Page Track 4 Benchmark
Prerequisites: **Python 3.10+** with `pillow` and `httpx`.
```bash
pip install pillow httpx
python eval/generate_dataset.py
python eval/run_eval.py --url http://127.0.0.1:8000   # inside Kaggle
# or against your live ngrok URL from your laptop:
python eval/run_eval.py --url https://YOUR-URL.ngrok-free.dev
```
Outputs: `eval/pages/*.png` (32 synthetic zero-PII pages), `eval/ground_truth.json`, `eval/results.json`, and `eval/BENCHMARK_REPORT.md`.
