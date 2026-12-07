"""
BLOK SELATAN — Episode Builder CLI
Usage:
    python engine/build_episode.py ep01
    python engine/build_episode.py --all
"""
import glob
import json
import os
import sys
from PIL import Image, ImageDraw

from webtoon_composer import (
    load_font,
    fit_cover,
    draw_centered_lines,
    draw_narration_box,
    draw_nameplate,
    draw_speech_bubble,
    draw_sfx,
    draw_title_banner,
    draw_panel_frame,
    make_storyboard_placeholder,
    make_diagonal_split_panel,
    FONT_NARRATION,
    FONT_NAMEPLATE_SUB,
)

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EPISODES_DIR = os.path.join(PROJECT_ROOT, "episodes")
ASSETS_DIR = os.path.join(PROJECT_ROOT, "assets")
OUTPUT_DIR = os.path.join(PROJECT_ROOT, "output")

PAGE_W = 960
MARGIN_X = 30
PANEL_W = PAGE_W - MARGIN_X * 2  # 900px


def render_overlays(canvas: Image.Image, block: dict, panel_y: int):
    for nb in block.get("narration_boxes", []):
        draw_narration_box(
            canvas,
            nb["lines"],
            x=nb["x"],
            y=panel_y + nb["y"],
            font_size=nb.get("font_size", 23),
            pad_x=nb.get("pad_x", 22),
            pad_y=nb.get("pad_y", 14),
            align=nb.get("align", "left"),
        )

    for sfx in block.get("sfx", []):
        draw_sfx(
            canvas,
            sfx["text"],
            x=sfx["x"],
            y=panel_y + sfx["y"],
            font_size=sfx.get("font_size", 58),
            angle=sfx.get("angle", -8),
            fill=sfx.get("fill", "#F4F7FF"),
            stroke_fill=sfx.get("stroke_fill", "#0D1020"),
            stroke_w=sfx.get("stroke_w", 9),
        )

    for sb in block.get("speech_bubbles", []):
        tail = sb.get("tail")
        tail_abs = (tail[0], panel_y + tail[1]) if tail else None
        draw_speech_bubble(
            canvas,
            sb["lines"],
            cx=sb["cx"],
            cy=panel_y + sb["cy"],
            tail_tip=tail_abs,
            font_size=sb.get("font_size", 22),
            pad_x=sb.get("pad_x", 32),
            pad_y=sb.get("pad_y", 24),
        )

    for np_box in block.get("nameplates", []):
        draw_nameplate(
            canvas,
            title=np_box["title"],
            subtitle_lines=np_box["subtitle"],
            x=np_box["x"],
            y=panel_y + np_box["y"],
            align=np_box.get("align", "right"),
        )


def estimate_block_height(block: dict) -> int:
    t = block["type"]
    if t == "title_banner":
        return 210 + 48
    if t in ("panel", "diagonal_split"):
        return block["height"] + 58
    if t == "whitespace_beat":
        return block.get("height", 140)
    if t == "black_pause":
        return block.get("height", 185) + 46
    if t == "ending_banner":
        return 485
    return 100


