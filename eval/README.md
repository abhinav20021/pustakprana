# PustakPrana Evaluation Kit (Track 4)

Generates **32 synthetic, zero-PII textbook pages** (24 clear across 6 subjects + 8 blurry/dark/glare/blank abstention edge cases) and runs a **single reproducible benchmark script** measuring accuracy, JSON validity, quiz placeholder rate, abstention recall, latency, and estimated cost per 100 pages.

## 1. Generate the 32-Page Dataset
```powershell
# Locally (Python 3.13+ with Pillow)
py -m pip install pillow httpx
py eval/generate_dataset.py
```

## 2. Run the Benchmark
Fastest — **inside Kaggle** directly beside your running server:
```bash
python eval/run_eval.py --url http://127.0.0.1:8000 --compare-baseline
```

Or **from your laptop** against your live Kaggle `ngrok` URL:
```powershell
py eval/run_eval.py --url https://YOUR-URL.ngrok-free.app --compare-baseline
```

Quick 8-page smoke test first:
```powershell
py eval/run_eval.py --url https://YOUR-URL.ngrok-free.app --limit 8
```

## Outputs
- `eval/pages/*.png` — 32 generated textbook test pages
- `eval/ground_truth.json` — labeled ground-truth manifest
- `eval/results.json` — raw per-page benchmark measurements
- `eval/BENCHMARK_REPORT.md` — clean summary table ready to paste into `docs/SUBMISSION_WRITEUP.md`
