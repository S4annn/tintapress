"""
BLOK SELATAN — Modular Pro Webtoon / Manhwa Vector Compositor
Renders razor-sharp vertical webtoon pages from textless manhwa artwork
(or clean dark studio storyboard frames for panels awaiting art generation).
"""
import math
import os
import textwrap
from PIL import Image, ImageDraw, ImageFont, ImageOps

FONT_DIR = r"C:\Windows\Fonts"

FONT_DIALOGUE = ["GOTHICB.TTF", "Swis721 Cn BT Bold.ttf", "arialbd.ttf"]
FONT_NARRATION = ["GOTHICB.TTF", "Futura Md BT Bold.ttf", "arialbd.ttf"]
FONT_NAMEPLATE_TITLE = ["Swis721 Blk BT Black.ttf", "Geometr415 Blk BT Black.ttf", "ariblk.ttf"]
FONT_NAMEPLATE_SUB = ["GOTHICB.TTF", "Swis721 Cn BT Bold.ttf", "arialbd.ttf"]
FONT_SFX = ["Humnst777 Blk BT Black Italic.ttf", "Swis721 BlkCn BT Black.ttf", "impact.ttf"]
FONT_LOGO = ["Humnst777 Blk BT Black Italic.ttf", "Swis721 Blk BT Black.ttf", "impact.ttf"]
FONT_MONO = ["consolab.ttf", "consola.ttf", "arial.ttf"]


def load_font(candidates, size):
    for name in candidates:
        path = os.path.join(FONT_DIR, name)
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def fit_cover(img: Image.Image, target_w: int, target_h: int, anchor_x=0.5, anchor_y=0.5) -> Image.Image:
    src_w, src_h = img.size
    scale = max(target_w / src_w, target_h / src_h)
    new_w = int(round(src_w * scale))
    new_h = int(round(src_h * scale))
    resized = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
    left = int(round((new_w - target_w) * anchor_x))
    top = int(round((new_h - target_h) * anchor_y))
    return resized.crop((left, top, left + target_w, top + target_h))


def measure_multiline(draw, lines, font, line_gap=8, tracking=0):
    widths = []
    heights = []
    for line in lines:
        if tracking == 0:
            bbox = draw.textbbox((0, 0), line, font=font)
            widths.append(bbox[2] - bbox[0])
            heights.append(bbox[3] - bbox[1])
        else:
            w = 0
            h = 0
            for i, ch in enumerate(line):
                bbox = draw.textbbox((0, 0), ch, font=font)
                w += (bbox[2] - bbox[0]) + (tracking if i < len(line) - 1 else 0)
                h = max(h, bbox[3] - bbox[1])
            widths.append(w)
            heights.append(h)
    total_h = sum(heights) + line_gap * max(0, len(lines) - 1)
    return max(widths) if widths else 0, total_h, widths, heights


def draw_tracked_text(draw, xy, text, font, fill, tracking=0, stroke_width=0, stroke_fill=None):
    x, y = xy
    if tracking == 0:
        draw.text((x, y), text, font=font, fill=fill, stroke_width=stroke_width, stroke_fill=stroke_fill)
        return
    cur_x = x
    for ch in text:
        bbox = draw.textbbox((0, 0), ch, font=font)
        ch_w = bbox[2] - bbox[0]
        draw.text((cur_x - bbox[0], y), ch, font=font, fill=fill, stroke_width=stroke_width, stroke_fill=stroke_fill)
        cur_x += ch_w + tracking


def draw_centered_lines(draw, cx, top_y, lines, font, fill="#111111", line_gap=10, tracking=0, stroke_width=0, stroke_fill=None):
    _, total_h, widths, heights = measure_multiline(draw, lines, font, line_gap, tracking)
    y = top_y
    for line, w, h in zip(lines, widths, heights):
        bbox = draw.textbbox((0, 0), line, font=font)
        x = cx - w / 2
        if tracking == 0:
            draw.text((x - bbox[0], y - bbox[1]), line, font=font, fill=fill, stroke_width=stroke_width, stroke_fill=stroke_fill)
        else:
            draw_tracked_text(draw, (x, y - bbox[1]), line, font, fill, tracking=tracking, stroke_width=stroke_width, stroke_fill=stroke_fill)
        y += h + line_gap
    return total_h


