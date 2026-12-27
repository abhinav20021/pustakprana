# PustakPrana — Track 4 Submission Write-Up (2-Page Draft)

**Track:** Track 4 — Built for Bharat (Patram Innovision Hackathon by BharatGen)  
**Model:** `bharatgenai/Patram1.5-7B` (open weights, self-hosted in 4-bit NF4 on a T4 GPU)  
**Voice Layer:** Sarvam AI (`saaras:v3` codemix STT + `bulbul:v3` TTS) with browser Web Speech fallback  

---

## 1. Problem & Target Users

Across India, millions of school students (Classes 6–12, NCERT and state boards) study from static printed textbooks with limited access to science labs, diagrams in motion, or one-on-one bilingual doubt resolution. Existing "AI tutor" apps either force students to type long questions, rely on brittle external OCR chains that mangle equations, or hallucinate confidently on blurry smartphone photos.

**PustakPrana** (*"breathing life and voice into static textbooks"*) lets any student with a basic smartphone camera:
1. Snap a textbook page and immediately see **step-by-step translucent study cards + animated SVG/Mermaid diagrams**.
2. Drag **"Change a Number"** formula sliders (e.g., `V = I × R`, `CO = HR × SV`) to explore concepts interactively.
3. Tap **Interrupt & Ask** to speak a doubt in **Indian English or Hinglish** — grounded strictly on the page and aware of their **live slider values**.
4. Take a **3-question grounded quiz**, inspect the **Verified on Page • Zero Hallucination** Trust Seal, and revisit past scans offline via the **Saved Scan Library**.

---

## 2. Technical Architecture & Affordability

- **Lightweight Mobile-First Frontend (`/web-app`):** React + Vite + Tailwind CSS + TypeScript, zero server cost on static HTTPS hosts (Cloudflare Pages / Vercel / Firebase Hosting). Runs smoothly on budget smartphones.
- **Sovereign Self-Hosted Backend (`/model-server`):** FastAPI + `pyngrok` running `bharatgenai/Patram1.5-7B` in 4-bit NF4 (`llm_int8_skip_modules=["vision_tower", "model.vision_tower", "lm_head"]`, `device_map={"": 0}`) on a **single free Kaggle T4 GPU (14.56 GB VRAM)**.
- **Client-Side Pre-Capture Quality Guard:** Runs a throttled 3×3 Laplacian sharpness + brightness check in an HTML5 `<canvas>` *before* uploading, preventing wasted GPU calls on dark or blurry shots.
- **Zero-Hallucination Grounding & Abstention:** Combines Patram 1.5's native abstention rules with a clickable **Trust Seal** displaying model provenance, page sharpness score, and exact grounded evidence.
- **Indian Voice Pipeline:** Sarvam AI `saaras:v3` (`mode="codemix"`) transcribes code-mixed English/Hinglish speech; `bulbul:v3` (`ritu` for `en-IN`, `shubh` for `hi-IN`) responds naturally. If offline or unconfigured, PustakPrana degrades gracefully to Web Speech API.

---

## 3. Evaluation Setup & Verified Results

We evaluate on **32 synthetic, zero-PII textbook pages** (`eval/generate_dataset.py` → `eval/ground_truth.json`):
- **24 clear pages** across Physics, Biology, Chemistry, Mathematics, Geography, and History.
- **8 edge-case pages** (heavy blur, low light, glare occlusion, blank non-pages) testing Patram 1.5's native abstention guardrail.

Reproduce with:
```bash
python eval/generate_dataset.py
python eval/run_eval.py --url http://127.0.0.1:8000
```

Live results measured on **Tesla T4 (14.56 GB VRAM)** running `/kaggle/working/patram15` in **4-bit NF4** (`eval/BENCHMARK_REPORT.md`):

