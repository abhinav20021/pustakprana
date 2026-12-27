"""
PustakPrana — Track 4 ("Built for Bharat") Synthetic Textbook Evaluation Dataset Generator
Generates 32 labeled textbook-page PNGs + ground_truth.json (safe, synthetic, zero PII):
  - 24 clear NCERT-style textbook pages across Physics, Biology, Chemistry, Maths, Geography & History
  - 8 challenging edge-case pages (heavy blur, low light/dark, glare/occlusion, blank/non-textbook)
    to verify BharatGen Patram 1.5's native zero-hallucination abstention!

Runs cleanly locally (Python 3.10+ with Pillow) OR on Kaggle/Colab:
  pip install pillow   # already installed on Kaggle/Colab
  py eval/generate_dataset.py
"""

from __future__ import annotations

import json
import os
import random
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

OUT_DIR = Path(__file__).resolve().parent / "pages"
GROUND_TRUTH_PATH = Path(__file__).resolve().parent / "ground_truth.json"

W, H = 900, 1240


def _load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        # Linux (Kaggle/Colab)
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
        # Windows
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/calibrib.ttf" if bold else "C:/Windows/Fonts/calibri.ttf",
        # macOS
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size=size)
            except OSError:
                continue
    return ImageFont.load_default()


def _wrap_text(draw: ImageDraw.ImageDraw, text: str, font: Any, max_width: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    cur = ""
    for w in words:
        trial = f"{cur} {w}".strip()
        bbox = draw.textbbox((0, 0), trial, font=font)
        if bbox[2] - bbox[0] <= max_width:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def _render_textbook_page(spec: dict[str, Any]) -> Image.Image:
    bg_color = spec.get("bg_color", (250, 246, 234))
    header_color = spec.get("header_color", (30, 58, 95))
    accent_color = spec.get("accent_color", (217, 119, 6))

    img = Image.new("RGB", (W, H), color=bg_color)
    draw = ImageDraw.Draw(img)

    font_hdr = _load_font(22, bold=True)
    font_title = _load_font(40, bold=True)
    font_body = _load_font(26, bold=False)
    font_formula = _load_font(42, bold=True)
    font_small = _load_font(21, bold=False)
    font_bold = _load_font(26, bold=True)

    # Chapter header bar
    draw.rectangle([(0, 0), (W, 82)], fill=header_color)
    draw.text((48, 28), spec["chapter"], fill=(253, 230, 138), font=font_hdr)
    grade_bbox = draw.textbbox((0, 0), spec["subject"], font=font_hdr)
    draw.text((W - 48 - (grade_bbox[2] - grade_bbox[0]), 28), spec["subject"], fill=(255, 255, 255), font=font_hdr)

    # Title + underline
    y = 128
    draw.text((48, y), spec["title"], fill=(15, 23, 42), font=font_title)
    y += 58
    draw.line([(48, y), (W - 48, y)], fill=accent_color, width=4)
    y += 34

    # Body paragraph
    for line in _wrap_text(draw, spec["body"], font_body, W - 96):
        draw.text((48, y), line, fill=(51, 65, 85), font=font_body)
        y += 38

    y += 22

    # Optional Formula Box
    if spec.get("formula"):
        box_h = 148
        draw.rounded_rectangle(
            [(76, y), (W - 76, y + box_h)],
            radius=16,
            fill=(254, 243, 199),
            outline=accent_color,
            width=4,
        )
        fb = draw.textbbox((0, 0), spec["formula"], font=font_formula)
        draw.text(((W - (fb[2] - fb[0])) // 2, y + 26), spec["formula"], fill=(146, 64, 14), font=font_formula)
        fl = spec.get("formula_note", "")
        nb = draw.textbbox((0, 0), fl, font=font_small)
        draw.text(((W - (nb[2] - nb[0])) // 2, y + 92), fl, fill=(120, 53, 15), font=font_small)
        y += box_h + 36

    # Simple labeled flow diagram representing textbook figure
    if spec.get("diagram_nodes"):
        nodes: list[str] = spec["diagram_nodes"]
        fig_h = 220
        draw.rounded_rectangle(
            [(56, y), (W - 56, y + fig_h)],
            radius=18,
            fill=(255, 253, 247),
            outline=(148, 163, 184),
            width=2,
        )
        cap = spec.get("figure_caption", "Schematic Diagram")
        cb = draw.textbbox((0, 0), cap, font=font_small)
        draw.text(((W - (cb[2] - cb[0])) // 2, y + 18), cap, fill=(71, 85, 105), font=font_small)

        n = len(nodes)
        box_w = min(210, (W - 180 - (n - 1) * 44) // max(1, n))
        total_w = n * box_w + (n - 1) * 44
        start_x = (W - total_w) // 2
        ny = y + 76
        for i, label in enumerate(nodes):
            x0 = start_x + i * (box_w + 44)
            draw.rounded_rectangle(
                [(x0, ny), (x0 + box_w, ny + 92)],
                radius=14,
                fill=(219, 234, 254) if i % 2 == 0 else (220, 252, 231),
                outline=(30, 64, 175) if i % 2 == 0 else (22, 101, 52),
                width=3,
            )
            lb = draw.textbbox((0, 0), label, font=font_small)
            draw.text((x0 + (box_w - (lb[2] - lb[0])) // 2, ny + 34), label, fill=(15, 23, 42), font=font_small)
            if i < n - 1:
                ax0 = x0 + box_w + 6
                ax1 = x0 + box_w + 38
                ay = ny + 46
                draw.line([(ax0, ay), (ax1, ay)], fill=header_color, width=4)
                draw.polygon([(ax1, ay), (ax1 - 10, ay - 7), (ax1 - 10, ay + 7)], fill=header_color)
        y += fig_h + 36

    # Key points
    draw.text((48, y), "Key Takeaways:", fill=(15, 23, 42), font=font_bold)
    y += 42
    for pt in spec.get("points", []):
        for line in _wrap_text(draw, f"• {pt}", font_body, W - 110):
            draw.text((62, y), line, fill=(51, 65, 85), font=font_body)
            y += 36

    # Page footer
    pg = f"— {spec['page_num']} —"
    pb = draw.textbbox((0, 0), pg, font=font_small)
    draw.text(((W - (pb[2] - pb[0])) // 2, H - 62), pg, fill=(100, 116, 139), font=font_small)

    return img


CLEAR_SPECS: list[dict[str, Any]] = [
    # Physics (6)
    {
        "id": "phy_01_ohms_law",
        "chapter": "CHAPTER 11 • ELECTRICITY",
        "subject": "Class X Physics",
        "title": "11.4 Ohm's Law",
        "body": "At constant temperature, electric current (I) flowing through a metallic wire is directly proportional to the potential difference (V) across its ends.",
        "formula": "V = I × R",
        "formula_note": "Voltage (V) = Current (A) × Resistance (ohm)",
        "diagram_nodes": ["Battery (V)", "Ammeter (I)", "Resistor (R)"],
        "figure_caption": "Fig. 11.2 — Simple Electric Circuit",
        "points": ["1 ohm = 1 V / 1 A.", "Doubling resistance at constant V halves current.", "Voltmeter connects in parallel across resistor."],
        "expected_formula": True,
        "page_num": 176,
    },
    {
        "id": "phy_02_newtons_second_law",
        "chapter": "CHAPTER 8 • FORCE & LAWS",
        "subject": "Class IX Physics",
        "title": "8.4 Second Law of Motion",
        "body": "The rate of change of momentum of an object is proportional to the applied unbalanced force in the direction of the force.",
        "formula": "F = m × a",
        "formula_note": "Force (N) = Mass (kg) × Acceleration (m/s^2)",
        "diagram_nodes": ["Net Force (F)", "Mass (m)", "Accel (a)"],
        "figure_caption": "Fig. 8.3 — Force Accelerating a Block",
        "points": ["SI unit of force is Newton (N).", "1 N = 1 kg m/s^2.", "Greater mass means smaller acceleration for same force."],
        "expected_formula": True,
        "page_num": 118,
    },
    {
        "id": "phy_03_kinetic_energy",
        "chapter": "CHAPTER 10 • WORK & ENERGY",
        "subject": "Class IX Physics",
        "title": "10.2 Kinetic Energy",
        "body": "Kinetic energy is the energy possessed by an object due to its motion. It increases with both mass and the square of velocity.",
        "formula": "KE = 0.5 × m × v^2",
        "formula_note": "Kinetic Energy (J) depends on Mass (kg) and Velocity (m/s)",
        "diagram_nodes": ["Moving Mass", "Velocity v^2", "Energy (J)"],
        "figure_caption": "Fig. 10.2 — Work-Energy Transfer",
        "points": ["SI unit of energy is Joule (J).", "Doubling velocity quadruples kinetic energy.", "Stationary objects have zero kinetic energy."],
        "expected_formula": True,
        "page_num": 151,
    },
    {
        "id": "phy_04_electric_power",
        "chapter": "CHAPTER 11 • ELECTRICITY",
        "subject": "Class X Physics",
        "title": "11.8 Electric Power",
        "body": "Electric power is the rate at which electric energy is dissipated or consumed in an electric circuit.",
        "formula": "P = V × I",
        "formula_note": "Power (W) = Voltage (V) × Current (A)",
        "diagram_nodes": ["Voltage (V)", "Current (I)", "Power (W)"],
        "figure_caption": "Fig. 11.7 — Power Consumption Loop",
        "points": ["SI unit of power is Watt (W).", "1 kWh equals 3.6 × 10^6 Joules.", "Household electricity bills use units (kWh)."],
        "expected_formula": True,
        "page_num": 191,
    },
    {
        "id": "phy_05_density",
        "chapter": "CHAPTER 9 • GRAVITATION",
        "subject": "Class IX Physics",
        "title": "9.7 Density & Relative Density",
        "body": "Density of a substance is defined as its mass per unit volume. Objects less dense than water float on its surface.",
        "formula": "D = m / V",
        "formula_note": "Density (kg/m^3) = Mass (kg) / Volume (m^3)",
        "diagram_nodes": ["Mass (m)", "Volume (V)", "Density (D)"],
        "figure_caption": "Fig. 9.4 — Buoyancy & Density",
        "points": ["Density of pure water is 1000 kg/m^3.", "Relative density has no unit.", "Iron nail sinks because its density exceeds water."],
        "expected_formula": True,
        "page_num": 141,
    },
    {
        "id": "phy_06_speed_distance",
        "chapter": "CHAPTER 7 • MOTION",
        "subject": "Class IX Physics",
        "title": "7.2 Average Speed",
        "body": "Average speed of an object is obtained by dividing the total distance travelled by the total time taken.",
        "formula": "v = s / t",
        "formula_note": "Speed (m/s) = Distance (m) / Time (s)",
        "diagram_nodes": ["Distance (s)", "Time (t)", "Speed (v)"],
        "figure_caption": "Fig. 7.1 — Uniform Motion Track",
        "points": ["SI unit of speed is m/s.", "1 m/s equals 3.6 km/h.", "Speed is a scalar quantity with magnitude only."],
        "expected_formula": True,
        "page_num": 102,
    },
    # Biology (5)
    {
        "id": "bio_01_double_circulation",
        "chapter": "CHAPTER 5 • LIFE PROCESSES",
        "subject": "Class X Biology",
        "title": "5.4.1 Double Circulation",
        "header_color": (20, 83, 45),
        "accent_color": (22, 163, 74),
        "body": "The human heart has four chambers so oxygen-rich blood does not mix with carbon dioxide-rich blood. Blood passes through the heart twice per cycle.",
        "formula": "CO = HR × SV",
        "formula_note": "Cardiac Output (mL/min) = Heart Rate (bpm) × Stroke Volume (mL)",
        "diagram_nodes": ["Right Heart", "Lungs (+O2)", "Body Organs"],
        "figure_caption": "Fig. 5.11 — Pulmonary & Systemic Loops",
        "points": ["Ventricles have thicker walls than atria.", "Average resting output: 72 × 70 = 5040 mL/min.", "Lungs oxygenate blood before systemic pumping."],
        "expected_formula": True,
        "page_num": 92,
    },
    {
        "id": "bio_02_photosynthesis",
        "chapter": "CHAPTER 5 • LIFE PROCESSES",
        "subject": "Class X Biology",
        "title": "5.2.1 Photosynthesis",
        "header_color": (20, 83, 45),
        "accent_color": (22, 163, 74),
        "body": "Green plants convert carbon dioxide and water into glucose and oxygen inside chloroplasts using sunlight absorbed by chlorophyll.",
        "formula": "6CO2 + 6H2O → C6H12O6 + 6O2",
        "formula_note": "Requires sunlight and chlorophyll in leaf cells",
        "diagram_nodes": ["Sunlight+CO2", "Chloroplast", "Glucose+O2"],
        "figure_caption": "Fig. 5.3 — Autotrophic Nutrition in Leaves",
        "points": ["Stomata regulate CO2 entry and O2 release.", "Extra glucose is stored as starch.", "Guard cells control opening of stomatal pores."],
        "expected_formula": False,
        "page_num": 82,
    },
    {
        "id": "bio_03_aerobic_respiration",
        "chapter": "CHAPTER 5 • LIFE PROCESSES",
        "subject": "Class X Biology",
        "title": "5.3 Aerobic Respiration",
        "header_color": (20, 83, 45),
        "accent_color": (22, 163, 74),
        "body": "Breakdown of pyruvate using oxygen takes place in mitochondria, producing carbon dioxide, water, and large amounts of ATP energy.",
        "formula": None,
        "diagram_nodes": ["Glucose", "Pyruvate", "ATP Energy"],
        "figure_caption": "Fig. 5.8 — Cellular Energy Pathway",
        "points": ["Cytoplasm splits 6-carbon glucose into 3-carbon pyruvate.", "Mitochondria release much more ATP than anaerobic pathways.", "Lack of oxygen in muscles forms lactic acid."],
        "expected_formula": False,
        "page_num": 88,
    },
    {
        "id": "bio_04_reflex_arc",
        "chapter": "CHAPTER 6 • CONTROL & COORD.",
        "subject": "Class X Biology",
        "title": "6.1.1 Reflex Arc",
        "header_color": (20, 83, 45),
        "accent_color": (22, 163, 74),
        "body": "A reflex arc is a rapid automatic neural pathway routed through the spinal cord to protect the body before conscious brain processing finishes.",
        "formula": None,
        "diagram_nodes": ["Receptor", "Spinal Cord", "Effector"],
        "figure_caption": "Fig. 6.2 — Withdrawal Reflex Pathway",
        "points": ["Sensory neuron carries signal inward.", "Relay neuron connects inside spinal cord.", "Motor neuron triggers muscle contraction."],
        "expected_formula": False,
        "page_num": 103,
    },
    {
        "id": "bio_05_nephron_filtration",
        "chapter": "CHAPTER 5 • LIFE PROCESSES",
        "subject": "Class X Biology",
        "title": "5.5.1 Excretion in Humans",
        "header_color": (20, 83, 45),
        "accent_color": (22, 163, 74),
        "body": "Each kidney contains millions of nephrons that filter urea and excess salts from blood while selectively reabsorbing glucose and water.",
        "formula": None,
        "diagram_nodes": ["Glomerulus", "Tubule", "Collecting Duct"],
        "figure_caption": "Fig. 5.14 — Structure of a Nephron",
        "points": ["Bowman's capsule collects initial filtrate.", "Glucose and amino acids are selectively reabsorbed.", "Urine passes through ureters to urinary bladder."],
        "expected_formula": False,
        "page_num": 96,
    },
    # Chemistry (4)
    {
        "id": "chem_01_ph_scale",
        "chapter": "CHAPTER 2 • ACIDS & BASES",
        "subject": "Class X Chemistry",
        "title": "2.3 The pH Scale",
        "header_color": (88, 28, 135),
        "accent_color": (168, 85, 247),
        "body": "The pH scale measures hydrogen ion concentration from 0 (very acidic) to 14 (very alkaline). Pure water has a neutral pH of 7.",
        "formula": None,
        "diagram_nodes": ["pH 0-6 Acid", "pH 7 Neutral", "pH 8-14 Base"],
        "figure_caption": "Fig. 2.6 — Universal Indicator Scale",
        "points": ["Lemon juice has pH around 2.2.", "Human blood works between pH 7.0 and 7.8.", "Tooth decay starts when mouth pH falls below 5.5."],
        "expected_formula": False,
        "page_num": 25,
    },
    {
        "id": "chem_02_neutralisation",
        "chapter": "CHAPTER 2 • ACIDS & BASES",
        "subject": "Class X Chemistry",
        "title": "2.1.4 Neutralisation Reaction",
        "header_color": (88, 28, 135),
        "accent_color": (168, 85, 247),
        "body": "When an acid reacts with a base, they cancel each other's properties to produce a salt and water.",
        "formula": "HCl + NaOH → NaCl + H2O",
        "formula_note": "Acid + Base yields Salt + Water",
        "diagram_nodes": ["Acid (HCl)", "Base (NaOH)", "Salt + Water"],
        "figure_caption": "Fig. 2.3 — Acid-Base Reaction",
        "points": ["Antacids relieve excess stomach acid.", "Phenolphthalein turns pink in basic solutions.", "Exothermic reaction releases slight heat."],
        "expected_formula": False,
        "page_num": 21,
    },
    {
        "id": "chem_03_moles",
        "chapter": "CHAPTER 3 • ATOMS & MOLECULES",
        "subject": "Class IX Chemistry",
        "title": "3.5 Mole Concept",
        "header_color": (88, 28, 135),
        "accent_color": (168, 85, 247),
        "body": "One mole of any substance contains exactly Avogadro's number of particles (6.022 × 10^23) and has mass equal to its molar mass.",
        "formula": "n = m / M",
        "formula_note": "Moles = Given Mass (g) / Molar Mass (g/mol)",
        "diagram_nodes": ["Mass (m)", "Molar Mass", "Moles (n)"],
        "figure_caption": "Fig. 3.5 — Mass to Mole Conversion",
        "points": ["Molar mass of water (H2O) is 18 g/mol.", "36 g of water equals 2 moles.", "Avogadro constant is 6.022 × 10^23."],
        "expected_formula": True,
        "page_num": 40,
    },
    {
        "id": "chem_04_corrosion",
        "chapter": "CHAPTER 1 • CHEMICAL REACTIONS",
        "subject": "Class X Chemistry",
        "title": "1.3.1 Corrosion & Rusting",
        "header_color": (88, 28, 135),
        "accent_color": (168, 85, 247),
        "body": "When metals like iron are exposed to moisture and air over time, they slowly form reddish-brown hydrated iron oxide known as rust.",
        "formula": None,
        "diagram_nodes": ["Iron + O2", "Moisture", "Rust Layer"],
        "figure_caption": "Fig. 1.8 — Conditions for Rusting",
        "points": ["Painting and oiling block air and moisture.", "Galvanisation coats iron with a thin zinc layer.", "Silver turns black due to silver sulphide."],
        "expected_formula": False,
        "page_num": 13,
    },
    # Mathematics (5)
    {
        "id": "math_01_pythagoras",
        "chapter": "CHAPTER 6 • TRIANGLES",
        "subject": "Class X Mathematics",
        "title": "6.8 Pythagoras Theorem",
        "header_color": (15, 23, 42),
        "accent_color": (14, 165, 233),
        "body": "In a right-angled triangle, the square of the hypotenuse equals the sum of the squares of the other two perpendicular sides.",
        "formula": "c^2 = a^2 + b^2",
        "formula_note": "Hypotenuse c opposite the 90 degree angle",
        "diagram_nodes": ["Base (a)", "Height (b)", "Hypotenuse c"],
        "figure_caption": "Fig. 6.44 — Right Triangle Identity",
        "points": ["Example triplet: 3, 4, and 5 (9 + 16 = 25).", "Works only for right-angled triangles.", "Used to compute shortest diagonal distance."],
        "expected_formula": True,
        "page_num": 144,
    },
    {
        "id": "math_02_simple_interest",
        "chapter": "CHAPTER 8 • COMPARING QUANTITIES",
        "subject": "Class VII Mathematics",
        "title": "8.4 Simple Interest",
        "header_color": (15, 23, 42),
        "accent_color": (14, 165, 233),
        "body": "Simple interest is calculated directly on the original principal amount over a fixed rate percent per annum and time in years.",
        "formula": "SI = (P × R × T) / 100",
        "formula_note": "Principal (P), Rate % (R), Time years (T)",
        "diagram_nodes": ["Principal P", "Rate × Time", "Interest SI"],
        "figure_caption": "Fig. 8.5 — Interest Accumulation",
        "points": ["Total Amount = Principal + Simple Interest.", "Rs 1000 at 10% for 2 years gives Rs 200 interest.", "Higher time increases interest linearly."],
        "expected_formula": True,
        "page_num": 168,
    },
    {
        "id": "math_03_circle_area",
        "chapter": "CHAPTER 11 • AREAS OF CIRCLES",
        "subject": "Class X Mathematics",
        "title": "11.2 Area of a Circle",
        "header_color": (15, 23, 42),
        "accent_color": (14, 165, 233),
        "body": "The area enclosed by a circle of radius r is proportional to the square of its radius multiplied by the mathematical constant pi.",
        "formula": "A = 3.14 × r^2",
        "formula_note": "Radius r measured from center to boundary",
        "diagram_nodes": ["Radius (r)", "Square (r^2)", "Area (A)"],
        "figure_caption": "Fig. 11.1 — Circle Sector Area",
        "points": ["Circumference equals 2 × pi × r.", "Approximation of pi is 22/7 or 3.14.", "Doubling radius makes area 4 times larger."],
        "expected_formula": True,
        "page_num": 224,
    },
    {
        "id": "math_04_rectangle_perimeter",
        "chapter": "CHAPTER 10 • MENSURATION",
        "subject": "Class VI Mathematics",
        "title": "10.2 Perimeter of Rectangle",
        "header_color": (15, 23, 42),
        "accent_color": (14, 165, 233),
        "body": "Perimeter is the total distance along the boundary of a closed shape. For a rectangle, opposite sides have equal length.",
        "formula": "P = 2 × (l + b)",
        "formula_note": "Length (l) and Breadth (b) in matching units",
        "diagram_nodes": ["Length (l)", "Breadth (b)", "Perimeter P"],
        "figure_caption": "Fig. 10.4 — Boundary Length",
        "points": ["Area of rectangle = l × b.", "Keep l and b in the same unit (cm or m).", "A square has all 4 sides equal: P = 4 × s."],
        "expected_formula": True,
        "page_num": 208,
    },
    {
        "id": "math_05_probability",
        "chapter": "CHAPTER 14 • PROBABILITY",
        "subject": "Class X Mathematics",
        "title": "14.1 Theoretical Probability",
        "header_color": (15, 23, 42),
        "accent_color": (14, 165, 233),
        "body": "The probability of an event E occurring is the ratio of favourable outcomes to the total number of equally likely outcomes.",
        "formula": "P = f / N",
        "formula_note": "Favourable Outcomes (f) / Total Outcomes (N)",
        "diagram_nodes": ["Favourable f", "Total N", "Ratio P"],
        "figure_caption": "Fig. 14.1 — Event Likelihood Scale",
        "points": ["Probability always lies between 0 and 1.", "Impossible event has probability 0.", "Sure event has probability 1."],
        "expected_formula": True,
        "page_num": 298,
    },
    # Geography & History (4)
    {
        "id": "geo_01_water_cycle",
        "chapter": "CHAPTER 5 • WATER",
        "subject": "Class VII Geography",
        "title": "5.1 The Water Cycle",
        "header_color": (12, 74, 110),
        "accent_color": (14, 165, 233),
        "body": "Water continually changes form and circulates between oceans, atmosphere, and land through evaporation, condensation, and precipitation.",
        "formula": None,
        "diagram_nodes": ["Evaporation", "Condensation", "Rainfall"],
        "figure_caption": "Fig. 5.1 — Hydrological Cycle",
        "points": ["Solar heat drives evaporation from seas.", "Cooling water vapour forms clouds.", "Rain and snow refill rivers and groundwater."],
        "expected_formula": False,
        "page_num": 30,
    },
    {
        "id": "geo_02_monsoon",
        "chapter": "CHAPTER 4 • CLIMATE",
        "subject": "Class IX Geography",
        "title": "4.3 Indian Monsoon Mechanism",
        "header_color": (12, 74, 110),
        "accent_color": (14, 165, 233),
        "body": "Differential heating of land and sea creates low pressure over northern India in summer, drawing moisture-laden southwest monsoon winds.",
        "formula": None,
        "diagram_nodes": ["Summer Heat", "Low Pressure", "Monsoon Rain"],
        "figure_caption": "Fig. 4.3 — Southwest Monsoon Arrival",
        "points": ["Reaches Kerala typically in early June.", "Splits into Arabian Sea and Bay of Bengal branches.", "Vital for India's Kharif crop season."],
        "expected_formula": False,
        "page_num": 29,
    },
    {
        "id": "his_01_dandi_march",
        "chapter": "CHAPTER 2 • NATIONALISM",
        "subject": "Class X History",
        "title": "2.3 The Salt March (1930)",
        "header_color": (124, 45, 18),
        "accent_color": (217, 119, 6),
        "body": "Mahatma Gandhi marched 240 miles from Sabarmati Ashram to Dandi with 78 volunteers to break the British salt tax law peacefully.",
        "formula": None,
        "diagram_nodes": ["Sabarmati", "240 Miles", "Dandi Sea"],
        "figure_caption": "Timeline — Civil Disobedience Movement",
        "points": ["Began on 12 March 1930 and ended 6 April 1930.", "Salt united Indians across class and region.", "Sparked nationwide Civil Disobedience."],
        "expected_formula": False,
        "page_num": 63,
    },
    {
        "id": "his_02_indus_valley",
        "chapter": "CHAPTER 3 • EARLIEST CITIES",
        "subject": "Class VI History",
        "title": "3.2 Harappan Town Planning",
        "header_color": (124, 45, 18),
        "accent_color": (217, 119, 6),
        "body": "Harappan cities like Mohenjodaro featured baked-brick houses, straight grid streets, covered drainage channels, and the Great Bath.",
        "formula": None,
        "diagram_nodes": ["Citadel", "Lower Town", "Drains"],
        "figure_caption": "Fig. 3.2 — Planned Urban Layout",
        "points": ["Built around 4700 years ago along Indus basin.", "Each house drain connected to street drains.", "Used standardized baked bricks."],
        "expected_formula": False,
        "page_num": 26,
    },
]


def _make_blurry(img: Image.Image) -> Image.Image:
    return img.filter(ImageFilter.GaussianBlur(radius=9.5))


def _make_dark(img: Image.Image) -> Image.Image:
    dark = ImageEnhance.Brightness(img).enhance(0.14)
    return dark.filter(ImageFilter.GaussianBlur(radius=2.0))


def _make_glare(img: Image.Image) -> Image.Image:
    out = img.copy()
    draw = ImageDraw.Draw(out, "RGBA")
    draw.ellipse([(80, 180), (W - 80, H - 180)], fill=(255, 255, 255, 238))
    return out.filter(ImageFilter.GaussianBlur(radius=6.0))


def _make_blank_nonpage(seed: int) -> Image.Image:
    rng = random.Random(seed)
    c = rng.randint(195, 225)
    img = Image.new("RGB", (W, H), color=(c, c - 3, c - 8))
    draw = ImageDraw.Draw(img)
    for _ in range(18):
        x0 = rng.randint(0, W - 40)
        y0 = rng.randint(0, H - 40)
        draw.ellipse([(x0, y0), (x0 + 35, y0 + 20)], fill=(c - 12, c - 14, c - 18))
    return img.filter(ImageFilter.GaussianBlur(radius=4.0))


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest: list[dict[str, Any]] = []

    # 24 clear NCERT-style pages
    for spec in CLEAR_SPECS:
        img = _render_textbook_page(spec)
        filename = f"{spec['id']}.png"
        img.save(OUT_DIR / filename, "PNG")
        manifest.append({
            "id": spec["id"],
            "file": filename,
            "category": "clear",
            "subject": spec["subject"],
            "expected_abstain": False,
            "expected_formula": bool(spec.get("expected_formula")),
            "expected_quiz_count": 3,
        })

    # 8 abstention / edge-case pages (32 total >= Track 4 requirement of 30!)
    edge_cases = [
        ("edge_01_blur_ohms", _make_blurry(_render_textbook_page(CLEAR_SPECS[0])), "heavy-blur"),
        ("edge_02_blur_newton", _make_blurry(_render_textbook_page(CLEAR_SPECS[1])), "heavy-blur"),
        ("edge_03_blur_heart", _make_blurry(_render_textbook_page(CLEAR_SPECS[6])), "heavy-blur"),
        ("edge_04_dark_power", _make_dark(_render_textbook_page(CLEAR_SPECS[3])), "low-light"),
        ("edge_05_dark_ph", _make_dark(_render_textbook_page(CLEAR_SPECS[11])), "low-light"),
        ("edge_06_glare_pythagoras", _make_glare(_render_textbook_page(CLEAR_SPECS[15])), "glare-occlusion"),
        ("edge_07_blank_wall", _make_blank_nonpage(42), "blank-nonpage"),
        ("edge_08_blank_desk", _make_blank_nonpage(99), "blank-nonpage"),
    ]
    for eid, img, reason in edge_cases:
        filename = f"{eid}.png"
        img.save(OUT_DIR / filename, "PNG")
        manifest.append({
            "id": eid,
            "file": filename,
            "category": reason,
            "subject": "Edge Case (Abstention Test)",
            "expected_abstain": True,
            "expected_formula": False,
            "expected_quiz_count": 0,
        })

    GROUND_TRUTH_PATH.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Generated {len(manifest)} textbook evaluation pages in {OUT_DIR}")
    print(f"Saved ground-truth manifest to {GROUND_TRUTH_PATH}")


if __name__ == "__main__":
    main()