def draw_narration_box(canvas: Image.Image, lines, x, y, font_size=24, pad_x=24, pad_y=15, align="left", bg="#FFFFFF", fg="#111111", border="#111111", border_w=4):
    draw = ImageDraw.Draw(canvas)
    font = load_font(FONT_NARRATION, font_size)
    max_w, total_h, _, _ = measure_multiline(draw, lines, font, line_gap=9)
    box_w = max_w + pad_x * 2
    box_h = total_h + pad_y * 2

    if align == "center":
        bx = int(x - box_w / 2)
    elif align == "right":
        bx = int(x - box_w)
    else:
        bx = int(x)
    by = int(y)

    draw.rectangle([bx, by, bx + box_w, by + box_h], fill=bg, outline=border, width=border_w)
    draw_centered_lines(draw, bx + box_w / 2, by + pad_y, lines, font, fill=fg, line_gap=9)
    return (bx, by, bx + box_w, by + box_h)


def draw_nameplate(canvas: Image.Image, title: str, subtitle_lines: list, x: int, y: int, align="right"):
    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    f_title = load_font(FONT_NAMEPLATE_TITLE, 36)
    f_sub = load_font(FONT_NAMEPLATE_SUB, 18)

    tw, th, _, _ = measure_multiline(draw, [title], f_title, tracking=3)
    sw, sh, _, _ = measure_multiline(draw, subtitle_lines, f_sub, line_gap=6, tracking=2)

    pad_x = 30
    pad_y = 18
    gap = 12
    box_w = max(tw, sw) + pad_x * 2
    box_h = th + sh + gap + pad_y * 2 + 6

    if align == "right":
        bx = int(x - box_w)
    elif align == "center":
        bx = int(x - box_w / 2)
    else:
        bx = int(x)
    by = int(y)

    draw.rectangle([bx, by, bx + box_w, by + box_h], fill=(14, 16, 26, 238), outline=(228, 198, 124, 255), width=3)
    draw.rectangle([bx + 6, by + 6, bx + box_w - 6, by + box_h - 6], outline=(255, 255, 255, 55), width=1)
    draw_centered_lines(draw, bx + box_w / 2, by + pad_y, [title], f_title, fill=(245, 215, 130, 255), tracking=3)
    div_y = by + pad_y + th + 6
    draw.line([(bx + pad_x, div_y), (bx + box_w - pad_x, div_y)], fill=(228, 198, 124, 150), width=1)
    draw_centered_lines(draw, bx + box_w / 2, div_y + 8, subtitle_lines, f_sub, fill=(235, 238, 245, 245), line_gap=6, tracking=2)
    canvas.alpha_composite(overlay)


