"""
Generate custom PNG favicon + bespoke high-craft editorial ink-portrait posters
for all characters across all 6 series (zero 'ARSIP TERKUNCI' dummy placeholders).
"""
import math
import os
from PIL import Image, ImageDraw
from webtoon_composer import load_font, draw_centered_lines, FONT_LOGO, FONT_MONO

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHAR_DIR = os.path.join(PROJECT_ROOT, "assets", "characters")
WEB_DIR = os.path.join(PROJECT_ROOT, "website")
os.makedirs(CHAR_DIR, exist_ok=True)


def hex_to_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def build_favicon_png():
    size = 128
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([8, 8, 120, 120], radius=14, fill=(17, 17, 20, 255))
    d.rounded_rectangle([12, 12, 112, 112], radius=10, fill=(214, 40, 40, 255), outline=(17, 17, 20, 255), width=5)
    d.rounded_rectangle([22, 22, 102, 102], radius=4, outline=(242, 237, 228, 130), width=2)
    draw_centered_lines(d, 62, 28, ["TP"], load_font(FONT_LOGO, 54), fill="#F2EDE4", tracking=2)
    out = os.path.join(WEB_DIR, "favicon.png")
    img.resize((64, 64), Image.Resampling.LANCZOS).save(out)
    print(f"Created Favicon PNG: {out}")


