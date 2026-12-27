"""
PustakPrana — Track 4 Reproducible Evaluation & Baseline Benchmark Script
Runs the 32-page dataset (eval/ground_truth.json) against /analyze-page and /health,
measures accuracy, JSON validity, quiz placeholder rate, abstention safety, speed,
and estimated operating cost per 100 pages, and compares against an unoptimized baseline.

Usage (on Kaggle right beside your running server — fastest!):
  python eval/run_eval.py --url http://127.0.0.1:8000

Usage (from your local laptop against your live Kaggle ngrok URL):
  py eval/run_eval.py --url https://your-url.ngrok-free.app

Quick smoke test (first 6 clear + 2 edge pages):
  py eval/run_eval.py --url https://your-url.ngrok-free.app --limit 8

Outputs:
  eval/results.json
  eval/BENCHMARK_REPORT.md
"""

from __future__ import annotations

import argparse
import io
import json
import re
import time
from pathlib import Path
from typing import Any

import httpx
from PIL import Image

EVAL_DIR = Path(__file__).resolve().parent
PAGES_DIR = EVAL_DIR / "pages"
GROUND_TRUTH_PATH = EVAL_DIR / "ground_truth.json"
RESULTS_PATH = EVAL_DIR / "results.json"
REPORT_PATH = EVAL_DIR / "BENCHMARK_REPORT.md"

PLACEHOLDER_Q = re.compile(r"^(question\s*\d*\??|\.\.\.|your question.*)$", re.IGNORECASE)
PLACEHOLDER_OPT = re.compile(r"^(option\s*[a-d1-4]|choice\s*[a-d1-4]|\.\.\.)$", re.IGNORECASE)

# Reference pricing assumptions (transparent, editable for submission write-up)
T4_USD_PER_HOUR = 0.35       # Typical rented cloud T4 ($0 on free Kaggle/Colab quota)
INR_PER_USD = 84.0
SARVAM_STT_INR_PER_CALL = 0.15   # Est. ~5s spoken student question
SARVAM_TTS_INR_PER_CALL = 0.25   # Est. ~2 sentences spoken answer


def resize_to_jpeg(path: Path, max_side: int | None, quality: int = 82) -> bytes:
    img = Image.open(path).convert("RGB")
    if max_side and max(img.size) > max_side:
        img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=quality)
    return buf.getvalue()


def has_real_quiz(quiz: Any) -> bool:
    if not isinstance(quiz, list) or len(quiz) == 0:
        return False
    for q in quiz:
        if not isinstance(q, dict):
            return False
        qt = str(q.get("question") or "").strip()
        opts = [str(o).strip() for o in (q.get("options") or [])]
        if not qt or PLACEHOLDER_Q.match(qt):
            return False
        if len(opts) < 2 or all(PLACEHOLDER_OPT.match(o) for o in opts):
            return False
    return True