def draw_speech_bubble(canvas: Image.Image, lines: list, cx: int, cy: int, tail_tip=None, font_size=22, pad_x=32, pad_y=24, fill="#FFFFFF", outline="#111111", border_w=4):
    scale = 3
    tmp_draw = ImageDraw.Draw(canvas)
    font_1x = load_font(FONT_DIALOGUE, font_size)
    text_w, text_h, _, _ = measure_multiline(tmp_draw, lines, font_1x, line_gap=8)

    bw = max(text_w + pad_x * 2, 155)
    bh = max(text_h + pad_y * 2, 82)

    left = int(cx - bw / 2)
    top = int(cy - bh / 2)
    right = int(cx + bw / 2)
    bottom = int(cy + bh / 2)

    min_x = min(left, tail_tip[0] if tail_tip else left) - 20
    min_y = min(top, tail_tip[1] if tail_tip else top) - 20
    max_x = max(right, tail_tip[0] if tail_tip else right) + 20
    max_y = max(bottom, tail_tip[1] if tail_tip else bottom) + 20

    local_w = max_x - min_x
    local_h = max_y - min_y

    hi = Image.new("RGBA", (local_w * scale, local_h * scale), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hi)

    lx = (left - min_x) * scale
    ty = (top - min_y) * scale
    rx = (right - min_x) * scale
    by = (bottom - min_y) * scale
    bw_s = border_w * scale

    tail_poly = None
    if tail_tip is not None:
        tx = (tail_tip[0] - min_x) * scale
        ty_p = (tail_tip[1] - min_y) * scale
        ecx = (lx + rx) / 2
        ecy = (ty + by) / 2
        dx = tx - ecx
        dy = ty_p - ecy
        dist = math.hypot(dx, dy) + 1e-6
        ux, uy = dx / dist, dy / dist
        px, py = -uy, ux
        base_r = min((rx - lx), (by - ty)) * 0.28
        base_half_w = 17 * scale
        bx_c = ecx + ux * base_r
        by_c = ecy + uy * base_r
        tail_poly = [
            (bx_c + px * base_half_w, by_c + py * base_half_w),
            (tx, ty_p),
            (bx_c - px * base_half_w, by_c - py * base_half_w),
        ]

    hd.ellipse([lx - bw_s, ty - bw_s, rx + bw_s, by + bw_s], fill=outline)
    if tail_poly is not None:
        hd.polygon(tail_poly, fill=outline)
        hd.line([tail_poly[0], tail_poly[1], tail_poly[2]], fill=outline, width=bw_s * 2, joint="curve")

    hd.ellipse([lx, ty, rx, by], fill=fill)
    if tail_poly is not None:
        hd.polygon(tail_poly, fill=fill)

    smooth = hi.resize((local_w, local_h), Image.Resampling.LANCZOS)
    canvas.alpha_composite(smooth, (min_x, min_y))

    draw = ImageDraw.Draw(canvas)
    draw_centered_lines(draw, cx, cy - text_h / 2, lines, font_1x, fill="#111111", line_gap=8)


def draw_sfx(canvas: Image.Image, text: str, x: int, y: int, font_size=64, angle=-8, fill="#F4F7FF", stroke_fill="#0D1020", stroke_w=9):
    font = load_font(FONT_SFX, font_size)
    dummy = Image.new("RGBA", (10, 10))
    dd = ImageDraw.Draw(dummy)
    bbox = dd.textbbox((0, 0), text, font=font, stroke_width=stroke_w)
    tw = bbox[2] - bbox[0] + 64
    th = bbox[3] - bbox[1] + 64

    layer = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    ox = 32 - bbox[0]
    oy = 32 - bbox[1]

    ld.text((ox + 6, oy + 7), text, font=font, fill=(6, 8, 18, 210), stroke_width=stroke_w, stroke_fill=(6, 8, 18, 210))
    ld.text((ox, oy), text, font=font, fill=fill, stroke_width=stroke_w, stroke_fill=stroke_fill)

    rotated = layer.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
    canvas.alpha_composite(rotated, (int(x - rotated.width / 2), int(y - rotated.height / 2)))