def make_char_portrait(slug, name, role_tag, bg_top, bg_bot, accent_hex, motif="blade"):
    w, h = 600, 720
    img = Image.new("RGBA", (w, h), (16, 18, 26, 255))
    d = ImageDraw.Draw(img)
    r1, g1, b1 = hex_to_rgb(bg_top)
    r2, g2, b2 = hex_to_rgb(bg_bot)
    acc = hex_to_rgb(accent_hex)

    # Rich vertical tonal gradient
    for row in range(h):
        t = row / max(1, h - 1)
        d.line([(0, row), (w, row)], fill=(int(r1 + (r2 - r1) * t), int(g1 + (g2 - g1) * t), int(b1 + (b2 - b1) * t), 255))

    # Crisp halftone screen-tone pattern
    for y in range(0, h, 14):
        for x in range(0, w, 14):
            d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=(255, 255, 255, 18))

    # Bold graphic halo / sun / spotlight behind character silhouette
    cx, cy = w // 2, 275
    d.ellipse([cx - 175, cy - 175, cx + 175, cy + 175], fill=(acc[0], acc[1], acc[2], 225))
    d.ellipse([cx - 190, cy - 190, cx + 190, cy + 190], outline=(242, 237, 228, 95), width=2)

    # Sharp editorial manga silhouette (varied by character archetype/motif)
    ink = (12, 13, 19, 255)
    rim = (242, 237, 228, 220)

    if motif == "giant":
        # Massive towering broad-shouldered brute + iron bar
        d.line([(80, 120), (540, 520)], fill=(190, 200, 220, 230), width=18)
        d.polygon([(40, h), (105, 390), (225, 345), (375, 345), (495, 390), (560, h)], fill=ink)
        d.ellipse([232, 185, 368, 345], fill=ink)
        d.arc([230, 183, 370, 347], 200, 340, fill=rim, width=4)
    elif motif == "glasses":
        # Sharp strategist silhouette + glowing cracked rectangular glasses
        d.polygon([(105, h), (155, 420), (245, 370), (355, 370), (445, 420), (495, h)], fill=ink)
        d.ellipse([230, 170, 370, 355], fill=ink)
        # Hair bangs spikes
        d.polygon([(225, 235), (255, 150), (315, 142), (375, 185), (380, 245)], fill=ink)
        # Glowing thin rectangular glasses + crack
        d.rectangle([244, 248, 294, 274], fill=(242, 237, 228, 235), outline=ink, width=3)
        d.rectangle([306, 248, 356, 274], fill=(242, 237, 228, 235), outline=ink, width=3)
        d.line([(294, 258), (306, 258)], fill=rim, width=3)
        d.line([(256, 248), (272, 274)], fill=(214, 40, 40, 255), width=2)
    elif motif == "ponytail":
        # Determined female silhouette with low ponytail + wrench motif
        d.polygon([(130, h), (185, 425), (255, 380), (345, 380), (415, 425), (470, h)], fill=ink)
        d.ellipse([238, 175, 362, 342], fill=ink)
        d.polygon([(350, 260), (425, 325), (402, 415), (350, 350)], fill=ink)
        # Glowing fierce eyes
        d.polygon([(262, 256), (290, 254), (284, 265)], fill=rim)
        d.polygon([(338, 256), (310, 254), (316, 265)], fill=rim)
    elif motif == "boss_cape":
        # Draped long-coat final boss silhouette + glowing cold eyes
        d.polygon([(55, h), (135, 375), (245, 345), (355, 345), (465, 375), (545, h)], fill=ink)
        d.ellipse([232, 165, 368, 340], fill=ink)
        d.polygon([(215, 220), (240, 140), (335, 132), (392, 195), (378, 285)], fill=ink)
        d.line([(260, 248), (292, 253)], fill=(255, 215, 110, 255), width=5)
        d.line([(340, 248), (308, 253)], fill=(255, 215, 110, 255), width=5)
    elif motif == "cyber":
        # Cyberpunk runner with glowing cyan visor streak
        d.polygon([(95, h), (150, 410), (250, 365), (350, 365), (450, 410), (505, h)], fill=ink)
        d.ellipse([232, 172, 368, 345], fill=ink)
        d.polygon([(228, 240), (374, 232), (370, 262), (232, 266)], fill=(56, 228, 217, 245))
        d.line([(100, 252), (500, 240)], fill=(56, 228, 217, 130), width=3)
    elif motif == "card":
        # Noir mastermind with floating diamond card & sharp eyes
        d.polygon([(110, h), (165, 420), (250, 375), (350, 375), (435, 420), (490, h)], fill=ink)
        d.ellipse([236, 176, 364, 344], fill=ink)
        d.polygon([(260, 252), (290, 255), (284, 263)], fill=(243, 236, 226, 245))
        d.polygon([(340, 252), (310, 255), (316, 263)], fill=(243, 236, 226, 245))
        d.polygon([(475, 110), (508, 155), (475, 200), (442, 155)], fill=(243, 236, 226, 235), outline=ink, width=3)
    elif motif == "warm":
        # Gentle warm figure + rising steam curves
        d.polygon([(115, h), (170, 420), (255, 375), (345, 375), (430, 420), (485, h)], fill=ink)
        d.ellipse([236, 178, 364, 342], fill=ink)
        for sx in (110, 140):
            pts = [(sx + int(math.sin(i * 0.5) * 10), 620 - i * 16) for i in range(18)]
            d.line(pts, fill=(247, 227, 198, 175), width=4)
    else:
        # Sharp action / silat / horror silhouette + diagonal blade/light slash
        d.polygon([(95, h), (155, 405), (250, 365), (350, 365), (445, 405), (505, h)], fill=ink)
        d.ellipse([232, 172, 368, 344], fill=ink)
        d.polygon([(80, 560), (520, 130), (532, 142), (96, 578)], fill=(242, 237, 228, 220))
        d.line([(262, 252), (292, 256)], fill=rim, width=4)
        d.line([(338, 252), (308, 256)], fill=rim, width=4)

    # Bottom crisp editorial graphic bar
    d.rectangle([0, h - 135, w, h], fill=(10, 11, 16, 235))
    d.line([(0, h - 135), (w, h - 135)], fill=(acc[0], acc[1], acc[2], 255), width=4)
    draw_centered_lines(d, w // 2, h - 114, [name], load_font(FONT_LOGO, 54), fill="#F2EDE4", tracking=3)
    draw_centered_lines(d, w // 2, h - 46, [role_tag], load_font(FONT_MONO, 16), fill=accent_hex, tracking=2)

    d.rectangle([16, 16, w - 16, h - 16], outline=(242, 237, 228, 60), width=2)
    out = os.path.join(CHAR_DIR, f"{slug}.jpg")
    img.convert("RGB").save(out, quality=92, subsampling=0)
    return f"../assets/characters/{slug}.jpg"


PORTRAIT_SPECS = [
    # Blok Selatan remaining 4
    ("naya", "NAYA", "BENGKEL TUA · BLOK SELATAN", "#161a2e", "#2d2538", "#e88c3a", "ponytail"),
    ("rendi", "RENDI", "AHLI STRATEGI · SEKTOR TIMUR", "#0e1726", "#23354d", "#5c8aa8", "glasses"),
    ("guntur", "GUNTUR", "PALANG BESI · PERON 4", "#12131f", "#2e242a", "#c76b30", "giant"),
    ("mahendra", "MAHENDRA", "RAJA BESI · MENARA BAJA", "#171324", "#4d1b2d", "#f26b3a", "boss_cape"),
    # Kereta Terakhir
    ("raka", "RAKA", "MASINIS MAGANG · PERON NOL", "#071414", "#143332", "#49b69b", "blade"),
    ("kondektur", "KONDEKTUR 07", "ENTITAS · GERBONG 01", "#050d0d", "#112928", "#49b69b", "boss_cape"),
    ("sari", "SARI", "PENUMPANG · GERBONG 04", "#081616", "#193836", "#49b69b", "ponytail"),
    ("bagas", "BAGAS", "MASINIS HILANG · LOKOMOTIF", "#071212", "#162e2e", "#49b69b", "glasses"),
    # Neon Jakarta
    ("kael", "KAEL", "KURIR MEMORI · VOLT", "#0a0e1f", "#1d1a3b", "#38e4d9", "cyber"),
    ("mira", "MIRA", "PERETAS SINYAL · ECHO", "#0c1024", "#241938", "#ff4d2e", "ponytail"),
    ("vera", "VERA", "EKSEKUTOR · NUSANTARA GRID", "#100c1e", "#331728", "#ff4d2e", "boss_cape"),
    # Warung Kopi
    ("sena", "PAK SENA", "PERACIK KOPI · PUKUL TIGA", "#1d140f", "#452c1e", "#d9934c", "warm"),
    ("laras", "LARAS", "ILUSTRATOR · MEJA KAYU", "#211711", "#4a3022", "#e0a15a", "ponytail"),
    # Pedang Tanah Merah
    ("surya", "SURYA", "PENDEKAR MATA SATU", "#170a0a", "#4a1616", "#d49a3a", "blade"),
    ("kirana", "KIRANA", "PEWARIS PETA PUSAKA", "#1a0d0d", "#4d1b1b", "#d49a3a", "ponytail"),
    ("kala", "SENOPATI KALA", "PANGLIMA KEENAM · LASKAR GADING", "#140909", "#3d1212", "#c42424", "giant"),
    # Meja No. 9
    ("nadia", "NADIA", "KURSI NO. 9 · PENGAMAT", "#100d14", "#331320", "#c92a3e", "card"),
    ("dion", "DION", "KURSI NO. 1 · KETUA OSIS", "#120f16", "#2e121d", "#c92a3e", "glasses"),
]


def main():
    build_favicon_png()
    mapping = {}
    for spec in PORTRAIT_SPECS:
        mapping[spec[1]] = make_char_portrait(*spec)
    print(f"Generated {len(mapping)} bespoke character portraits in {CHAR_DIR}")


if __name__ == "__main__":
    main()