def render_page(ep_data: dict, page_spec: dict, ep_asset_dir: str) -> tuple:
    blocks = page_spec["blocks"]
    total_h = 80 + sum(estimate_block_height(b) for b in blocks) + 80
    canvas = Image.new("RGBA", (PAGE_W, total_h), (255, 255, 255, 255))

    y = 36
    rendered_art_count = 0
    total_panels = 0
    palette_hint = ep_data.get("palette_theme", "Action manhwa lighting")

    for block in blocks:
        t = block["type"]

        if t == "title_banner":
            sub = ep_data["subtitle"] if block.get("include_episode", True) else None
            draw_title_banner(canvas, MARGIN_X, y, PANEL_W, 210, subtitle=sub)
            y += 210 + 48

        elif t == "panel":
            total_panels += 1
            h = block["height"]
            img_path = os.path.join(ep_asset_dir, block["image"])
            if os.path.exists(img_path):
                raw = Image.open(img_path)
                panel_img = fit_cover(raw, PANEL_W, h, anchor_x=block.get("anchor_x", 0.5), anchor_y=block.get("anchor_y", 0.5))
                rendered_art_count += 1
            else:
                panel_img = make_storyboard_placeholder(
                    PANEL_W, h, block["id"], block.get("shot", block["id"]), palette_hint, block.get("refs", [])
                )
            draw_panel_frame(canvas, panel_img, MARGIN_X, y, border_w=4)
            render_overlays(canvas, block, y)
            y += h + 58

        elif t == "diagonal_split":
            total_panels += 1
            h = block["height"]
            p_tl = os.path.join(ep_asset_dir, block["image_tl"])
            p_br = os.path.join(ep_asset_dir, block["image_br"])
            if os.path.exists(p_tl) and os.path.exists(p_br):
                panel_img = make_diagonal_split_panel(
                    Image.open(p_tl), Image.open(p_br), PANEL_W, h, mirror_tl=block.get("mirror_tl", True)
                )
                rendered_art_count += 1
            else:
                panel_img = make_storyboard_placeholder(
                    PANEL_W, h, block["id"], "[DIAGONAL SPLIT] " + block.get("shot", ""), palette_hint, block.get("refs", [])
                )
            draw_panel_frame(canvas, panel_img, MARGIN_X, y, border_w=4)
            render_overlays(canvas, block, y)
            y += h + 58

        elif t == "whitespace_beat":
            bh = block.get("height", 140)
            cur_y = y + 18
            if "boxed_title" in block:
                draw_narration_box(
                    canvas,
                    block["boxed_title"],
                    x=PAGE_W // 2,
                    y=cur_y,
                    font_size=block.get("box_font_size", 30),
                    pad_x=32,
                    pad_y=15,
                    align="center",
                )
                cur_y += 96
            if "lines" in block:
                d = ImageDraw.Draw(canvas)
                f_mid = load_font(FONT_NARRATION, 23)
                draw_centered_lines(d, PAGE_W // 2, cur_y, block["lines"], f_mid, fill="#161822", line_gap=13, tracking=1)
            y += bh

        elif t == "black_pause":
            bh = block.get("height", 185)
            d = ImageDraw.Draw(canvas)
            d.rectangle([MARGIN_X, y, MARGIN_X + PANEL_W, y + bh], fill=(8, 9, 15, 255))
            text = block.get("text", "...")
            f_pause = load_font(FONT_NAMEPLATE_SUB, 50 if text == "..." else 24)
            draw_centered_lines(d, PAGE_W // 2, y + bh // 2 - (20 if text == "..." else 12), [text], f_pause, fill="#FFFFFF", tracking=8 if text == "..." else 3)
            y += bh + 44

        elif t == "ending_banner":
            cur_y = y + 8
            draw_narration_box(
                canvas,
                block["narration"],
                x=PAGE_W // 2,
                y=cur_y,
                font_size=24,
                pad_x=30,
                pad_y=16,
                align="center",
            )
            cur_y += 126
            draw_title_banner(canvas, MARGIN_X + 80, cur_y, PANEL_W - 160, 170, subtitle=None)
            cur_y += 170 + 44
            d = ImageDraw.Draw(canvas)
            draw_centered_lines(d, PAGE_W // 2, cur_y, ["BERSAMBUNG..."], load_font(FONT_NARRATION, 32), fill="#11131C", tracking=5)
            cur_y += 52
            if block.get("next_teaser"):
                draw_centered_lines(d, PAGE_W // 2, cur_y, [block["next_teaser"]], load_font(FONT_NAMEPLATE_SUB, 18), fill="#5A6078", tracking=2)
                cur_y += 42
            y = cur_y + 24

    final_img = canvas.crop((0, 0, PAGE_W, y)).convert("RGB")
    return final_img, rendered_art_count, total_panels


def build_episode(json_path: str) -> dict:
    with open(json_path, "r", encoding="utf-8") as f:
        ep = json.load(f)

    ep_id = ep["id"]
    ep_asset_dir = os.path.join(ASSETS_DIR, ep_id)
    ep_out_dir = os.path.join(OUTPUT_DIR, ep_id)
    os.makedirs(ep_out_dir, exist_ok=True)

    pages_imgs = []
    page_files = []
    art_done = 0
    art_total = 0

    for pspec in ep["pages"]:
        pnum = pspec["page_number"]
        img, done_c, tot_c = render_page(ep, pspec, ep_asset_dir)
        art_done += done_c
        art_total += tot_c
        out_jpg = os.path.join(ep_out_dir, f"{ep_id}_page{pnum:02d}.jpg")
        img.save(out_jpg, quality=93, subsampling=0)
        pages_imgs.append(img)
        page_files.append(f"{ep_id}/{ep_id}_page{pnum:02d}.jpg")

    pdf_path = os.path.join(ep_out_dir, f"blok_selatan_{ep_id}.pdf")
    if pages_imgs:
        pages_imgs[0].save(pdf_path, save_all=True, append_images=pages_imgs[1:], resolution=150.0)

    print(f"[{ep_id.upper()}] {ep['title']} -> {len(pages_imgs)} pages | Art: {art_done}/{art_total} panels | PDF: {pdf_path}")
    return {
        "id": ep_id,
        "number": ep["number"],
        "title": ep["title"],
        "time_of_day": ep["time_of_day"],
        "pages": page_files,
        "pdf": f"{ep_id}/blok_selatan_{ep_id}.pdf",
        "art_done": art_done,
        "art_total": art_total,
    }


def write_reader_html(manifest: list):
    manifest_json = json.dumps(manifest, ensure_ascii=False, indent=2)
    html = f"""<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BLOK SELATAN — Season 1 Webtoon Reader</title>
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{ background: #0b0d16; color: #f2f4fb; font-family: 'Segoe UI', system-ui, sans-serif; }}
  header {{
    position: sticky; top: 0; z-index: 20;
    background: rgba(11, 13, 22, 0.94); backdrop-filter: blur(10px);
    border-bottom: 1px solid #22273d; padding: 14px 20px;
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
  }}
  .brand {{ font-weight: 900; letter-spacing: 2px; font-size: 18px; color: #fff; }}
  .brand span {{ color: #e52a3f; }}
  nav {{ display: flex; flex-wrap: wrap; gap: 8px; }}
  button.ep-btn {{
    background: #171b2d; color: #c7cde0; border: 1px solid #2c3352;
    padding: 8px 14px; border-radius: 6px; cursor: pointer; font-weight: 700; font-size: 13px;
    transition: all .15s ease;
  }}
  button.ep-btn:hover {{ border-color: #e4c67c; color: #fff; }}
  button.ep-btn.active {{ background: #e52a3f; border-color: #e52a3f; color: #fff; }}
  .meta-bar {{
    max-width: 960px; margin: 18px auto 12px; padding: 12px 18px;
    background: #131626; border: 1px solid #242a42; border-radius: 8px;
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
    font-size: 13px; color: #aeb6cf;
  }}
  .meta-bar strong {{ color: #f5d782; }}
  .meta-bar a {{ color: #ff6b7d; text-decoration: none; font-weight: 700; }}
  main {{ max-width: 960px; margin: 0 auto 80px; background: #fff; box-shadow: 0 20px 60px rgba(0,0,0,.65); }}
  main img {{ display: block; width: 100%; height: auto; }}
  .footer-nav {{
    max-width: 960px; margin: 0 auto 60px; display: flex; justify-content: space-between; padding: 16px 0;
  }}
</style>
</head>
<body>
<header>
  <div class="brand">BLOK <span>SELATAN</span> · SEASON 1</div>
  <nav id="ep-nav"></nav>
</header>
<div class="meta-bar" id="meta-bar"></div>
<main id="strip"></main>
<div class="footer-nav" id="footer-nav"></div>
<script>
const EPISODES = {manifest_json};
let currentIdx = 0;

function render(idx) {{
  currentIdx = idx;
  const ep = EPISODES[idx];
  const nav = document.getElementById('ep-nav');
  nav.innerHTML = EPISODES.map((e, i) =>
    `<button class="ep-btn ${{i===idx?'active':''}}" onclick="render(${{i}})">EP ${{e.number}}: ${{e.title}}</button>`
  ).join('');

  document.getElementById('meta-bar').innerHTML = `
    <div><strong>EPISODE ${{ep.number}} — ${{ep.title}}</strong> · ${{ep.time_of_day}}</div>
    <div>Ilustrasi ter-render: <strong>${{ep.art_done}}/${{ep.art_total}} panel</strong> · <a href="${{ep.pdf}}" target="_blank">Buka PDF ↗</a></div>
  `;

  document.getElementById('strip').innerHTML = ep.pages.map(p => `<img src="${{p}}" loading="lazy" />`).join('');

  document.getElementById('footer-nav').innerHTML = `
    <button class="ep-btn" ${{idx===0?'disabled style="opacity:.35"':''}} onclick="render(${{Math.max(0,idx-1)}})">← Episode Sebelumnya</button>
    <button class="ep-btn" ${{idx===EPISODES.length-1?'disabled style="opacity:.35"':''}} onclick="render(${{Math.min(EPISODES.length-1,idx+1)}})">Episode Berikutnya →</button>
  `;
  window.scrollTo({{ top: 0, behavior: 'smooth' }});
}}
render(0);
</script>
</body>
</html>
"""
    out_html = os.path.join(OUTPUT_DIR, "reader.html")
    with open(out_html, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"Updated Webtoon Reader: {out_html}")


def sync_website_catalog(manifest: list):
    """Keep website/catalog.js synced with latest rendered panel counts & pages."""
    cat_path = os.path.join(PROJECT_ROOT, "website", "catalog.js")
    if not os.path.exists(cat_path):
        return
    thumbs = {
        "ep01": "../assets/ep01/p04_pipe_dodge.jpg",
        "ep02": "../assets/ep01/p03_bima_intro.jpg",
        "ep03": "../assets/ep01/p01_establishing.jpg",
        "ep04": "../assets/ep01/p06b_damar_glare.jpg",
        "ep05": "../assets/ep01/p05_damar_eyes.jpg",
    }
    ep_entries = []
    for m in manifest:
        ep_entries.append({
            "id": m["id"],
            "number": m["number"],
            "title": m["title"],
            "time_of_day": m["time_of_day"],
            "thumb": thumbs.get(m["id"], f"../output/{m['pages'][0]}"),
            "pages": [f"../output/{p}" for p in m["pages"]],
            "pdf": f"../output/{m['pdf']}",
            "art_done": m["art_done"],
            "art_total": m["art_total"],
        })
    with open(cat_path, "r", encoding="utf-8") as f:
        src = f.read()
    marker_start = '      episodes: ['
    marker_end = '      sectors: ['
    i1 = src.find(marker_start)
    i2 = src.find(marker_end)
    blok_meta = {
        "ep01": (["#1a1e38", "#4d4c7d", "#c98ca7", "#f2b880"], "Damar kembali ke gerbang beton Blok Selatan saat senja dan langsung disambut pipa besi Bima.", "4 mnt baca", 2480),
        "ep02": (["#0f1529", "#1d2d50", "#e88c3a", "#f7c873"], "Reuni tegang Damar dan Naya di bengkel tua pecah ketika Bima datang dengan 20 orang dan rantai besi.", "4 mnt baca", 2190),
        "ep03": (["#0d1824", "#243b53", "#5c8aa8", "#cfe0ec"], "Kabut Peron 4 menyingkap tembok raksasa Guntur dan pengkhianatan tak terduga dari sahabat lama Damar.", "4 mnt baca", 1980),
        "ep04": (["#141320", "#3a2d34", "#c76b30", "#f4b97c"], "Rahasia malam dua tahun lalu terbongkar di sela duel brutal melawan Guntur di antara gerbong kereta karat.", "4 mnt baca", 2310),
        "ep05": (["#1a1b32", "#7a2e4d", "#f26b3a", "#ffd166"], "Duel puncak di atap Menara Baja saat fajar pecah—Damar menghadapi Mahendra untuk mengakhiri malam panjang.", "5 mnt baca", 3120),
    }
    if i1 != -1 and i2 != -1:
        for entry in ep_entries:
            pal, summ, rtime, likes = blok_meta.get(entry["id"], (["#1a1e38", "#c98ca7"], "", "3 mnt baca", 1200))
            entry["palette"] = pal
            entry["summary"] = summ
            entry["read_time"] = rtime
            entry["likes"] = likes
        ep_json = json.dumps(ep_entries, ensure_ascii=False, indent=8)
        indented = ep_json.replace("\n", "\n      ")
        new_src = src[:i1] + f"      episodes: {indented},\n" + src[i2:]
        with open(cat_path, "w", encoding="utf-8") as f:
            f.write(new_src)
        print(f"Synced Website Catalog: {cat_path}")


def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    args = sys.argv[1:]
    all_jsons = sorted(glob.glob(os.path.join(EPISODES_DIR, "ep*.json")))

    if not args or "--all" in args:
        targets = all_jsons
    else:
        wanted = set(a.lower() for a in args)
        targets = [p for p in all_jsons if any(os.path.basename(p).lower().startswith(w) for w in wanted)]

    if not targets:
        print("No matching episode JSON found.")
        sys.exit(1)

    # Always rebuild manifest across all episodes when building
    manifest = []
    target_set = set(targets)
    for jp in all_jsons:
        if jp in target_set:
            manifest.append(build_episode(jp))
        else:
            with open(jp, "r", encoding="utf-8") as f:
                ep = json.load(f)
            ep_id = ep["id"]
            manifest.append({
                "id": ep_id,
                "number": ep["number"],
                "title": ep["title"],
                "time_of_day": ep["time_of_day"],
                "pages": [f"{ep_id}/{ep_id}_page{p['page_number']:02d}.jpg" for p in ep["pages"]],
                "pdf": f"{ep_id}/blok_selatan_{ep_id}.pdf",
                "art_done": 0,
                "art_total": sum(1 for p in ep["pages"] for b in p["blocks"] if b["type"] in ("panel", "diagonal_split")),
            })
    write_reader_html(manifest)
    sync_website_catalog(manifest)


if __name__ == "__main__":
    main()