def draw_title_banner(canvas: Image.Image, x: int, y: int, w: int, h: int, subtitle=None):
    scale = 2
    hi = Image.new("RGBA", (w * scale, h * scale), (12, 14, 24, 255))
    hd = ImageDraw.Draw(hi)

    for row in range(h * scale):
        t = row / max(1, h * scale - 1)
        r = int(14 + 12 * (1 - abs(t - 0.5) * 2))
        g = int(17 + 14 * (1 - abs(t - 0.5) * 2))
        b = int(32 + 24 * (1 - abs(t - 0.5) * 2))
        hd.line([(0, row), (w * scale, row)], fill=(r, g, b, 255))

    cx = (w * scale) // 2
    cy = int((h * scale) * (0.43 if subtitle else 0.50))

    slash_poly = [
        (cx - 330 * scale, cy + 44 * scale),
        (cx + 350 * scale, cy - 52 * scale),
        (cx + 335 * scale, cy - 28 * scale),
        (cx - 345 * scale, cy + 56 * scale),
    ]
    hd.polygon(slash_poly, fill=(212, 28, 46, 255))

    f_logo = load_font(FONT_LOGO, 70 * scale)
    title_text = "BLOK SELATAN"
    bbox = hd.textbbox((0, 0), title_text, font=f_logo, stroke_width=6 * scale)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    tx = cx - tw // 2 - bbox[0]
    ty = cy - th // 2 - bbox[1]

    hd.text((tx + 5 * scale, ty + 6 * scale), title_text, font=f_logo, fill=(5, 6, 12, 230), stroke_width=6 * scale, stroke_fill=(5, 6, 12, 230))
    hd.text((tx, ty), title_text, font=f_logo, fill=(248, 250, 255, 255), stroke_width=5 * scale, stroke_fill=(12, 14, 24, 255))

    glint_poly = [
        (cx - 260 * scale, cy + 28 * scale),
        (cx + 280 * scale, cy - 34 * scale),
        (cx + 274 * scale, cy - 26 * scale),
        (cx - 266 * scale, cy + 34 * scale),
    ]
    hd.polygon(glint_poly, fill=(228, 36, 54, 235))

    if subtitle:
        f_ep = load_font(FONT_NAMEPLATE_SUB, 21 * scale)
        draw_centered_lines(hd, cx, int(h * scale * 0.72), [subtitle], f_ep, fill=(230, 202, 132, 255), tracking=4 * scale)

    hd.rectangle([0, 0, w * scale - 1, h * scale - 1], outline=(10, 12, 20, 255), width=4 * scale)
    banner = hi.resize((w, h), Image.Resampling.LANCZOS)
    canvas.alpha_composite(banner, (x, y))