def evaluate_pass(
    client: httpx.Client,
    base_url: str,
    samples: list[dict[str, Any]],
    max_side: int | None,
    label: str,
) -> dict[str, Any]:
    rows: list[dict[str, Any]] = []
    headers = {"ngrok-skip-browser-warning": "true"}

    print(f"\n=== Running pass: {label} ({len(samples)} pages, max_side={max_side}) ===", flush=True)
    for idx, item in enumerate(samples, 1):
        img_path = PAGES_DIR / item["file"]
        payload_bytes = resize_to_jpeg(img_path, max_side=max_side)
        upload_kb = round(len(payload_bytes) / 1024, 1)

        t0 = time.perf_counter()
        ok_http = False
        data: dict[str, Any] = {}
        err_msg = ""
        try:
            resp = client.post(
                f"{base_url}/analyze-page",
                headers=headers,
                files={"file": (item["file"].replace(".png", ".jpg"), payload_bytes, "image/jpeg")},
                data={"hint": ""},
            )
            ok_http = resp.status_code == 200
            if ok_http:
                data = resp.json()
            else:
                err_msg = f"HTTP {resp.status_code}: {resp.text[:160]}"
        except Exception as exc:
            err_msg = str(exc)

        wall_s = round(time.perf_counter() - t0, 2)
        abstained = bool(data.get("abstained")) if ok_http else False
        steps = data.get("steps") or []
        quiz = data.get("quiz") or []
        has_formula = data.get("formula") is not None
        valid_structured = bool(ok_http and (abstained or (isinstance(steps, list) and len(steps) >= 1 and data.get("title"))))
        quiz_clean = has_real_quiz(quiz) if (ok_http and not abstained) else None

        row = {
            "id": item["id"],
            "category": item["category"],
            "expected_abstain": item["expected_abstain"],
            "expected_formula": item["expected_formula"],
            "ok_http": ok_http,
            "wall_s": wall_s,
            "upload_kb": upload_kb,
            "abstained": abstained,
            "abstain_correct": (abstained == item["expected_abstain"]) if ok_http else False,
            "valid_structured": valid_structured,
            "steps_count": len(steps) if isinstance(steps, list) else 0,
            "quiz_count": len(quiz) if isinstance(quiz, list) else 0,
            "quiz_no_placeholders": quiz_clean,
            "has_formula": has_formula,
            "sharpness": data.get("sharpness"),
            "error": err_msg or None,
        }
        rows.append(row)
        status = "OK" if ok_http else f"ERR ({err_msg})"
        print(
            f"  [{idx:02d}/{len(samples):02d}] {item['id']:<26} {wall_s:>5.2f}s  {upload_kb:>6.1f}KB  abstain={abstained!s:<5}  quiz={row['quiz_count']}  {status}",
            flush=True,
        )

    clear_rows = [r for r in rows if not r["expected_abstain"]]
    edge_rows = [r for r in rows if r["expected_abstain"]]
    formula_rows = [r for r in clear_rows if r["expected_formula"]]

    avg_s = round(sum(r["wall_s"] for r in rows) / max(1, len(rows)), 2)
    avg_kb = round(sum(r["upload_kb"] for r in rows) / max(1, len(rows)), 1)
    json_valid_pct = round(100 * sum(1 for r in rows if r["valid_structured"]) / max(1, len(rows)), 1)
    clear_pass_pct = round(100 * sum(1 for r in clear_rows if r["ok_http"] and not r["abstained"]) / max(1, len(clear_rows)), 1)
    abstain_recall_pct = round(100 * sum(1 for r in edge_rows if r["ok_http"] and r["abstained"]) / max(1, len(edge_rows)), 1)
    quiz_clean_rows = [r for r in clear_rows if r["quiz_no_placeholders"] is not None]
    quiz_clean_pct = round(100 * sum(1 for r in quiz_clean_rows if r["quiz_no_placeholders"]) / max(1, len(quiz_clean_rows)), 1)
    formula_recall_pct = round(100 * sum(1 for r in formula_rows if r["has_formula"]) / max(1, len(formula_rows)), 1)

    t4_cost_per_100_usd = round((avg_s * 100 / 3600) * T4_USD_PER_HOUR, 3)
    t4_cost_per_100_inr = round(t4_cost_per_100_usd * INR_PER_USD, 2)
    voice_cost_per_100_inr = round(100 * (SARVAM_STT_INR_PER_CALL + SARVAM_TTS_INR_PER_CALL), 2)

    return {
        "label": label,
        "max_side": max_side,
        "total_pages": len(rows),
        "avg_latency_s": avg_s,
        "avg_upload_kb": avg_kb,
        "structured_json_valid_pct": json_valid_pct,
        "clear_page_success_pct": clear_pass_pct,
        "edge_abstention_recall_pct": abstain_recall_pct,
        "quiz_non_placeholder_pct": quiz_clean_pct,
        "formula_detection_pct": formula_recall_pct,
        "est_cloud_t4_cost_100_pages_usd": t4_cost_per_100_usd,
        "est_cloud_t4_cost_100_pages_inr": t4_cost_per_100_inr,
        "est_with_sarvam_voice_100_pages_inr": round(t4_cost_per_100_inr + voice_cost_per_100_inr, 2),
        "rows": rows,
    }


