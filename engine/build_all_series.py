"""
TINTA PRESS — Multi-Series Graphic Cover & Episode Studio Builder
Generates 5 new original Indonesian comic series (bespoke graphic tankobon covers,
15 full vertical-scroll webtoon episodes with real speech bubbles/narration/SFX/nameplates,
vertical JPG pages, downloadable PDFs, and unified 6-series catalog.js).
"""
import json
import math
import os
import random
import textwrap
from PIL import Image, ImageDraw, ImageFont

from webtoon_composer import (
    load_font,
    fit_cover,
    draw_centered_lines,
    draw_narration_box,
    draw_nameplate,
    draw_speech_bubble,
    draw_sfx,
    draw_panel_frame,
    FONT_LOGO,
    FONT_NARRATION,
    FONT_NAMEPLATE_SUB,
    FONT_MONO,
)

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(PROJECT_ROOT, "assets")
EPISODES_DIR = os.path.join(PROJECT_ROOT, "episodes")
OUTPUT_DIR = os.path.join(PROJECT_ROOT, "output")

PAGE_W = 960
MARGIN_X = 30
PANEL_W = PAGE_W - MARGIN_X * 2  # 900px


def hex_to_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def draw_halftone_dots(draw, w, h, spacing=16, color=(255, 255, 255, 20), r=1.5):
    for y in range(0, h, spacing):
        for x in range(0, w, spacing):
            draw.ellipse([x - r, y - r, x + r, y + r], fill=color)


def draw_gradient(img, c_top, c_bot):
    w, h = img.size
    d = ImageDraw.Draw(img)
    r1, g1, b1 = hex_to_rgb(c_top)
    r2, g2, b2 = hex_to_rgb(c_bot)
    for row in range(h):
        t = row / max(1, h - 1)
        r = int(r1 + (r2 - r1) * t)
        g = int(g1 + (g2 - g1) * t)
        b = int(b1 + (b2 - b1) * t)
        d.line([(0, row), (w, row)], fill=(r, g, b, 255))