def make_storyboard_placeholder(w: int, h: int, panel_id: str, shot: str, palette_hint: str, refs: list) -> Image.Image:
    """Clean, readable dark studio storyboard panel for shots waiting on image generation."""
    img = Image.new("RGBA", (w, h), (20, 23, 38, 255))
    d = ImageDraw.Draw(img)

    # Subtle cinematic dark gradient + storyboard rule-of-thirds guides
    for row in range(h):
        t = row / max(1, h - 1)
        r = int(22 + 12 * (1 - t))
        g = int(25 + 10 * (1 - t))
        b = int(42 + 18 * (1 - t))
        d.line([(0, row), (w, row)], fill=(r, g, b, 255))

    # Rule-of-thirds subtle blueprint grid
    grid_col = (120, 136, 180, 38)
    d.line([(w // 3, 0), (w // 3, h)], fill=grid_col, width=1)
    d.line([(2 * w // 3, 0), (2 * w // 3, h)], fill=grid_col, width=1)
    d.line([(0, h // 3), (w, h // 3)], fill=grid_col, width=1)
    d.line([(0, 2 * h // 3), (w, 2 * h // 3)], fill=grid_col, width=1)

    # Corner viewfinder ticks
    tick = 26
    tc = (228, 198, 124, 140)
    for (cx, cy, dx, dy) in [(22, 22, 1, 1), (w - 22, 22, -1, 1), (22, h - 22, 1, -1), (w - 22, h - 22, -1, -1)]:
        d.line([(cx, cy), (cx + dx * tick, cy)], fill=tc, width=2)
        d.line([(cx, cy), (cx, cy + dy * tick)], fill=tc, width=2)

    # Center storyboard info card
    f_tag = load_font(FONT_MONO, 17)
    f_shot = load_font(FONT_NARRATION, 22)
    f_meta = load_font(FONT_MONO, 15)

    wrapped_shot = textwrap.wrap(shot, width=42)
    wrapped_pal = textwrap.wrap(f"PALETTE: {palette_hint}", width=54)
    ref_str = "REFS: " + (", ".join(os.path.basename(r) for r in refs) if refs else "Environment / Original")

    cy = h // 2 - 42
    draw_centered_lines(d, w // 2, cy - 36, [f"[ STORYBOARD FRAME  •  {panel_id.upper()} ]"], f_tag, fill=(228, 198, 124, 210), tracking=2)
    draw_centered_lines(d, w // 2, cy + 4, wrapped_shot, f_shot, fill=(232, 236, 248, 225), line_gap=8)
    draw_centered_lines(d, w // 2, cy + 42 + 26 * len(wrapped_shot), wrapped_pal + [ref_str], f_meta, fill=(155, 168, 205, 185), line_gap=6)
    return img


def make_diagonal_split_panel(tl_img: Image.Image, br_img: Image.Image, w: int, h: int, mirror_tl=True) -> Image.Image:
    tl_src = ImageOps.mirror(tl_img.convert("RGBA")) if mirror_tl else tl_img.convert("RGBA")
    br_src = br_img.convert("RGBA")

    tl_canvas = Image.new("RGBA", (w, h), (22, 20, 38, 255))
    tl_size = int(w * 0.90)
    tl_r = fit_cover(tl_src, tl_size, tl_size)
    tl_canvas.paste(tl_r, (-125, -45))
    if tl_size - 45 < h:
        bot_s = tl_r.crop((0, tl_size - 6, tl_size, tl_size)).resize((w, h - (tl_size - 45)))
        tl_canvas.paste(bot_s, (0, tl_size - 45))

    br_canvas = Image.new("RGBA", (w, h), (24, 24, 44, 255))
    br_size = int(w * 0.82)
    br_r = fit_cover(br_src, br_size, br_size)
    br_x = w - br_size + 72
    br_y = h - br_size + 52
    top_strip = br_r.crop((0, 0, br_size, 10)).resize((w, max(1, br_y + 10)))
    br_canvas.paste(top_strip, (0, 0))
    left_strip = br_r.crop((0, 0, 10, br_size)).resize((max(1, br_x + 10), br_size))
    br_canvas.paste(left_strip, (0, br_y))
    br_canvas.paste(br_r, (br_x, br_y))

    scale = 3
    p_top = (int(w * 0.99 * scale), 0)
    p_left = (0, int(h * 0.82 * scale))
    mask_hi = Image.new("L", (w * scale, h * scale), 0)
    md = ImageDraw.Draw(mask_hi)
    md.polygon([p_top, (w * scale, 0), (w * scale, h * scale), (0, h * scale), p_left], fill=255)
    mask = mask_hi.resize((w, h), Image.Resampling.LANCZOS)

    out = Image.composite(br_canvas, tl_canvas, mask)

    slash_hi = Image.new("RGBA", (w * scale, h * scale), (0, 0, 0, 0))
    sd = ImageDraw.Draw(slash_hi)
    dx = p_left[0] - p_top[0]
    dy = p_left[1] - p_top[1]
    ext1 = (p_top[0] - int(dx * 0.08), p_top[1] - int(dy * 0.08))
    ext2 = (p_left[0] + int(dx * 0.08), p_left[1] + int(dy * 0.08))
    sd.line([ext1, ext2], fill=(12, 14, 22, 255), width=22 * scale)
    sd.line([ext1, ext2], fill=(255, 255, 255, 255), width=11 * scale)
    slash = slash_hi.resize((w, h), Image.Resampling.LANCZOS)
    out.alpha_composite(slash)
    return out


def draw_panel_frame(canvas: Image.Image, panel_img: Image.Image, x: int, y: int, border_w=4):
    panel_rgba = panel_img.convert("RGBA")
    canvas.paste(panel_rgba, (x, y))
    draw = ImageDraw.Draw(canvas)
    w, h = panel_rgba.size
    draw.rectangle([x, y, x + w - 1, y + h - 1], outline="#0E1018", width=border_w)