def write_markdown_report(health: dict[str, Any], passes: list[dict[str, Any]]) -> None:
    lines = [
        "# PustakPrana — Track 4 Benchmark Report",
        "",
        f"- **Model:** `{health.get('model_id', 'bharatgenai/Patram1.5-7B')}`",
        f"- **Device:** `{health.get('device', 'unknown')}` ({health.get('vram_gb', '?')} GB VRAM)",
        f"- **4-bit Quantized:** `{health.get('quantized_4bit', '?')}`",
        f"- **Dataset:** `{passes[0]['total_pages']}` synthetic NCERT-style textbook pages (clear + blur/dark/glare/blank edge cases)",
        "",
        "## Summary Comparison",
        "",
        "| Metric | " + " | ".join(p["label"] for p in passes) + " |",
        "| --- | " + " | ".join("---" for _ in passes) + " |",
    ]

    metrics = [
        ("Avg Upload Size (KB)", "avg_upload_kb"),
        ("Avg Latency (s / page)", "avg_latency_s"),
        ("Structured JSON Valid (%)", "structured_json_valid_pct"),
        ("Clear Page Success (%)", "clear_page_success_pct"),
        ("Abstention Recall on Edge Cases (%)", "edge_abstention_recall_pct"),
        ("Non-Placeholder Quiz Rate (%)", "quiz_non_placeholder_pct"),
        ("Formula Detection Recall (%)", "formula_detection_pct"),
        ("Est. Cloud T4 Cost / 100 pages ($)", "est_cloud_t4_cost_100_pages_usd"),
        ("Est. Cloud T4 Cost / 100 pages (₹)", "est_cloud_t4_cost_100_pages_inr"),
        ("Est. T4 + Sarvam Voice / 100 pages (₹)", "est_with_sarvam_voice_100_pages_inr"),
    ]
    for title, key in metrics:
        lines.append(f"| {title} | " + " | ".join(str(p[key]) for p in passes) + " |")

    lines.extend([
        "",
        "> **Free-tier cost:** On Kaggle / Colab free T4 GPUs, compute cost is **$0.00 (₹0)**.",
        f"> **Paid T4 assumption:** `${T4_USD_PER_HOUR}/hr` (`₹{INR_PER_USD}/USD`) plus est. Sarvam STT/TTS (`₹{SARVAM_STT_INR_PER_CALL + SARVAM_TTS_INR_PER_CALL:.2f}/turn`).",
        "",
        "## Reproducibility",
        "```bash",
        "python eval/generate_dataset.py",
        "python eval/run_eval.py --url http://127.0.0.1:8000 --compare-baseline",
        "```",
    ])

    REPORT_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="PustakPrana Track 4 Benchmark Runner")
    parser.add_argument("--url", required=True, help="Base URL of Patram 1.5 server (e.g., http://127.0.0.1:8000 or https://xxx.ngrok-free.app)")
    parser.add_argument("--limit", type=int, default=0, help="Optional subset size for quick smoke test (0 = all 32 pages)")
    parser.add_argument("--compare-baseline", action="store_true", help="Also run an unoptimized 1280px baseline pass for comparison")
    parser.add_argument("--timeout", type=float, default=150.0, help="Per-request HTTP timeout in seconds")
    args = parser.parse_args()

    if not GROUND_TRUTH_PATH.exists():
        raise SystemExit("Missing eval/ground_truth.json — run `python eval/generate_dataset.py` first.")

    base_url = args.url.rstrip("/")
    all_samples = json.loads(GROUND_TRUTH_PATH.read_text(encoding="utf-8"))
    if args.limit and args.limit > 0:
        clear = [s for s in all_samples if not s["expected_abstain"]]
        edge = [s for s in all_samples if s["expected_abstain"]]
        n_edge = max(1, min(len(edge), args.limit // 4))
        samples = clear[: max(1, args.limit - n_edge)] + edge[:n_edge]
    else:
        samples = all_samples

    with httpx.Client(timeout=args.timeout) as client:
        health_resp = client.get(f"{base_url}/health", headers={"ngrok-skip-browser-warning": "true"})
        health_resp.raise_for_status()
        health = health_resp.json()
        print("Connected /health:", json.dumps(health), flush=True)

        passes: list[dict[str, Any]] = []
        if args.compare_baseline:
            passes.append(evaluate_pass(client, base_url, samples, max_side=None, label="Baseline (Full PNG→JPG)"))
        passes.append(evaluate_pass(client, base_url, samples, max_side=960, label="PustakPrana Optimized (960px)"))

    output = {"health": health, "passes": passes}
    RESULTS_PATH.write_text(json.dumps(output, indent=2), encoding="utf-8")
    write_markdown_report(health, passes)
    print(f"\nSaved JSON results to {RESULTS_PATH}", flush=True)
    print(f"Saved Markdown report to {REPORT_PATH}", flush=True)


if __name__ == "__main__":
    main()
