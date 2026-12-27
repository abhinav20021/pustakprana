# PustakPrana — Track 4 Benchmark Report

- **Model:** `/kaggle/working/patram15`
- **Device:** `Tesla T4` (14.56 GB VRAM)
- **4-bit Quantized:** `True`
- **Dataset:** `32` synthetic NCERT-style textbook pages (clear + blur/dark/glare/blank edge cases)

## Summary Comparison

| Metric | PustakPrana Optimized (960px) |
| --- | --- |
| Avg Upload Size (KB) | 55.8 |
| Avg Latency (s / page) | 40.79 |
| Structured JSON Valid (%) | 100.0 |
| Clear Page Success (%) | 87.5 |
| Abstention Recall on Edge Cases (%) | 100.0 |
| Non-Placeholder Quiz Rate (%) | 100.0 |
| Formula Detection Recall (%) | 84.6 |
| Est. Cloud T4 Cost / 100 pages ($) | 0.397 |
| Est. Cloud T4 Cost / 100 pages (₹) | 33.35 |
| Est. T4 + Sarvam Voice / 100 pages (₹) | 73.35 |

> **Free-tier cost:** On Kaggle / Colab free T4 GPUs, compute cost is **$0.00 (₹0)**.
> **Paid T4 assumption:** `$0.35/hr` (`₹84.0/USD`) plus est. Sarvam STT/TTS (`₹0.40/turn`).

## Reproducibility
```bash
python eval/generate_dataset.py
python eval/run_eval.py --url http://127.0.0.1:8000 --compare-baseline
```
