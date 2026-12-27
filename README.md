# PustakPrana — Bring Any Textbook Page to Life

**PustakPrana** is a focused, mobile-first MVP inspired by the textbook lesson pipeline of `living-textbook`, powered by **BharatGen's `Patram 1.5 7B`** vision-language document model hosted on a free Kaggle GPU notebook.

```mermaid
flowchart LR
    Phone["Mobile Browser<br/>Live Camera / ?sim=1"] --> App["PustakPrana Web App<br/>(React + Vite + Tailwind)"]
    App --> Voice["Web Speech API<br/>(en-IN / hi-IN Barge-In)"]
    App -- "PATRAM_API_URL<br/>(localStorage / .env)" --> Ngrok["pyngrok HTTPS Tunnel"]
    Ngrok --> API["Kaggle FastAPI<br/>/health • /analyze-page • /ask-tutor"]
    API --> Patram["BharatGen Patram 1.5 7B<br/>(+ WSP-IndicDoc T4 option)"]
    App -. "Offline / Demo Fallback" .-> Sim["Pre-loaded NCERT Pages<br/>(Physics • Biology • Blurry)"]
```

---

## 5 Core MVP Features

1. **Smart Camera Scanner + Simulated Mode (`/scan?sim=1`)**
   - Full-screen rear camera viewfinder (`getUserMedia`, `facingMode: "environment"`) with corner alignment guides and a **"Bring Page to Life"** capture button.
   - Open `/scan?sim=1` (or tap **Try Sample NCERT Page**) to run the entire scanner flow on a laptop without a camera.
2. **Animated Diagram & Step-by-Step Paper Overlay**
   - Keeps the captured textbook photo visible behind translucent visual overlay cards.
   - Animates an SVG diagram (or Mermaid diagram for live Patram scans) in sync with each narrated step.
3. **Interruptible Voice Tutor (Barge-In)**
   - Reads each step aloud using Web Speech API (`speechSynthesis`, preferring `en-IN` / `hi-IN`).
   - Floating **"Interrupt & Ask"** mic button (`SpeechRecognition`) immediately stops narration, listens to your spoken question, sends it with the page image to `/ask-tutor`, speaks the answer aloud, and lets you resume the lesson.
4. **"Change a Number" Interactive Formula Widget**
   - When a formula is detected (e.g., $V = I \times R$ or $F = m \times a$), interactive range sliders update the live calculated result and visual bar instantly.
5. **3-Question Page Quiz + Abstention Guardrail**
   - **"Take 3-Question Quiz"** drawer generated strictly from the scanned page with instant scoring and grounded explanations.
   - When Patram returns `abstained: true` (blurry scan or off-page question), PustakPrana shows a clear amber **"Page Unclear — Please Rescan"** card instead of guessing.

---

## Quick Start

### 1. Run `/web-app` Locally (CPU-only laptop friendly)

```bash
cd web-app
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` (or `http://localhost:5173/scan?sim=1` for instant simulated mode).

> **Tip:** You can paste your live Kaggle `ngrok` URL anytime inside the app's **Settings** gear modal (saved to `localStorage`) — no rebuild required.

### 2. Launch `/model-server` on Kaggle GPU (Free T4)

1. Create a new Kaggle Notebook and set **Accelerator → GPU T4** and **Internet → ON**.
2. Upload `model-server/Patram15_Kaggle_Server.ipynb` (or copy `model-server/patram_server.py`).
3. Add a Kaggle Secret named `NGROK_AUTHTOKEN` (from [dashboard.ngrok.com](https://dashboard.ngrok.com/get-started/your-authtoken)). Add `HF_TOKEN` if needed.
4. Run all cells. The default model is `bharatgenai/Patram1.5-7B` (auto-loaded in 4-bit NF4 on 16 GB T4). For an even lighter 5 GB footprint, uncomment `kb231000/Patram1.5-7B-WSP-IndicDoc` in cell 3.
5. Copy the printed `https://xxxx.ngrok-free.app` URL into **PustakPrana → Settings → Patram API URL** and tap **Test Connection**.

---

## API Contract (`/model-server`)

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/health` | `GET` | Returns `{ status, ready, model_id, device, vram_gb }` |
| `/analyze-page` | `POST` | Multipart `file` (+ optional `hint`) → structured `steps`, `mermaid_diagram`, `formula`, `quiz`, `abstained` |
| `/ask-tutor` | `POST` | Multipart/form `question`, `page_context`, `file` (or JSON `payload`) → grounded `answer`, `grounded_quote`, `abstained` |

All frontend fetches automatically include `ngrok-skip-browser-warning: true` so ngrok's free interstitial page never breaks API responses.