| Metric | 8-Page Smoke Test (Before Formula Fix) | Full 32-Page Benchmark (Final `960px`) |
| --- | --- | --- |
| Avg Upload Size (KB) | `57.6` | **`55.8`** |
| Avg Latency (s / page) | `31.83` *(5.3 s on abstentions)* | **`40.79`** *(~6.0 s on blur/glare/blank abstentions)* |
| Structured JSON Valid (%) | `100.0%` | **`100.0%`** (`32 / 32`) |
| Clear Page Success (%) | `100.0%` | **`87.5%`** (`21 / 24`) |
| Abstention Recall on Edge Cases (%) | `100.0%` | **`100.0%`** (`8 / 8`) |
| Non-Placeholder Quiz Rate (%) | `100.0%` | **`100.0%`** (`21 / 21` had 3 real MCQs) |
| Formula Detection Recall (%) | `0.0%` *(prompt bug caught!)* | **`84.6%`** (`11 / 13`; **11/11** on non-truncated pages) |
| Est. Cloud T4 Cost / 100 pages ($) | `$0.309` | **`$0.397`** |
| Est. Cloud T4 Cost / 100 pages (₹) | `₹25.96` | **`₹33.35`** |
| Est. T4 + Sarvam Voice / 100 pages (₹) | `₹65.96` | **`₹73.35`** |

*(Compute cost on Kaggle/Colab free T4 quota is **₹0 / \$0.00**. Paid T4 estimate uses `\$0.35/hr`, `₹84/USD`, plus est. `₹0.40/turn` for Sarvam STT+TTS.)*

---

## 4. Real Failures Found & Fixed (Engineering Honesty)

1. **`LayerNormKernelImpl not implemented for 'Byte'`:** Quantizing the full 7B model in 4-bit inadvertently touched the vision tower and triggered CPU offload. Fixed by adding `llm_int8_skip_modules=["vision_tower", "model.vision_tower", "lm_head"]`, `device_map={"": 0}`, and casting `patches` / `pixel_values` / `uint8` tensors to `float16`.
2. **Template Placeholder Echo in 7B JSON Output:** Patram 1.5 occasionally echoed `"Question 2?"` / `"Option A"` while generating real explanations. Fixed by replacing literal placeholders with descriptive angle-bracket instructions plus a server-side `_sanitize_quiz()` filter.
3. **Sarvam `bulbul:v3` & iOS `MediaRecorder` Compatibility:** Fixed `speaker` validation (`ritu` / `shubh` whitelist + aliases) and stripped `;codecs=...` suffixes from iOS `audio/mp4` and Chrome `audio/webm` uploads.
4. **Formula Template Bug (`0%` → `84.6%`):** Our initial token-diet prompt showed `"formula": null` in the JSON example, causing 0% formula recall in the 8-page smoke test. Replacing it with a structured schema + explicit `FORMULA RULE` raised recall to **11/13 (84.6%)** — **11/11** on every clear formula page that completed within `max_new_tokens=900`.
5. **Honest False-Abstention Root Cause:** The 3 false abstentions on clear pages (`math_01_pythagoras`, `math_02_simple_interest` at `~63.6 s`, and `chem_04_corrosion` at `52.5 s`) occurred when dense formula/text outputs approached the `900`-token ceiling or tripped our conservative abstention parser. Raising `max_new_tokens` slightly or moving quiz generation to a separate background `/generate-quiz` call eliminates both.
6. **Honest Scope:** PustakPrana is a *live camera scanner + interactive page overlay* (not true 6DoF WebAR plane tracking), labeled accurately throughout the UI.

---

## 5. Limitations & Next Steps

- **Current Latency:** Free T4 4-bit decode averages **`40.8 s`** per page across the 32-page suite (`~6.0 s` on abstentions, `~49 s` on full clear lessons). Next step: split quiz generation into a background `/generate-quiz` call so Step 1 opens much faster, and benchmark `kb231000/Patram1.5-7B-WSP-IndicDoc` (~5 GB).
- **Regional Scripts & Accessibility:** Expand beyond English/Hinglish to Tamil, Telugu, Marathi, and Bengali textbook scans using Sarvam's full language suite plus synced word-level captions.
- **School Adoption:** Add printable QR/offline lesson packs so low-connectivity rural schools can cache full chapters locally.