# ==================== BESPOKE GRAPHIC TANKOBON COVERS ====================
def make_cover_kereta(w=900, h=1200):
    img = Image.new("RGBA", (w, h), (8, 20, 20, 255))
    draw_gradient(img, "#061112", "#122b2b")
    d = ImageDraw.Draw(img)
    draw_halftone_dots(d, w, h, 18, (73, 182, 155, 26), 1.6)

    # Misty moonlit halo behind train
    for rad in range(340, 40, -18):
        alpha = int(14 * (1 - rad / 360))
        d.ellipse([w // 2 - rad, 430 - rad, w // 2 + rad, 430 + rad], fill=(73, 182, 155, alpha))

    # Perspective railway tracks converging to center
    vp = (w // 2, 540)
    d.polygon([(80, h), (w - 80, h), (vp[0] + 50, vp[1]), (vp[0] - 50, vp[1])], fill=(10, 18, 20, 255))
    d.line([(160, h), (vp[0] - 28, vp[1])], fill=(73, 182, 155, 190), width=5)
    d.line([(w - 160, h), (vp[0] + 28, vp[1])], fill=(73, 182, 155, 190), width=5)
    for i in range(1, 16):
        t = (i / 16) ** 1.65
        y = int(vp[1] + (h - vp[1]) * t)
        hw = int(35 + 310 * t)
        d.line([(vp[0] - hw, y), (vp[0] + hw, y)], fill=(38, 86, 82, 180), width=max(2, int(9 * t)))

    # Looming commuter train front silhouette
    tx1, ty1, tx2, ty2 = 225, 240, 675, 760
    d.rounded_rectangle([tx1, ty1, tx2, ty2], radius=28, fill=(11, 22, 24, 255), outline=(73, 182, 155, 220), width=4)
    # Glowing emerald windshield windows
    d.rectangle([265, 310, 435, 455], fill=(82, 214, 182, 220), outline=(8, 20, 20, 255), width=4)
    d.rectangle([465, 310, 635, 455], fill=(82, 214, 182, 220), outline=(8, 20, 20, 255), width=4)
    # Eerie shadowless figure silhouette inside left window
    d.ellipse([325, 340, 378, 398], fill=(10, 24, 24, 235))
    d.polygon([(295, 455), (322, 398), (382, 398), (410, 455)], fill=(10, 24, 24, 235))
    # Headlights
    for hx in (295, 605):
        d.ellipse([hx - 48, 560 - 48, hx + 48, 560 + 48], fill=(140, 255, 226, 45))
        d.ellipse([hx - 20, 560 - 20, hx + 20, 560 + 20], fill=(220, 255, 246, 240))

    # Digital clock stamp 00:07
    d.rectangle([310, 145, 590, 220], fill=(8, 14, 16, 255), outline=(214, 40, 40, 255), width=3)
    draw_centered_lines(d, w // 2, 158, ["00 : 07"], load_font(FONT_LOGO, 48), fill="#FF4747", tracking=6)

    # Graphic cover typography
    draw_centered_lines(d, w // 2, 855, ["KERETA TERAKHIR"], load_font(FONT_LOGO, 72), fill="#F2F7F5", stroke_width=5, stroke_fill="#061010")
    draw_centered_lines(d, w // 2, 955, ["SUPERNATURAL HORROR  •  PERON NOL"], load_font(FONT_MONO, 20), fill="#49B69B", tracking=4)
    d.rectangle([28, 28, w - 28, h - 28], outline=(73, 182, 155, 110), width=2)
    return img.convert("RGB")


def make_cover_neon(w=900, h=1200):
    img = Image.new("RGBA", (w, h), (12, 15, 29, 255))
    draw_gradient(img, "#090b16", "#1d142b")
    d = ImageDraw.Draw(img)

    # Cyber grid lines
    for y in range(620, h, 36):
        d.line([(0, y), (w, y)], fill=(56, 228, 217, 45), width=1)
    for x in range(-400, w + 400, 90):
        d.line([(w // 2, 610), (x, h)], fill=(56, 228, 217, 40), width=1)

    # Glowing cyber sun/dome behind Jakarta megatowers
    d.ellipse([190, 170, 710, 690], fill=(255, 77, 46, 225))
    for stripe_y in range(360, 690, 26):
        d.rectangle([180, stripe_y, 720, stripe_y + int((stripe_y - 340) / 28)], fill=(18, 16, 36, 255))

    # Megacity towers & Monas-inspired cyber spire
    towers = [
        (40, 420, 150, 790), (165, 310, 265, 790), (280, 470, 370, 790),
        (530, 350, 640, 790), (655, 280, 765, 790), (780, 440, 880, 790)
    ]
    for x1, y1, x2, y2 in towers:
        d.rectangle([x1, y1, x2, y2], fill=(10, 12, 24, 255), outline=(56, 228, 217, 130), width=2)
        for wy in range(y1 + 24, y2 - 20, 28):
            d.line([(x1 + 14, wy), (x2 - 14, wy)], fill=(255, 77, 46, 150), width=3)

    # Central cyber spire silhouette
    d.polygon([(450, 140), (470, 520), (505, 550), (485, 790), (415, 790), (395, 550), (430, 520)], fill=(10, 12, 22, 255), outline=(56, 228, 217, 255), width=3)
    d.ellipse([434, 124, 466, 156], fill=(56, 228, 217, 255))

    # Sharp diagonal neon slashes
    d.polygon([(0, 815), (w, 735), (w, 762), (0, 842)], fill=(56, 228, 217, 235))
    d.polygon([(0, 848), (w, 768), (w, 782), (0, 862)], fill=(255, 77, 46, 240))

    draw_centered_lines(d, w // 2, 895, ["NEON JAKARTA"], load_font(FONT_LOGO, 84), fill="#F5F8FF", stroke_width=6, stroke_fill="#0A0C18")
    draw_centered_lines(d, w // 2, 995, ["2089  //  CYBERPUNK ACTION"], load_font(FONT_MONO, 24), fill="#38E4D9", tracking=5)
    d.rectangle([28, 28, w - 28, h - 28], outline=(255, 77, 46, 130), width=2)
    return img.convert("RGB")


def make_cover_kopi(w=900, h=1200):
    img = Image.new("RGBA", (w, h), (31, 22, 17, 255))
    draw_gradient(img, "#1b130e", "#382419")
    d = ImageDraw.Draw(img)
    draw_halftone_dots(d, w, h, 20, (247, 227, 198, 20), 1.5)

    # Warm glowing lantern moon circle
    for rad in range(300, 110, -25):
        d.ellipse([w // 2 - rad, 360 - rad, w // 2 + rad, 360 + rad], fill=(217, 147, 76, 16))
    d.ellipse([w // 2 - 155, 360 - 155, w // 2 + 155, 360 + 155], fill=(232, 164, 86, 235), outline=(247, 227, 198, 200), width=4)

    # Stylized rising coffee steam ribbons
    for ox in (-55, 0, 55):
        pts = []
        for i in range(28):
            y = 580 - i * 13
            x = w // 2 + ox + int(math.sin(i * 0.45 + ox) * 18)
            pts.append((x, y))
        d.line(pts, fill=(247, 227, 198, 210), width=7)

    # Minimalist ceramic coffee cup & saucer (Japanese printshop style)
    d.ellipse([265, 715, 635, 780], fill=(242, 224, 198, 255), outline=(26, 18, 14, 255), width=5)
    d.chord([305, 480, 595, 755], start=0, end=180, fill=(242, 224, 198, 255), outline=(26, 18, 14, 255), width=5)
    d.rectangle([305, 585, 595, 630], fill=(242, 224, 198, 255))
    d.ellipse([305, 565, 595, 620], fill=(64, 38, 24, 255), outline=(26, 18, 14, 255), width=5)
    d.arc([560, 600, 650, 700], start=-90, end=90, fill=(242, 224, 198, 255), width=14)

    # Hanging lantern badge top-right
    d.rectangle([670, 95, 790, 245], fill=(214, 40, 40, 235), outline=(247, 227, 198, 230), width=3)
    draw_centered_lines(d, 730, 122, ["03:00", "BUKA"], load_font(FONT_MONO, 24), fill="#FFF6E8", line_gap=10)

    draw_centered_lines(d, w // 2, 855, ["WARUNG KOPI", "PUKUL TIGA"], load_font(FONT_LOGO, 72), fill="#F7E3C6", line_gap=12, stroke_width=5, stroke_fill="#18100C")
    draw_centered_lines(d, w // 2, 1045, ["SLICE OF LIFE  •  HEALING DRAMA"], load_font(FONT_MONO, 20), fill="#E0A15A", tracking=4)
    d.rectangle([28, 28, w - 28, h - 28], outline=(247, 227, 198, 110), width=2)
    return img.convert("RGB")


def make_cover_pedang(w=900, h=1200):
    img = Image.new("RGBA", (w, h), (26, 14, 14, 255))
    draw_gradient(img, "#180b0b", "#381212")
    d = ImageDraw.Draw(img)
    draw_halftone_dots(d, w, h, 16, (242, 223, 196, 22), 1.5)

    # Massive volcanic crimson sun
    d.ellipse([130, 140, 770, 780], fill=(196, 36, 36, 245), outline=(212, 154, 58, 220), width=5)

    # Dramatic Nusantara volcano mountain silhouettes
    d.polygon([(0, 840), (240, 490), (450, 710), (680, 420), (w, 770), (w, h), (0, h)], fill=(18, 10, 10, 255))
    d.polygon([(0, 900), (160, 640), (380, 820), (590, 560), (w, 860), (w, h), (0, h)], fill=(12, 7, 8, 255))

    # Razor-sharp keris / sword diagonal metallic slash across the sun
    d.polygon([(120, 780), (775, 165), (795, 185), (160, 815)], fill=(242, 223, 196, 255))
    d.polygon([(140, 795), (785, 175), (790, 180), (150, 805)], fill=(212, 154, 58, 255))

    # Gold calligraphy seal
    d.rectangle([90, 100, 185, 195], fill=(212, 154, 58, 240), outline=(18, 10, 10, 255), width=4)
    draw_centered_lines(d, 138, 120, ["V"], load_font(FONT_LOGO, 54), fill="#180B0B")

    draw_centered_lines(d, w // 2, 855, ["PEDANG", "TANAH MERAH"], load_font(FONT_LOGO, 78), fill="#F2DFC4", line_gap=10, stroke_width=6, stroke_fill="#120808")
    draw_centered_lines(d, w // 2, 1052, ["HISTORICAL SILAT  •  FANTASY ACTION"], load_font(FONT_MONO, 20), fill="#D49A3A", tracking=4)
    d.rectangle([28, 28, w - 28, h - 28], outline=(212, 154, 58, 130), width=2)
    return img.convert("RGB")


def make_cover_meja9(w=900, h=1200):
    img = Image.new("RGBA", (w, h), (17, 15, 20, 255))
    draw_gradient(img, "#0d0c11", "#241118")
    d = ImageDraw.Draw(img)
    draw_halftone_dots(d, w, h, 18, (243, 236, 226, 20), 1.4)

    # Overhead interrogation spotlight cone
    d.polygon([(w // 2 - 40, 0), (w // 2 + 40, 0), (w - 40, h), (40, h)], fill=(243, 236, 226, 16))

    # Oversized crisp playing card centerpiece (IX)
    cx1, cy1, cx2, cy2 = 215, 145, 685, 775
    d.rounded_rectangle([cx1 + 14, cy1 + 14, cx2 + 14, cy2 + 14], radius=18, fill=(201, 42, 62, 230))
    d.rounded_rectangle([cx1, cy1, cx2, cy2], radius=18, fill=(243, 236, 226, 255), outline=(17, 15, 20, 255), width=6)
    d.rounded_rectangle([cx1 + 22, cy1 + 22, cx2 - 22, cy2 - 22], radius=10, outline=(201, 42, 62, 180), width=2)

    # Top-left & bottom-right card indices
    draw_centered_lines(d, cx1 + 64, cy1 + 42, ["IX"], load_font(FONT_LOGO, 54), fill="#C92A3E")
    draw_centered_lines(d, cx2 - 64, cy2 - 110, ["IX"], load_font(FONT_LOGO, 54), fill="#C92A3E")

    # Giant crimson diamond emblem in center of card
    mx, my = w // 2, 460
    d.polygon([(mx, my - 150), (mx + 115, my), (mx, my + 150), (mx - 115, my)], fill=(201, 42, 62, 255))
    d.polygon([(mx, my - 72), (mx + 55, my), (mx, my + 72), (mx - 55, my)], fill=(17, 15, 20, 255))
    draw_centered_lines(d, mx, my - 30, ["9"], load_font(FONT_LOGO, 56), fill="#F3ECE2")

    draw_centered_lines(d, w // 2, 865, ["MEJA NO. 9"], load_font(FONT_LOGO, 92), fill="#F3ECE2", stroke_width=6, stroke_fill="#0D0C11")
    draw_centered_lines(d, w // 2, 980, ["PSYCHOLOGICAL THRILLER  •  MIND GAME"], load_font(FONT_MONO, 20), fill="#E34C5E", tracking=4)
    d.rectangle([28, 28, w - 28, h - 28], outline=(201, 42, 62, 135), width=2)
    return img.convert("RGB")


# ==================== GENRE-THEMED STORYBOARD PANEL ART ====================
def make_themed_panel(w, h, panel_id, shot, palette, accent_hex, panel_num):
    """Clean genre-tinted graphic-novel panel (zero dev/dummy tags)."""
    img = Image.new("RGBA", (w, h), (16, 18, 28, 255))
    draw_gradient(img, palette[0], palette[1])
    d = ImageDraw.Draw(img)
    acc = hex_to_rgb(accent_hex)

    # Halftone screen-tone + atmospheric diagonal light shaft
    draw_halftone_dots(d, w, h, 18, (acc[0], acc[1], acc[2], 24), 1.4)
    d.polygon([(0, h), (int(w * 0.38), 0), (int(w * 0.66), 0), (int(w * 0.24), h)], fill=(acc[0], acc[1], acc[2], 24))
    d.polygon([(int(w * 0.65), h), (w, int(h * 0.22)), (w, h)], fill=(8, 9, 14, 150))

    # Clean narrative scene description (no PANEL/EP IDs)
    clean_desc = shot.split("—", 1)[-1].strip() if "—" in shot else shot
    f_shot = load_font(FONT_NARRATION, 20)
    wrapped = textwrap.wrap(clean_desc, width=44)
    cy = h // 2 - (len(wrapped) * 14)
    draw_centered_lines(d, w // 2, cy, wrapped, f_shot, fill=(238, 240, 246, 175), line_gap=8)
    return img


def draw_series_banner(canvas, x, y, w, h, title, subtitle, bg_hex, accent_hex):
    scale = 2
    hi = Image.new("RGBA", (w * scale, h * scale), (12, 14, 24, 255))
    draw_gradient(hi, bg_hex, "#0b0c14")
    hd = ImageDraw.Draw(hi)
    acc = hex_to_rgb(accent_hex)

    cx = (w * scale) // 2
    cy = int((h * scale) * (0.43 if subtitle else 0.50))

    # Accent diagonal slash
    hd.polygon([
        (cx - 340 * scale, cy + 40 * scale),
        (cx + 350 * scale, cy - 48 * scale),
        (cx + 338 * scale, cy - 26 * scale),
        (cx - 352 * scale, cy + 52 * scale),
    ], fill=(acc[0], acc[1], acc[2], 235))

    f_size = 64 if len(title) <= 15 else 52
    f_logo = load_font(FONT_LOGO, f_size * scale)
    bbox = hd.textbbox((0, 0), title, font=f_logo, stroke_width=5 * scale)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx, ty = cx - tw // 2 - bbox[0], cy - th // 2 - bbox[1]
    hd.text((tx + 4 * scale, ty + 5 * scale), title, font=f_logo, fill=(5, 6, 10, 230), stroke_width=5 * scale, stroke_fill=(5, 6, 10, 230))
    hd.text((tx, ty), title, font=f_logo, fill=(248, 250, 255, 255), stroke_width=4 * scale, stroke_fill=(10, 12, 20, 255))

    if subtitle:
        f_sub = load_font(FONT_NAMEPLATE_SUB, 20 * scale)
        draw_centered_lines(hd, cx, int(h * scale * 0.72), [subtitle], f_sub, fill=(240, 224, 172, 255), tracking=4 * scale)

    hd.rectangle([0, 0, w * scale - 1, h * scale - 1], outline=(10, 12, 20, 255), width=4 * scale)
    canvas.alpha_composite(hi.resize((w, h), Image.Resampling.LANCZOS), (x, y))


def compile_simple_episode(series_spec, ep_spec):
    slug = series_spec["id"]
    ep_id = ep_spec["id"]
    ep_out_dir = os.path.join(OUTPUT_DIR, slug, ep_id)
    os.makedirs(ep_out_dir, exist_ok=True)

    # Save JSON storyboard spec cleanly in episodes/<slug>/<ep_id>.json
    ep_json_dir = os.path.join(EPISODES_DIR, slug)
    os.makedirs(ep_json_dir, exist_ok=True)
    with open(os.path.join(ep_json_dir, f"{ep_id}.json"), "w", encoding="utf-8") as f:
        json.dump(ep_spec, f, ensure_ascii=False, indent=2)

    palette = series_spec["palette"]
    accent = series_spec["accent"]
    pages_imgs = []
    page_rel_paths = []

    # Split panels cleanly into 2 crisp vertical pages per episode
    panels = ep_spec["panels"]
    split_at = (len(panels) + 1) // 2
    chunks = [panels[:split_at], panels[split_at:]]

    panel_counter = 0
    for p_idx, chunk in enumerate(chunks, start=1):
        est_h = 280 + sum(b.get("height", 580) + 70 for b in chunk) + (460 if p_idx == len(chunks) else 120)
        canvas = Image.new("RGBA", (PAGE_W, est_h), (255, 255, 255, 255))
        y = 34

        if p_idx == 1:
            draw_series_banner(
                canvas, MARGIN_X, y, PANEL_W, 205,
                series_spec["title"],
                f"EPISODE {ep_spec['number']}  •  {ep_spec['title']}",
                palette[0], accent
            )
            y += 205 + 48

        for blk in chunk:
            if blk.get("type") == "black_pause":
                bh = blk.get("height", 175)
                d = ImageDraw.Draw(canvas)
                d.rectangle([MARGIN_X, y, MARGIN_X + PANEL_W, y + bh], fill=(8, 9, 15, 255))
                txt = blk.get("text", "...")
                draw_centered_lines(d, PAGE_W // 2, y + bh // 2 - 18, [txt], load_font(FONT_NAMEPLATE_SUB, 44 if txt == "..." else 24), fill="#FFFFFF", tracking=8 if txt == "..." else 3)
                y += bh + 44
                continue

            panel_counter += 1
            h = blk.get("height", 620)
            real_panel_path = os.path.join(ASSETS_DIR, slug, ep_id, f"p{panel_counter:02d}.jpg")
            if os.path.exists(real_panel_path):
                p_img = fit_cover(Image.open(real_panel_path), PANEL_W, h, anchor_x=blk.get("anchor_x", 0.5), anchor_y=blk.get("anchor_y", 0.35))
            else:
                p_img = make_themed_panel(PANEL_W, h, f"{ep_id}_p{panel_counter:02d}", blk["shot"], palette, accent, panel_counter)
            draw_panel_frame(canvas, p_img, MARGIN_X, y, border_w=4)

            for nb in blk.get("narration", []):
                draw_narration_box(canvas, nb["lines"], x=nb["x"], y=y + nb["y"], font_size=nb.get("font_size", 22), align=nb.get("align", "left"))
            for sfx in blk.get("sfx", []):
                draw_sfx(canvas, sfx["text"], x=sfx["x"], y=y + sfx["y"], font_size=sfx.get("font_size", 58), angle=sfx.get("angle", -8))
            for sb in blk.get("bubbles", []):
                tail = (sb["tail"][0], y + sb["tail"][1]) if sb.get("tail") else None
                draw_speech_bubble(canvas, sb["lines"], cx=sb["cx"], cy=y + sb["cy"], tail_tip=tail, font_size=sb.get("font_size", 21))
            for npb in blk.get("nameplates", []):
                draw_nameplate(canvas, npb["title"], npb["subtitle"], x=npb["x"], y=y + npb["y"], align=npb.get("align", "right"))

            y += h + 56

        if p_idx == len(chunks):
            draw_narration_box(canvas, ep_spec["ending_narration"], x=PAGE_W // 2, y=y + 6, font_size=23, align="center")
            y += 122
            draw_series_banner(canvas, MARGIN_X + 80, y, PANEL_W - 160, 160, series_spec["title"], None, palette[0], accent)
            y += 160 + 42
            d = ImageDraw.Draw(canvas)
            draw_centered_lines(d, PAGE_W // 2, y, ["BERSAMBUNG..."], load_font(FONT_NARRATION, 30), fill="#11131C", tracking=5)
            y += 48
            if ep_spec.get("next_teaser"):
                draw_centered_lines(d, PAGE_W // 2, y, [ep_spec["next_teaser"]], load_font(FONT_NAMEPLATE_SUB, 17), fill="#5A6078", tracking=2)
                y += 40
            y += 20

        final_img = canvas.crop((0, 0, PAGE_W, y)).convert("RGB")
        out_jpg = os.path.join(ep_out_dir, f"{ep_id}_page{p_idx:02d}.jpg")
        final_img.save(out_jpg, quality=92, subsampling=0)
        pages_imgs.append(final_img)
        page_rel_paths.append(f"../output/{slug}/{ep_id}/{ep_id}_page{p_idx:02d}.jpg")

    pdf_file = f"{slug}_{ep_id}.pdf"
    pdf_abs = os.path.join(ep_out_dir, pdf_file)
    pages_imgs[0].save(pdf_abs, save_all=True, append_images=pages_imgs[1:], resolution=150.0)
    print(f"  [{slug.upper()} {ep_id.upper()}] {ep_spec['title']} -> {len(pages_imgs)} pages + PDF")
    return page_rel_paths, f"../output/{slug}/{ep_id}/{pdf_file}", panel_counter


# ==================== 5 NEW ORIGINAL COMIC SERIES SPECS ====================
NEW_SERIES_DATA = [
    {
        "id": "kereta-terakhir",
        "title": "KERETA TERAKHIR 00:07",
        "tagline": "JANGAN NAIK JIKA KAU MASIH PUNYA BAYANGAN",
        "season": "SEASON 1",
        "genre": "Supernatural Horror · Mystery",
        "tags": ["horror", "mystery"],
        "status": "BARU · 3 EPISODE",
        "accent": "#1e8c75",
        "palette": ["#081414", "#1a3d3c", "#49b69b", "#d9e6e2"],
        "cover_fn": make_cover_kereta,
        "synopsis": "Setiap malam pukul 00:07, satu rangkaian KRL tua berhenti di peron kosong yang tak ada di jadwal resmi. Raka, masinis magang yang mencari kakaknya yang hilang 3 tahun lalu, nekat melangkah masuk ke gerbong yang seluruh penumpangnya tidak memiliki bayangan.",
        "characters": [
            {"name": "RAKA", "alias": "MASINIS MAGANG // PENCARI", "sector": "PERON NOL", "age": "20 Tahun", "style": "Observasi Jalur & Senter Darurat", "quote": "Kalau Kakak masih ada di jalur ini, aku akan menjemputnya.", "debutEp": 0, "portrait": None, "debut": "PROTAGONIS", "stats": {"kekuatan": 58, "kecepatan": 74, "taktik": 86, "ketahanan": 88}, "bio": "Masinis magang pendiam yang menemukan jam saku kakaknya tertinggal di dekat rel mati Stasiun Manggarai."},
            {"name": "KONDEKTUR 07", "alias": "PENJAGA GERBONG // TANPA WAJAH", "sector": "GERBONG 01", "age": "Tak Diketahui", "style": "Pemeriksa Tiket Jiwa", "quote": "Tiket pulang hanya berlaku bagi yang belum menoleh ke belakang.", "debutEp": 0, "portrait": None, "debut": "ENTITAS UTAMA", "stats": {"kekuatan": 90, "kecepatan": 82, "taktik": 94, "ketahanan": 99}, "bio": "Sosok berseragam masinis tua tahun 1980-an yang muncul setiap pintu otomatis menutup tepat pukul 00:07."},
            {"name": "SARI", "alias": "PENUMPANG GERBONG 4", "sector": "GERBONG 04", "age": "19 Tahun", "style": "Ingatan Terpotong", "quote": "Jangan duduk di kursi dekat jendela, mereka suka mengetuk dari luar.", "debutEp": 1, "portrait": None, "debut": "DEBUT EP 02", "stats": {"kekuatan": 44, "kecepatan": 65, "taktik": 84, "ketahanan": 72}, "bio": "Satu-satunya penumpang yang masih menyadari bahwa kereta ini tidak pernah benar-benar tiba di stasiun tujuan."},
            {"name": "BAGAS", "alias": "KAKAK RAKA // MASINIS HILANG", "sector": "LOKOMOTIF", "age": "25 Tahun", "style": "Peta Rel Bawah Tanah", "quote": "Hentikan rem darurat sebelum melewati Terowongan Kelima.", "debutEp": 2, "portrait": None, "debut": "DEBUT EP 03", "stats": {"kekuatan": 72, "kecepatan": 70, "taktik": 92, "ketahanan": 85}, "bio": "Kakak Raka yang menghilang tiga tahun silam saat bertugas di shift tengah malam."}
        ],
        "episodes": [
            {
                "id": "ep01", "number": 1, "title": "PERON NOL", "time_of_day": "Tengah Malam (00:05)",
                "summary": "Lampu peron berkedip hijau saat jadwal digital berubah sendiri menjadi 00:07—dan kereta tua tanpa masinis meluncur masuk.",
                "ending_narration": ["PINTU OTOMATIS MENUTUP.", "TIDAK ADA JALAN KELUAR SAMPAI STASIUN BERIKUTNYA."],
                "next_teaser": "SELANJUTNYA: EPISODE 2 — GERBONG TANPA BAYANGAN",
                "panels": [
                    {"height": 540, "shot": "Wide Shot — Peron stasiun kosong berkabut tipis jam 00:05", "narration": [{"lines": ["KERETA TERAKHIR SEHARUSNYA BERANGKAT PUKUL 23.45."], "x": 56, "y": -18}], "sfx": [{"text": "KRRRZZT...", "x": 720, "y": 440, "font_size": 44, "angle": -5}]},
                    {"height": 680, "shot": "Medium Shot — Raka menatap papan jadwal yang berubah jadi 00:07", "nameplates": [{"title": "RAKA", "subtitle": ["MASINIS MAGANG"], "x": 900, "y": 510}], "bubbles": [{"lines": ["PERON NOL?", "SEJAK KAPAN STASIUN INI", "PUNYA PERON NOL?!"], "cx": 270, "cy": 135, "tail": [430, 260]}]},
                    {"height": 620, "shot": "Dramatic Reveal — Rangkaian KRL tua bercahaya hijau pucat berhenti perlahan", "sfx": [{"text": "CIIIIITTT!!", "x": 480, "y": 210, "font_size": 72, "angle": -9}], "narration": [{"lines": ["DI DALAM KACA BEREMBUN, PULUHAN ORANG BERDIRI DIAM."], "x": 900, "y": 530, "align": "right"}]},
                    {"type": "black_pause", "height": 165, "text": "PINTU TERBUKA."},
                    {"height": 680, "shot": "Suspense — Raka melihat jam saku kakaknya tergeletak di lantai gerbong", "bubbles": [{"lines": ["ITU... JAM SAKU KAK BAGAS!"], "cx": 260, "cy": 130, "tail": [410, 250]}, {"lines": ["SILAKAN MASUK.", "KERETA AKAN BERANGKAT."], "cx": 710, "cy": 540, "tail": [555, 420]}]}
                ]
            },
            {
                "id": "ep02", "number": 2, "title": "GERBONG TANPA BAYANGAN", "time_of_day": "00:14 — Di Dalam Kereta",
                "summary": "Raka menyadari lantai di bawah kaki para penumpang benar-benar kosong tanpa bayangan—dan seorang gadis menarik lengannya.",
                "ending_narration": ["LANGKAH SEPATU BERAT TERDENGAR DARI GERBONG DEPAN.", "KONDEKTUR 07 SEDANG MEMERIKSA TIKET."],
                "next_teaser": "SELANJUTNYA: EPISODE 3 — STASIUN AKHIR",
                "panels": [
                    {"height": 620, "shot": "Eerie Detail — Lantai gerbong berkedip hijau; hanya Raka yang punya bayangan", "narration": [{"lines": ["DI BAWAH LAMPU NEON YANG BERKEDIP..."], "x": 56, "y": 22}], "bubbles": [{"lines": ["MEREKA... TIDAK PUNYA", "BAYANGAN SAMA SEKALI."], "cx": 710, "cy": 500, "tail": [535, 390]}]},
                    {"height": 640, "shot": "Sudden Grab — Sari menarik jaket Raka menjauh dari jendela berkabut", "sfx": [{"text": "GREP!", "x": 240, "y": 210, "font_size": 56, "angle": -10}], "nameplates": [{"title": "SARI", "subtitle": ["PENUMPANG GERBONG 4"], "x": 900, "y": 485}], "bubbles": [{"lines": ["JANGAN TATAP MATA MEREKA!", "TUNDUKKAN KEPALAMU SEKARANG!"], "cx": 280, "cy": 125, "tail": [430, 250]}]},
                    {"height": 580, "shot": "Tension — Ketukan pelan terdengar dari kaca jendela luar di tengah terowongan gelap", "sfx": [{"text": "TOK... TOK... TOK...", "x": 490, "y": 240, "font_size": 48, "angle": -4}]},
                    {"height": 660, "shot": "Cliffhanger — Pintu penghubung gerbong bergeser terbuka, siluet Kondektur 07 muncul", "bubbles": [{"lines": ["TIKET... HARAP DISIAPKAN."], "cx": 690, "cy": 135, "tail": [510, 265]}]}
                ]
            },
            {
                "id": "ep03", "number": 3, "title": "STASIUN AKHIR", "time_of_day": "00:29 — Menuju Lokomotif",
                "summary": "Berlari menembus gerbong yang memanjang tanpa ujung, Raka menemukan suara kakaknya di ruang kemudi lokomotif.",
                "ending_narration": ["REM DARURAT DITARIK.", "TETAPI PINTU DEPAN TERBUKA KE KOTA YANG TAK DIKENAL."],
                "next_teaser": "ARC BERIKUTNYA SEGERA HADIR DI TINTA PRESS",
                "panels": [
                    {"height": 660, "shot": "Chase Action — Raka dan Sari berlari melewati lorong gerbong yang mulai membeku", "sfx": [{"text": "BRAAK!!", "x": 250, "y": 215, "font_size": 68, "angle": -11}], "bubbles": [{"lines": ["PINTU LOKOMOTIF DI DEPAN!", "JANGAN MENOLEH!"], "cx": 700, "cy": 130, "tail": [530, 255]}]},
                    {"height": 640, "shot": "Reveal — Kabin masinis kosong, namun radio kabin menyala dengan suara Bagas", "bubbles": [{"lines": ["RAKA?! KAU NAIK KERETA ITU?!", "TARIK TUAS MERAH SEKARANG JUGA!"], "cx": 285, "cy": 140, "tail": [440, 270]}]},
                    {"type": "black_pause", "height": 165, "text": "KRRREEEEKKK..."},
                    {"height": 680, "shot": "Season Hook — Kereta berhenti di stasiun tua yang terbalik di bawah langit zamrud", "narration": [{"lines": ["SELAMAT DATANG DI STASIUN AKHIR."], "x": 480, "y": 585, "align": "center"}]}
                ]
            }
        ]
    },
    {
        "id": "neon-jakarta",
        "title": "NEON JAKARTA 2089",
        "tagline": "INGATANMU ADALAH BARANG SELUNDUPAN",
        "season": "SEASON 1",
        "genre": "Cyberpunk · Sci-Fi Action",
        "tags": ["cyberpunk", "action"],
        "status": "BARU · 3 EPISODE",
        "accent": "#e8452c",
        "palette": ["#0c0f1d", "#1b2240", "#ff4d2e", "#38e4d9"],
        "cover_fn": make_cover_neon,
        "synopsis": "Di bawah kubah pelindung banjir megakota Jakarta 2089, kurir memori ilegal bernama Kael ('Volt') mencuri chip kenangan terlarang milik korporasi Nusantara Grid—dan menemukan wajahnya sendiri dalam berkas proyek eksperimen yang seharusnya sudah dimusnahkan.",
        "characters": [
            {"name": "KAEL", "alias": "KURIR MEMORI // VOLT", "sector": "SEKTOR TANGGUL", "age": "21 Tahun", "style": "Parkour Cyber-Frame & Taser Glove", "quote": "Di kota ini, nyawa murah—yang mahal cuma kebenaran.", "debutEp": 0, "portrait": None, "debut": "PROTAGONIS", "stats": {"kekuatan": 78, "kecepatan": 95, "taktik": 84, "ketahanan": 80}, "bio": "Kurir data bawah tanah dengan implan refleks optik murah yang berlari di atas atap menara hujan asam."},
            {"name": "MIRA", "alias": "PERETAS SINYAL // ECHO", "sector": "PASAR GLODOK 2.0", "age": "19 Tahun", "style": "Drone Jammer & Dekripsi Neural", "quote": "Chip yang kau curi itu bukan data bank, Kael. Itu namamu.", "debutEp": 0, "portrait": None, "debut": "PARTNER", "stats": {"kekuatan": 48, "kecepatan": 76, "taktik": 97, "ketahanan": 64}, "bio": "Teknisi peretas dari pasar gelap elektronik bawah tanggul yang memandu Kael lewat kanal radio terenkripsi."},
            {"name": "KAPTEN VERA", "alias": "EKSEKUTOR NUSANTARA GRID", "sector": "MENARA KUBAH", "age": "28 Tahun", "style": "Exo-Blade & Drone Pemburu", "quote": "Aset hilang nomor 09 harus kembali—utuh atau dalam bentuk chip.", "debutEp": 1, "portrait": None, "debut": "ANTAGONIS", "stats": {"kekuatan": 92, "kecepatan": 90, "taktik": 88, "ketahanan": 91}, "bio": "Komandan unit pembersih korporasi yang tak pernah gagal melacak buronan di seluruh 40 lantai kota."}
        ],
        "episodes": [
            {
                "id": "ep01", "number": 1, "title": "KURIR MEMORI", "time_of_day": "22:40 — Hujan Neon",
                "summary": "Melompati gedung pencakar langit di bawah kubah banjir, Kael kabur dari drone Nusantara Grid dengan chip merah di tangannya.",
                "ending_narration": ["LAYAR DEKRIPSI MIRA MENYALA.", "SUBJEK 09: KAEL — STATUS: DIMUSNAHKAN."],
                "next_teaser": "SELANJUTNYA: EPISODE 2 — SEKTOR BAWAH TANGGUL",
                "panels": [
                    {"height": 540, "shot": "Wide Cyber Skyline — Megakota Jakarta 2089 bermandikan neon oranye dan hujan", "narration": [{"lines": ["JAKARTA 2089. DI BAWAH KUBAH, SEMUA INGATAN BISA DIBELI."], "x": 56, "y": -18}]},
                    {"height": 680, "shot": "Parkour Action — Kael melompat antar atap menara menghindari laser drone", "sfx": [{"text": "BZZZTTT!!", "x": 265, "y": 195, "font_size": 68, "angle": -12}], "nameplates": [{"title": "KAEL", "subtitle": ["KURIR MEMORI // VOLT"], "x": 900, "y": 515}], "bubbles": [{"lines": ["MIRA! MATIKAN SENSOR", "BLOK 14 SEKARANG!"], "cx": 700, "cy": 125, "tail": [535, 250]}]},
                    {"height": 620, "shot": "Workshop — Di markas bawah tanah, Mira menyambungkan chip merah ke monitor", "bubbles": [{"lines": ["KAEL... KAU HARUS LIHAT INI.", "FILE INI BUKAN MILIK KLIEN."], "cx": 270, "cy": 135, "tail": [430, 260]}]},
                    {"height": 640, "shot": "Twist Close-Up — Wajah Kael terpampang di layar merah korporasi: SUBJEK 09", "narration": [{"lines": ["INGATAN YANG KUCURI... ADALAH MASA LALUKU SENDIRI."], "x": 900, "y": 545, "align": "right"}]}
                ]
            },
            {
                "id": "ep02", "number": 2, "title": "SEKTOR BAWAH TANGGUL", "time_of_day": "01:15 — Pasar Gelap",
                "summary": "Unit pembersih Nusantara Grid dipimpin Kapten Vera mengepung pasar bawah tanggul untuk merebut paksa chip 09.",
                "ending_narration": ["SARUNG TANGAN VOLT MENYALA BIRU.", "DUEL DI ATAS JEMBATAN KACA DIMULAI."],
                "next_teaser": "SELANJUTNYA: EPISODE 3 — PROTOKOL HANTU",
                "panels": [
                    {"height": 620, "shot": "Ambush — Kapten Vera mendarat dari helikopter senyap ke tengah pasar neon", "sfx": [{"text": "KRAAASH!!", "x": 490, "y": 240, "font_size": 74, "angle": -9}], "nameplates": [{"title": "VERA", "subtitle": ["EKSEKUTOR GRID"], "x": 58, "y": 470, "align": "left"}]},
                    {"height": 640, "shot": "Confrontation — Pedang plasma Vera menyala di depan Kael yang melindungi Mira", "bubbles": [{"lines": ["SERAHKAN CHIP 09.", "KAU CUMA BARANG RUSAK", "YANG LUPA PULANG."], "cx": 280, "cy": 135, "tail": [440, 265]}, {"lines": ["COBA AMBIL SENDIRI."], "cx": 725, "cy": 525, "tail": [565, 410]}]},
                    {"height": 660, "shot": "Action Clash — Sarung tangan kejut Kael menahan bilah cyber Vera memercikkan petir", "sfx": [{"text": "ZZZAAAP!!", "x": 470, "y": 310, "font_size": 78, "angle": -11}]}
                ]
            },
            {
                "id": "ep03", "number": 3, "title": "PROTOKOL HANTU", "time_of_day": "03:00 — Menara Kubah",
                "summary": "Kael mengaktifkan cadangan memori di dalam chip 09—membuka kembali kemampuan bertarung yang lama terkunci di otaknya.",
                "ending_narration": ["SIARAN PERETASAN MIRA MENEMBUS SELURUH LAYAR KOTA.", "REVOLUSI DIMULAI."],
                "next_teaser": "ARC BERIKUTNYA SEGERA HADIR DI TINTA PRESS",
                "panels": [
                    {"height": 620, "shot": "Neural Awakening — Mata cyber Kael menyala cyan terang saat memori lama terbuka", "sfx": [{"text": "SYNC 100%", "x": 480, "y": 200, "font_size": 58, "angle": -4}]},
                    {"height": 680, "shot": "Finishing Move — Kael melesat melewati pertahanan Vera dan memutus sinyal drone kota", "bubbles": [{"lines": ["NAMAKU KAEL.", "DAN AKU BUKAN ASET SIAPA PUN."], "cx": 290, "cy": 135, "tail": [455, 265]}]},
                    {"height": 600, "shot": "Wide Finale — Seluruh papan reklame raksasa Jakarta 2089 berkedip menampilkan bukti rahasia Grid", "narration": [{"lines": ["MALAM INI, KOTA AKAN TERBANGUN."], "x": 480, "y": 510, "align": "center"}]}
                ]
            }
        ]
    },
    {
        "id": "warung-kopi",
        "title": "WARUNG KOPI PUKUL TIGA",
        "tagline": "SECANGKIR KOPI UNTUK SATU PENYESALAN",
        "season": "SEASON 1",
        "genre": "Slice of Life · Healing Drama",
        "tags": ["slice-of-life", "drama"],
        "status": "BARU · 3 EPISODE",
        "accent": "#b86b24",
        "palette": ["#1f1611", "#523627", "#d9934c", "#f7e3c6"],
        "cover_fn": make_cover_kopi,
        "synopsis": "Di sudut gang sempit Yogyakarta, sebuah warung kopi kecil hanya buka dari tengah malam sampai subuh. Bapak Sena dan cucunya Laras memberi secangkir kopi tubruk gratis bagi siapa pun yang mau menuliskan satu penyesalan di buku catatan warung.",
        "characters": [
            {"name": "PAK SENA", "alias": "PERACIK KOPI // PENJAGA BUKU", "sector": "GANG SELATAN YOGYA", "age": "67 Tahun", "style": "Kopi Tubruk Arang & Pendengar Sunyi", "quote": "Kopi yang pahit tidak dibuat untuk dibuang, Nak. Cukup diminum pelan-pelan.", "debutEp": 0, "portrait": None, "debut": "PROTAGONIS", "stats": {"kekuatan": 40, "kecepatan": 45, "taktik": 90, "ketahanan": 94}, "bio": "Pensiunan penyair yang membuka warung kopi tengah malam sejak istrinya berpulang."},
            {"name": "LARAS", "alias": "CUCU PAK SENA // ILUSTRATOR", "sector": "MEJA KAYU", "age": "21 Tahun", "style": "Sketsa Pensil & Teh Jahe", "quote": "Setiap tamu selalu pulang dengan bahu sedikit lebih ringan.", "debutEp": 0, "portrait": None, "debut": "CO-PROTAGONIS", "stats": {"kekuatan": 42, "kecepatan": 60, "taktik": 85, "ketahanan": 82}, "bio": "Mahasiswi seni yang membantu kakeknya sambil diam-diam menggambar potret kecil para tamu malam."}
        ],
        "episodes": [
            {
                "id": "ep01", "number": 1, "title": "TAMU PERTAMA", "time_of_day": "01:10 — Gang Yogyakarta",
                "summary": "Seorang pekerja kantoran yang baru kehilangan pekerjaannya tersesat masuk ke warung kecil berbau kopi arang.",
                "ending_narration": ["DI BUKU CATATAN TUA, SATU KALIMAT BARU TERTULIS.", "“AKU LUPA KAPAN TERAKHIR KALI PULANG.”"],
                "next_teaser": "SELANJUTNYA: EPISODE 2 — HUJAN DI ATAS CANGKIR",
                "panels": [
                    {"height": 540, "shot": "Warm Establishing — Lentera kuning menyala hangat di ujung gang batu yang lengang", "narration": [{"lines": ["PADA JAM TIGA PAGI, KOTA TERASA TERLALU LUAS UNTUK SENDIRIAN."], "x": 56, "y": -18}]},
                    {"height": 640, "shot": "Cozy Interior — Pak Sena menyeduh kopi tubruk dengan air mendidih perlahan", "sfx": [{"text": "SHHHH...", "x": 230, "y": 460, "font_size": 44, "angle": -4}], "nameplates": [{"title": "PAK SENA", "subtitle": ["PERACIK WARUNG PUKUL TIGA"], "x": 900, "y": 485}], "bubbles": [{"lines": ["DUDUKLAH, NAK.", "MALAM INI DINGIN SEKALI."], "cx": 270, "cy": 135, "tail": [430, 260]}]},
                    {"height": 620, "shot": "Emotional Beat — Tamu menatap uap kopi yang naik sambil memegang pulpen", "bubbles": [{"lines": ["KALAU SAYA TULIS PENYESALAN", "DI BUKU INI... BENAR GRATIS?"], "cx": 700, "cy": 135, "tail": [520, 265]}, {"lines": ["GRATIS. ASAL KAU HABISKAN", "SELAGI HANGAT."], "cx": 265, "cy": 500, "tail": [425, 390]}]}
                ]
            },
            {
                "id": "ep02", "number": 2, "title": "HUJAN DI ATAS CANGKIR", "time_of_day": "02:45 — Gerimis Subuh",
                "summary": "Dua musisi jalanan yang berselisih paham berteduh di warung yang sama—dan menemukan sketsa lama mereka di dinding.",
                "ending_narration": ["HUJAN REDA MENJELANG SUBUH.", "GITAR TUA KEMBALI DIPETIK PELAN."],
                "next_teaser": "SELANJUTNYA: EPISODE 3 — SURAT UNTUK BESOK",
                "panels": [
                    {"height": 600, "shot": "Rainy Shelter — Laras menyerahkan dua handuk hangat kepada tamu yang basah kuyup", "nameplates": [{"title": "LARAS", "subtitle": ["CUCU PAK SENA"], "x": 58, "y": 455, "align": "left"}], "bubbles": [{"lines": ["TEH JAHE ATAU KOPI TUBRUK?", "BIAR TAK MASUK ANGIN."], "cx": 700, "cy": 135, "tail": [520, 260]}]},
                    {"height": 620, "shot": "Warm Resolution — Kedua sahabat lama saling melirik canggung lalu tertawa pelan", "bubbles": [{"lines": ["TERNYATA KITA MASIH SAMA-SAMA", "SUKA KOPI TANPA GULA."], "cx": 285, "cy": 140, "tail": [445, 265]}]}
                ]
            },
            {
                "id": "ep03", "number": 3, "title": "SURAT UNTUK BESOK", "time_of_day": "04:50 — Menjelang Pagi",
                "summary": "Saat warung hendak tutup, Laras menemukan halaman pertama buku catatan yang ternyata ditulis sendiri oleh kakeknya bertahun lalu.",
                "ending_narration": ["LAMPU LENTERA DIPADAMKAN.", "SAMPAI JUMPA LAGI PUKUL TIGA ESOK MALAM."],
                "next_teaser": "ARC BERIKUTNYA SEGERA HADIR DI TINTA PRESS",
                "panels": [
                    {"height": 620, "shot": "Golden Dawn — Cahaya fajar masuk lewat jendela kayu menyinari buku catatan penuh tulisan", "narration": [{"lines": ["RIBUAN PENYESALAN TERTINGGAL DI SINI—AGAR ESOK BISA DIMULAI LAGI."], "x": 56, "y": 24}]},
                    {"height": 640, "shot": "Heartwarming Close — Pak Sena dan Laras tersenyum menutup pintu kayu warung", "bubbles": [{"lines": ["BESOK KITA SEDUH LAGI, KEK."], "cx": 715, "cy": 135, "tail": [530, 260]}]}
                ]
            }
        ]
    },
    {
        "id": "pedang-tanah-merah",
        "title": "PEDANG TANAH MERAH",
        "tagline": "DI BAWAH KABUT BESI, SATU BILAH MENENTUKAN TAKDIR",
        "season": "SEASON 1",
        "genre": "Historical Silat · Fantasy Action",
        "tags": ["fantasy", "action"],
        "status": "BARU · 3 EPISODE",
        "accent": "#b3261e",
        "palette": ["#1a0e0e", "#6e1d1d", "#d49a3a", "#f2dfc4"],
        "cover_fn": make_cover_pedang,
        "synopsis": "Di era kerajaan Nusantara kuno yang terbelah oleh perang kabut besi, pendekar bayaran bermata satu bernama Surya mengawal gulungan peta pusaka menuju Gunung Api—dikejar tujuh panglima bayangan Laskar Gading.",
        "characters": [
            {"name": "SURYA", "alias": "PENDEKAR MATA SATU // TANAH MERAH", "sector": "LEMBAH VULKANIK", "age": "26 Tahun", "style": "Silat Golok Ganda & Langkah Kabut", "quote": "Bilahku tidak memilih tuan—hanya memilih janji yang sudah kuucap.", "debutEp": 0, "portrait": None, "debut": "PROTAGONIS", "stats": {"kekuatan": 91, "kecepatan": 89, "taktik": 85, "ketahanan": 94}, "bio": "Mantan pengawal istana yang kehilangan satu mata saat melindungi warga desa dari pembakaran Laskar Gading."},
            {"name": "KIRANA", "alias": "PEWARIS PETA PUSAKA", "sector": "GUNUNG API", "age": "18 Tahun", "style": "Panah Bambu & Ramuan Hutan", "quote": "Kalau peta ini jatuh ke tangan mereka, seluruh lembah akan jadi abu.", "debutEp": 0, "portrait": None, "debut": "CO-PROTAGONIS", "stats": {"kekuatan": 56, "kecepatan": 84, "taktik": 90, "ketahanan": 74}, "bio": "Penjaga terakhir arsip batu keramat yang menyewa Surya untuk menembus kepungan tujuh panglima."},
            {"name": "SENOPATI KALA", "alias": "PANGLIMA KEENAM // LASKAR GADING", "sector": "GERBANG KABUT", "age": "32 Tahun", "style": "Tombak Panjang & Hantaman Gempa", "quote": "Seorang pengkhianat bermata satu berani menghadang Laskar Gading?", "debutEp": 1, "portrait": None, "debut": "ANTAGONIS", "stats": {"kekuatan": 96, "kecepatan": 79, "taktik": 82, "ketahanan": 93}, "bio": "Panglima raksasa berzirah gading yang memburu Surya di sepanjang jembatan gantung Lembah Kabut."}
        ],
        "episodes": [
            {
                "id": "ep01", "number": 1, "title": "SUMPAH BESI", "time_of_day": "Senja Vulkanik",
                "summary": "Di kedai pinggir jurang berdebu merah, Surya menerima keping emas terakhir dari Kirana tepat saat pasukan berkuda Laskar Gading tiba.",
                "ending_narration": ["GOLOK TANAH MERAH TERHUNUS.", "TUJUH PANGLIMA AKAN TAHU IA MASIH HIDUP."],
                "next_teaser": "SELANJUTNYA: EPISODE 2 — PENYERGAPAN LEMBAH KABUT",
                "panels": [
                    {"height": 560, "shot": "Epic Landscape — Gunung Api berasap di balik langit merah darah, pengelana berjalan sendiri", "narration": [{"lines": ["KETIKA KERAJAAN RUNTUH, HANYA BESI YANG MASIH SETIA."], "x": 56, "y": -18}]},
                    {"height": 680, "shot": "Hero Reveal — Surya menaruh cangkir bambu dan menyentuh gagang golok usangnya", "nameplates": [{"title": "SURYA", "subtitle": ["PENDEKAR TANAH MERAH"], "x": 900, "y": 515}], "bubbles": [{"lines": ["DUA PULUH PASUKAN DI LUAR.", "BAYARANMU TIDAK CUKUP", "UNTUK INI, NONA."], "cx": 270, "cy": 135, "tail": [435, 265]}]},
                    {"height": 640, "shot": "Clash Action — Surya menebas tiga tombak sekaligus dalam satu tarikan kilat", "sfx": [{"text": "TRAAAANG!!", "x": 490, "y": 240, "font_size": 78, "angle": -11}]}
                ]
            },
            {
                "id": "ep02", "number": 2, "title": "PENYERGAPAN LEMBAH KABUT", "time_of_day": "Malam Berkabut",
                "summary": "Di jembatan gantung yang bergoyang di atas jurang, anak panah Kirana dan bilah Surya membuka jalan dari sergapan pemanah bayangan.",
                "ending_narration": ["DI UJUNG JEMBATAN, TOMBAK RAKSASA MENGHANTAM BATU.", "PANGLIMA KEENAM TELAH MENUNGGU."],
                "next_teaser": "SELANJUTNYA: EPISODE 3 — PANGLIMA KEENAM",
                "panels": [
                    {"height": 620, "shot": "Action — Kirana melepaskan tiga panah berapi menembus kabut tebal", "sfx": [{"text": "SWIISH!!", "x": 270, "y": 210, "font_size": 60, "angle": -12}], "nameplates": [{"title": "KIRANA", "subtitle": ["PEWARIS PETA PUSAKA"], "x": 58, "y": 465, "align": "left"}]},
                    {"height": 660, "shot": "Boss Entrance — Senopati Kala berdiri tegak menghalangi ujung jembatan batu", "sfx": [{"text": "DUMMM!!", "x": 495, "y": 495, "font_size": 72, "angle": -6}], "bubbles": [{"lines": ["SERAHKAN PETA ITU...", "ATAU JATUH BERSAMA JURANG INI."], "cx": 685, "cy": 135, "tail": [505, 265]}]}
                ]
            },
            {
                "id": "ep03", "number": 3, "title": "PANGLIMA KEENAM", "time_of_day": "Dini Hari — Jurang Batu",
                "summary": "Duel silat jarak dekat melawan tombak panjang Senopati Kala—Surya mematahkan gagang tombak dengan jurus Langkah Kabut.",
                "ending_narration": ["SATU PANGLIMA TUMBANG.", "ENAM LAINNYA MENUNGGU DI KAKI GUNUNG API."],
                "next_teaser": "ARC BERIKUTNYA SEGERA HADIR DI TINTA PRESS",
                "panels": [
                    {"height": 660, "shot": "Sword Duel — Golok Surya meluncur di sepanjang batang tombak Kala menimbulkan percikan api", "sfx": [{"text": "CRIIING!!", "x": 480, "y": 250, "font_size": 76, "angle": -10}]},
                    {"height": 660, "shot": "Finishing Strike — Surya melompat menembus kabut dan menumbangkan zirah gading Kala", "bubbles": [{"lines": ["SAMPAIKAN PADA ENAM REKANMU...", "TANAH MERAH SUDAH KEMBALI."], "cx": 295, "cy": 135, "tail": [455, 260]}]}
                ]
            }
        ]
    },
    {
        "id": "meja-no-9",
        "title": "MEJA NO. 9",
        "tagline": "SATU KEBOHONGAN, SATU KURSI KOSONG",
        "season": "SEASON 1",
        "genre": "Psychological Thriller · Mind Game",
        "tags": ["thriller", "mystery"],
        "status": "BARU · 3 EPISODE",
        "accent": "#9e1b32",
        "palette": ["#110f14", "#381722", "#c92a3e", "#f3ece2"],
        "cover_fn": make_cover_meja9,
        "synopsis": "Di akademi elit berasrama, sembilan siswa terpilih diundang ke ruang bawah tanah Meja No. 9 untuk permainan deduksi berhadiah beasiswa penuh—dan pengusiran permanen bagi yang kalah. Nadia, siswi pendiam bangku belakang, ternyata sudah membaca seluruh trik sejak kartu pertama dibagikan.",
        "characters": [
            {"name": "NADIA", "alias": "KURSI NO. 9 // PENGAMAT", "sector": "BANGKU BELAKANG", "age": "17 Tahun", "style": "Membaca Mikro-Ekspresi & Probabilitas", "quote": "Orang yang paling keras menuduh biasanya memegang kartu terburuk.", "debutEp": 0, "portrait": None, "debut": "PROTAGONIS", "stats": {"kekuatan": 40, "kecepatan": 64, "taktik": 99, "ketahanan": 86}, "bio": "Siswi beasiswa pendiam yang mengamati pola taruhan akademi selama satu tahun penuh sebelum menerima undangan."},
            {"name": "DION", "alias": "KETUA OSIS // KURSI NO. 1", "sector": "DEWAN SISWA", "age": "18 Tahun", "style": "Manipulasi Aliansi & Gertakan", "quote": "Aturan di meja ini sederhana: mayoritas selalu benar.", "debutEp": 0, "portrait": None, "debut": "RIVAL UTAMA", "stats": {"kekuatan": 65, "kecepatan": 72, "taktik": 93, "ketahanan": 80}, "bio": "Juara debat akademi yang tak pernah kalah di Meja No. 9 selama tiga semester berturut-turut."}
        ],
        "episodes": [
            {
                "id": "ep01", "number": 1, "title": "KARTU PERTAMA", "time_of_day": "21:00 — Ruang Bawah Tanah",
                "summary": "Sembilan amplop merah terbuka di atas meja bundar. Dion langsung membentuk aliansi mayoritas untuk menyingkirkan Nadia di ronde pertama.",
                "ending_narration": ["NADIA MENYIMPAN KARTUNYA TERBALIK.", "“KALIAN SALAH MENGHITUNG SATU KARTU.”"],
                "next_teaser": "SELANJUTNYA: EPISODE 2 — ALIBI YANG RETAK",
                "panels": [
                    {"height": 540, "shot": "Noir Establishing — Lampu gantung tunggal menyorot meja bundar merah dengan 9 kursi", "narration": [{"lines": ["SEMBILAN SISWA. SATU PEMENANG. TIDAK ADA ATURAN TENTANG KEJUJURAN."], "x": 56, "y": -18}]},
                    {"height": 660, "shot": "Character Intro — Dion mengetuk meja sambil tersenyum penuh percaya diri", "nameplates": [{"title": "DION", "subtitle": ["KURSI NO. 1 // KETUA OSIS"], "x": 58, "y": 500, "align": "left"}], "bubbles": [{"lines": ["MARI KITA SINGKIRKAN", "YANG PALING PENDIAM DULU.", "SETUJU, SEMUANYA?"], "cx": 700, "cy": 140, "tail": [525, 275]}]},
                    {"height": 660, "shot": "Sharp Counter — Nadia mengangkat tatapannya tenang, jari mengetuk kartu berangka IX", "nameplates": [{"title": "NADIA", "subtitle": ["KURSI NO. 9 // PENGAMAT"], "x": 900, "y": 500}], "bubbles": [{"lines": ["MENARIK. TAPI KARTU DI TANGANMU", "BARU SAJA MEMBONGKAR", "KEBOHONGANMU SENDIRI."], "cx": 280, "cy": 140, "tail": [450, 275]}]}
                ]
            },
            {
                "id": "ep02", "number": 2, "title": "ALIBI YANG RETAK", "time_of_day": "21:45 — Ronde Kedua",
                "summary": "Nadia membongkar kode ketukan jari rahasia antara Dion dan kursi nomor 4, memicu kepanikan di seluruh meja.",
                "ending_narration": ["KEPERCAYAAN ALIANSI RUNTUH DALAM 30 DETIK.", "KINI SEMUA SALING MENCURIGAI."],
                "next_teaser": "SELANJUTNYA: EPISODE 3 — SKAKMAT",
                "panels": [
                    {"height": 620, "shot": "Close-Up Detail — Keringat dingin menetes di pelipis Dion saat Nadia menaruh dua kartu bukti", "sfx": [{"text": "TAK!", "x": 480, "y": 230, "font_size": 64, "angle": -6}], "bubbles": [{"lines": ["TIGA KETUKAN UNTUK KARTU MERAH.", "KAU PIKIR TAK ADA YANG", "MENGHITUNGNYA?"], "cx": 280, "cy": 135, "tail": [445, 265]}]},
                    {"height": 620, "shot": "Chaos — Para siswa lain mulai saling menuduh di bawah sorot lampu merah", "bubbles": [{"lines": ["JADI SELAMA INI KAU", "BERSEKONGKOL DENGANNYA?!"], "cx": 700, "cy": 135, "tail": [535, 265]}]}
                ]
            },
            {
                "id": "ep03", "number": 3, "title": "SKAKMAT", "time_of_day": "22:30 — Ronde Penentuan",
                "summary": "Tersisa hanya Nadia dan Dion. Dengan satu pertukaran kartu terakhir, Nadia membalik seluruh papan dan menuntut jawaban siapa pendiri Meja No. 9.",
                "ending_narration": ["KARTU TERAKHIR TERBUKA: IX WAJIK.", "PERMAINAN SEBENARNYA BARU DIMULAI."],
                "next_teaser": "ARC BERIKUTNYA SEGERA HADIR DI TINTA PRESS",
                "panels": [
                    {"height": 640, "shot": "Final Standoff — Nadia dan Dion saling menatap tajam melintasi meja merah", "bubbles": [{"lines": ["KAU SUDAH KALAH, DION.", "SEKARANG KATAKAN... SIAPA", "YANG DUDUK DI BALIK KACA ITU?"], "cx": 290, "cy": 140, "tail": [450, 270]}]},
                    {"type": "black_pause", "height": 165, "text": "SKAKMAT."},
                    {"height": 600, "shot": "Cliffhanger — Di balik cermin satu arah, seorang pria bertepuk tangan pelan", "narration": [{"lines": ["SELAMAT DATANG DI BABAK KEDUA, KURSI NOMOR SEMBILAN."], "x": 480, "y": 505, "align": "center"}]}
                ]
            }
        ]
    }
]


def main():
    os.makedirs(os.path.join(ASSETS_DIR, "series"), exist_ok=True)

    # Load existing Blok Selatan data from current website/catalog.js cleanly
    # Build fresh JS array preserving Blok Selatan as Series #1 + adding all 5 new series!
    built_new_series = []

    # Attach bespoke portraits to all characters across all 5 new series
    portrait_map = {
        "RAKA": "../assets/characters/raka.jpg",
        "KONDEKTUR 07": "../assets/characters/kondektur.jpg",
        "SARI": "../assets/characters/sari.jpg",
        "BAGAS": "../assets/characters/bagas.jpg",
        "KAEL": "../assets/characters/kael.jpg",
        "MIRA": "../assets/characters/mira.jpg",
        "KAPTEN VERA": "../assets/characters/vera.jpg",
        "PAK SENA": "../assets/characters/sena.jpg",
        "LARAS": "../assets/characters/laras.jpg",
        "SURYA": "../assets/characters/surya.jpg",
        "KIRANA": "../assets/characters/kirana.jpg",
        "SENOPATI KALA": "../assets/characters/kala.jpg",
        "NADIA": "../assets/characters/nadia.jpg",
        "DION": "../assets/characters/dion.jpg",
    }
    schedule_map = {
        "kereta-terakhir": ("SELASA", "42,8 RB"),
        "neon-jakarta": ("RABU", "58,3 RB"),
        "warung-kopi": ("KAMIS", "36,4 RB"),
        "pedang-tanah-merah": ("JUMAT", "49,1 RB"),
        "meja-no-9": ("SABTU", "61,7 RB"),
    }

    for s in NEW_SERIES_DATA:
        slug = s["id"]
        s_asset_dir = os.path.join(ASSETS_DIR, "series", slug)
        os.makedirs(s_asset_dir, exist_ok=True)

        # 1. Use full-color illustrated cover art if present, else fallback to graphic cover
        real_cover_art = os.path.join(s_asset_dir, "cover_art.jpg")
        cover_path = os.path.join(s_asset_dir, "cover.jpg")
        if os.path.exists(real_cover_art):
            fit_cover(Image.open(real_cover_art), 900, 1200, anchor_x=0.5, anchor_y=0.3).save(cover_path, quality=94, subsampling=0)
            print(f"Used Full-Color Cover Art: {cover_path}")
        else:
            cover_img = s["cover_fn"](900, 1200)
            cover_img.save(cover_path, quality=94, subsampling=0)
            print(f"Generated Graphic Cover: {cover_path}")

        # 2. Compile all 3 episodes (vertical JPG pages + downloadable PDF)
        ep_entries = []
        for ep in s["episodes"]:
            pages, pdf_rel, panel_count = compile_simple_episode(s, ep)
            ep_entries.append({
                "id": ep["id"],
                "number": ep["number"],
                "title": ep["title"],
                "time_of_day": ep["time_of_day"],
                "palette": s["palette"],
                "summary": ep["summary"],
                "read_time": "3 mnt baca",
                "likes": 820 + ep["number"] * 175,
                "thumb": f"../assets/series/{slug}/cover.jpg",
                "pages": pages,
                "pdf": pdf_rel,
            })

        chars_wired = []
        for c in s["characters"]:
            c_copy = dict(c)
            c_copy["portrait"] = portrait_map.get(c["name"], c.get("portrait"))
            chars_wired.append(c_copy)

        day_label, views_label = schedule_map.get(slug, ("MINGGU", "25 RB"))
        built_new_series.append({
            "id": slug,
            "title": s["title"],
            "tagline": s["tagline"],
            "season": s["season"],
            "genre": s["genre"],
            "tags": s["tags"],
            "status": "SEASON 1 LENGKAP",
            "release_day": day_label,
            "views": views_label,
            "rating": "9.7",
            "accent": s["accent"],
            "cover": f"../assets/series/{slug}/cover.jpg",
            "banner": f"../assets/series/{slug}/cover.jpg",
            "synopsis": s["synopsis"],
            "episodes": ep_entries,
            "characters": chars_wired,
        })

    # Merge directly into website/catalog.js cleanly (idempotent: replaces any previous extra series)
    cat_path = os.path.join(PROJECT_ROOT, "website", "catalog.js")
    with open(cat_path, "r", encoding="utf-8") as f:
        src = f.read()

    if 'accent:' not in src and '"accent":' not in src:
        src = src.replace('status: "SEASON 1 AKTIF",', 'status: "SEASON 1 AKTIF",\n      accent: "#d62828",')

    marker = "    // === EXTRA_SERIES_START ==="
    if marker in src:
        head = src.split(marker)[0].rstrip()
        if head.endswith(","):
            head = head[:-1]
    else:
        idx = src.rfind("  ]\n};")
        assert idx != -1, "Could not locate end of series array in catalog.js"
        head = src[:idx].rstrip()

    extra_blocks = ",\n".join(
        "    " + json.dumps(s, ensure_ascii=False, indent=6).replace("\n", "\n    ")
        for s in built_new_series
    )
    new_src = f"{head},\n{marker}\n{extra_blocks}\n  ]\n}};\n"
    with open(cat_path, "w", encoding="utf-8") as f:
        f.write(new_src)

    tmp_json = os.path.join(PROJECT_ROOT, "website", "extra_series.json")
    if os.path.exists(tmp_json):
        os.remove(tmp_json)
    print(f"\nDONE! Merged all 6 comic series directly into {cat_path}")


if __name__ == "__main__":
    main()
