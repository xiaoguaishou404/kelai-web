import json
import os

DIR = os.path.dirname(os.path.abspath(__file__))
PAGES = os.path.join(DIR, "pages")
META = os.path.join(DIR, "meta.json")

INK = "#0B0B0B"
MUTED = "#5B6472"
FAINT = "#8A94A6"
PRIMARY = "#1C5CAB"
DEEP = "#123E73"
MID = "#4C86CC"
LIGHT = "#7FB2E5"
PALE = "#E8F0FA"
PALE2 = "#D6E6F7"
SOFT = "#B9D2EE"
TINT = "#F4F6F9"
LINE = "#E2E6EC"
ACCENT = "#EB6834"
ACCENT_PALE = "#FDEBE3"
DARK = "#0B1524"
DARK_MUTED = "#A9B6C8"
DARK_LINE = "#24344B"
WHITE = "#FFFFFF"


def T(x, y, w, h, text, size=12, color=INK, bold=False, font="PingFang SC",
      align="left", line=120, space=0):
    return {
        "type": "text", "x": x, "y": y, "w": w, "h": h,
        "paragraphs": [{
            "align": align, "lineSpacingPct": line, "spaceAfterPt": space,
            "runs": [{"text": text, "sizePt": size, "bold": bold,
                      "color": color, "font": font}],
        }],
    }


def TS(x, y, w, h, paragraphs, font="PingFang SC", line=150):
    """paragraphs: list of (text, size, color, bold, space_after)"""
    return {
        "type": "text", "x": x, "y": y, "w": w, "h": h,
        "paragraphs": [{
            "align": "left", "lineSpacingPct": line, "spaceAfterPt": p[4] if len(p) > 4 else 0,
            "runs": [{"text": p[0], "sizePt": p[1], "bold": p[3] if len(p) > 3 else False,
                      "color": p[2], "font": font}],
        } for p in paragraphs],
    }


def R(x, y, w, h, fill, stroke=None, shape="rect"):
    d = {"type": "shape", "shape": shape, "x": x, "y": y, "w": w, "h": h, "fill": fill}
    if stroke:
        d["stroke"] = {"color": stroke, "widthPt": 1}
    return d


def IMG(path, x, y, w, h):
    return {"type": "image", "url": path, "x": x, "y": y, "w": w, "h": h}


def HF(kicker, title, subtitle, title_size=30):
    return [
        T(64, 46, 520, 20, kicker, 11, PRIMARY, True),
        T(64, 72, 1152, 54, title, title_size, INK, True, line=100),
        T(64, 138, 1100, 24, subtitle, 13.5, MUTED),
    ]


def FOOT(n, logo=True):
    els = [T(1080, 684, 136, 16, f"{n:02d} / 27", 9, FAINT, False,
             "Helvetica Neue", "right")]
    if logo:
        els.append(IMG("/Users/sls/Desktop/kelai-web/public/brand/colasoft-logo.png",
                       1178, 42, 38, 38))
    return els


def BAND(text, sub=None, y=600, fill=PALE, color=PRIMARY, height=56):
    els = [R(64, y, 1152, height, fill),
           T(88, y + 15, 1100, 24, text, 13.5, color, True)]
    if sub:
        els.append(T(88, y + 42, 1100, 18, sub, 10.5, MUTED))
    return els


def TABLE(x, y, widths, header, rows, row_h=64, header_h=40,
          font=10, header_font=10.5, first_bold=True,
          center_cols=None, header_align="left"):
    els = []
    total = sum(widths)
    els.append(R(x, y, total, header_h, DEEP))
    cx = x
    for w, hcell in zip(widths, header):
        els.append(T(cx + 10, y + 11, w - 20, header_h - 14, hcell,
                     header_font, WHITE, True, align=header_align))
        cx += w
    for i, row in enumerate(rows):
        ry = y + header_h + i * row_h
        els.append(R(x, ry, total, row_h, TINT if i % 2 == 0 else WHITE))
        cx = x
        for j, (w, cell) in enumerate(zip(widths, row)):
            color = INK if (j == 0 and first_bold) else MUTED
            bold = (j == 0 and first_bold)
            align = "center" if (center_cols and j in center_cols) else "left"
            els.append(T(cx + 10, ry + 8, w - 20, row_h - 14, cell,
                         font, color, bold, align=align, line=140))
            cx += w
    els.append(R(x, y + header_h + len(rows) * row_h, total, 1, LINE))
    return els


def save(n, page, meta):
    os.makedirs(PAGES, exist_ok=True)
    clean = {k: v for k, v in page.items() if not k.startswith("_")}
    with open(os.path.join(PAGES, f"{n:02d}.json"), "w", encoding="utf-8") as f:
        json.dump(clean, f, ensure_ascii=False, indent=2)
    data = {}
    if os.path.exists(META):
        data = json.load(open(META, encoding="utf-8"))
    data[str(n)] = meta
    with open(META, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print("saved", n, page["title"])


def page(n, title, ptype, layout, background, elements, brief, image_queries=None):
    return {
        "title": title, "type": ptype, "layout": layout,
        "background": background, "elements": elements,
        "_brief": brief, "_image_queries": image_queries or [],
    }
