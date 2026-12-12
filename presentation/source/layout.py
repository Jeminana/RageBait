"""Shared widescreen layout for the editable deck and deterministic previews."""

import os
from functools import lru_cache
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION, XL_TICK_MARK
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import MSO_ANCHOR, MSO_AUTO_SIZE, PP_ALIGN
from pptx.oxml.xmlchemy import OxmlElement
from pptx.util import Inches, Pt

WIDTH, HEIGHT = 1600, 900
BG, PANEL, TEXT, MUTED = "121218", "23232C", "F5F5F5", "A1A1AA"
RED, BLUE, PURPLE, TEAL, GOLD = "E63946", "60A5FA", "A78BFA", "2DD4BF", "FBBF24"
LINE, DEEP = "393945", "191921"
BASE = Path(__file__).resolve().parents[1]
FONTS = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"


def color(value):
    return RGBColor.from_string(value)


def pos(px):
    return Inches(px / 120)


@lru_cache
def font(size, bold, language="en"):
    family = "malgun" if language == "ko" else "arial"
    default = FONTS / (f"{family}bd.ttf" if bold else f"{family}.ttf")
    selected = os.environ.get("RAGEBAIT_FONT_BOLD" if bold else "RAGEBAIT_FONT_REGULAR", str(default))
    return ImageFont.truetype(selected, size)


def wrap(value, face, width):
    lines = []
    for paragraph in value.split("\n"):
        line = ""
        for word in paragraph.split():
            candidate = (line + " " + word).strip()
            if line and face.getlength(candidate) > width:
                lines.append(line)
                line = word
            else:
                line = candidate
        lines.append(line)
    if any(face.getlength(line) > width for line in lines):
        raise ValueError(f"Text wider than box ({width}px): {value}")
    return lines


class Deck:
    def __init__(self, language="en", main_count=15, filename="RageBait_Final_Presentation", preview_dir="previews"):
        self.language = language
        self.main_count = main_count
        self.filename = filename
        self.preview_dir = BASE / preview_dir
        self.typeface = "Malgun Gothic" if language == "ko" else "Arial"
        self.presentation = Presentation()
        self.presentation.slide_width = pos(WIDTH)
        self.presentation.slide_height = pos(HEIGHT)
        self.presentation.core_properties.title = "RageBait — Where Arguments Become Gameplay"
        self.presentation.core_properties.author = "Najmi"
        self.presentation.core_properties.subject = "University NLP final project"
        self.images = []
        self.titles = []

    def slide(self, title, section=None, subtitle=None, accent=RED, foot=None):
        self.current = self.presentation.slides.add_slide(self.presentation.slide_layouts[6])
        self.current.background.fill.solid()
        self.current.background.fill.fore_color.rgb = color(BG)
        self.img = Image.new("RGB", (WIDTH, HEIGHT), "#" + BG)
        self.draw = ImageDraw.Draw(self.img)
        self.images.append(self.img)
        self.titles.append(title)
        self.line(68, 851, 1532, 851, LINE)
        if foot:
            self.text(68, 863, 1360, foot, 16, MUTED)
        number = len(self.titles)
        self.text(1430, 862, 102, f"{number:02}" if number <= self.main_count else f"A{number - self.main_count:02}", 18, MUTED, align="right")
        if section:
            self.rect(68, 63, 35, 5, accent)
            self.text(119, 53, 1405, section, 19, accent, True)
            self.text(68, 91, 1464, title, 60, TEXT, True)
        if subtitle:
            self.text(70, 175, 1458, subtitle, 27, MUTED)
        return self.current

    def rect(self, x, y, w, h, fill, stroke=None, rounded=False, kind=None):
        kind = kind or (MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE)
        shape = self.current.shapes.add_shape(kind, pos(x), pos(y), pos(w), pos(h))
        shape.fill.solid()
        shape.fill.fore_color.rgb = color(fill)
        if stroke:
            shape.line.color.rgb = color(stroke)
            shape.line.width = Pt(0.8)
        else:
            shape.line.fill.background()
        edges = (x, y, x + w - 1, y + h - 1)
        if kind == MSO_SHAPE.OVAL:
            self.draw.ellipse(edges, "#" + fill, "#" + stroke if stroke else None, width=2)
        elif rounded:
            shape.adjustments[0] = min(0.18, 13 / min(w, h))
            self.draw.rounded_rectangle(edges, radius=13, fill="#" + fill, outline="#" + stroke if stroke else None, width=2)
        else:
            self.draw.rectangle(edges, "#" + fill, "#" + stroke if stroke else None, width=2)
        return shape

    def line(self, x1, y1, x2, y2, ink=LINE, width=2, arrow=False):
        shape = self.current.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, pos(x1), pos(y1), pos(x2), pos(y2))
        shape.line.color.rgb = color(ink)
        shape.line.width = Pt(width * 0.6)
        self.draw.line((x1, y1, x2, y2), fill="#" + ink, width=width)
        if arrow:
            end = OxmlElement("a:tailEnd")
            end.set("type", "triangle")
            shape.line._get_or_add_ln().append(end)
            dx, dy = x2 - x1, y2 - y1
            length = (dx * dx + dy * dy) ** 0.5
            ux, uy = dx / length, dy / length
            bx, by = x2 - 12 * ux, y2 - 12 * uy
            self.draw.polygon([(x2, y2), (bx - 6 * uy, by + 6 * ux), (bx + 6 * uy, by - 6 * ux)], fill="#" + ink)
        return shape

    def text(self, x, y, w, value, size=27, ink=TEXT, bold=False, align="left", max_h=None, link=None):
        face = font(size, bold, self.language)
        lines = wrap(value, face, w * 0.985)
        leading = round(size * 1.20)
        height = leading * len(lines) + 5
        if x < 0 or y < 0 or x + w > WIDTH or y + height > HEIGHT or (max_h is not None and height > max_h):
            raise ValueError(f"Text overflows on {self.titles[-1]}: {value!r} ({height=}, {max_h=}, {y=})")
        box = self.current.shapes.add_textbox(pos(x), pos(y), pos(w), pos(height))
        box.name = value.splitlines()[0][:80]
        frame = box.text_frame
        frame.clear()
        frame.margin_left = frame.margin_right = frame.margin_top = frame.margin_bottom = 0
        frame.word_wrap = False
        frame.auto_size = MSO_AUTO_SIZE.NONE
        frame.vertical_anchor = MSO_ANCHOR.TOP
        for index, line in enumerate(lines):
            p = frame.paragraphs[0] if index == 0 else frame.add_paragraph()
            p.alignment = {"left": PP_ALIGN.LEFT, "center": PP_ALIGN.CENTER, "right": PP_ALIGN.RIGHT}[align]
            p.line_spacing = Pt(leading * 0.60)
            p.space_before = p.space_after = Pt(0)
            run = p.add_run()
            run.text = line
            self.format_run(run)
            run.font.size = Pt(size * 0.60)
            run.font.bold = bold
            run.font.color.rgb = color(ink)
            if link:
                run.hyperlink.address = link
            anchor_x = x if align == "left" else x + w // 2 if align == "center" else x + w
            anchor = {"left": "lt", "center": "mt", "right": "rt"}[align]
            self.draw.text((anchor_x, y + index * leading + round(size * 0.19)), line,
                           font=face, fill="#" + ink, anchor=anchor)
        return box

    def format_run(self, run):
        run.font.name = self.typeface
        if self.language == "ko":
            properties = run._r.get_or_add_rPr()
            properties.set("lang", "ko-KR")
            east_asian = OxmlElement("a:ea")
            east_asian.set("typeface", self.typeface)
            properties.append(east_asian)

    def picture(self, path, x, y, w, h, crop=None, center=(0.5, 0.5), outline=False):
        with Image.open(path) as original:
            image = original.crop(crop) if crop else original.copy()
        image = ImageOps.fit(image.convert("RGBA"), (w, h), method=Image.Resampling.LANCZOS, centering=center)
        buffer = BytesIO()
        image.save(buffer, "PNG")
        buffer.seek(0)
        shape = self.current.shapes.add_picture(buffer, pos(x), pos(y), pos(w), pos(h))
        shape.name = path.stem
        self.img.paste(image, (x, y), image)
        if outline:
            self.draw.rectangle((x, y, x + w - 1, y + h - 1), outline="#" + LINE, width=2)

    def screenshot(self, name, x, y, w, h, crop=None):
        self.picture(BASE / "assets" / "screenshots" / (name + ".png"), x, y, w, h, crop, outline=True)

    def portrait(self, name, x, y, w, h):
        self.picture(BASE / "assets" / "portraits" / (name + ".webp"), x, y, w, h, center=(0.5, 0.28))

    def node(self, x, y, w, h, title, detail=None, accent=TEXT):
        self.rect(x, y, w, h, PANEL, rounded=True)
        self.rect(x, y + 13, 4, h - 26, accent)
        self.text(x + 18, y + 12, w - 36, title, 26, accent, True, max_h=h - 12)
        if detail:
            self.text(x + 18, y + 47, w - 36, detail, 20, TEXT, max_h=h - 45)

    def table(self, x, y, widths, row_height, rows, size=23, accent=RED):
        width = sum(widths)
        for row_index, cells in enumerate(rows):
            ry = y + row_index * row_height
            self.rect(x, ry, width, row_height - 1, PANEL if row_index % 2 == 0 else DEEP)
            self.line(x, ry + row_height - 1, x + width, ry + row_height - 1)
            offset = x
            for column, (cell, span) in enumerate(zip(cells, widths, strict=True)):
                ink = accent if row_index == 0 else TEXT if column == 0 else MUTED
                self.text(offset + 14, ry + 8, span - 28, str(cell), size, ink, row_index == 0 or column == 0, max_h=row_height - 8)
                offset += span

    def percent_chart(self, x, y, w, h, categories, values):
        data = CategoryChartData()
        data.categories = categories
        data.add_series("분리 평가 결과" if self.language == "ko" else "Held-out result", values, number_format="0%")
        container = self.current.shapes.add_chart(
            XL_CHART_TYPE.COLUMN_CLUSTERED, pos(x), pos(y), pos(w), pos(h), data
        )
        container.name = "Editable E1–E4 held-out chart"
        chart = container.chart
        chart.has_legend = False
        chart.has_title = False
        chart.plots[0].gap_width = 95
        chart.plots[0].has_data_labels = True
        labels = chart.plots[0].data_labels
        labels.number_format = "0%"
        labels.position = XL_LABEL_POSITION.OUTSIDE_END
        labels.font.name = self.typeface
        labels.font.size = Pt(12)
        labels.font.bold = True
        labels.font.color.rgb = color(TEXT)
        series_fill = chart.series[0].format.fill
        series_fill.solid()
        series_fill.fore_color.rgb = color(BLUE)
        chart.value_axis.minimum_scale = 0
        chart.value_axis.maximum_scale = 1.20
        chart.value_axis.major_unit = 0.25
        chart.value_axis.has_major_gridlines = False
        chart.value_axis.tick_labels.number_format = "0%"
        for axis in (chart.category_axis, chart.value_axis):
            axis.major_tick_mark = XL_TICK_MARK.NONE
            axis.tick_labels.font.name = self.typeface
            axis.tick_labels.font.size = Pt(10)
            axis.tick_labels.font.color.rgb = color(MUTED)
            axis.format.line.color.rgb = color(LINE)
        background = OxmlElement("c:spPr")
        fill = OxmlElement("a:solidFill")
        rgb = OxmlElement("a:srgbClr")
        rgb.set("val", DEEP)
        fill.append(rgb)
        background.append(fill)
        chart._chartSpace.insert(chart._chartSpace.index(chart._chartSpace.chart) + 1, background)

        # The preview draws the same categories and scale with the shared layout.
        self.draw.rectangle((x, y, x + w - 1, y + h - 1), "#" + DEEP)
        left, bottom, plot_height = x + 67, y + h - 51, h - 86
        right = x + w - 17
        for quarter in range(5):
            tick = quarter / 4
            py = round(bottom - plot_height * tick / 1.20)
            self.draw.line((left, py, right, py), fill="#" + LINE, width=1)
            self.draw.text((left - 6, py), f"{tick:.0%}", font=font(16, False, self.language),
                           fill="#" + MUTED, anchor="rm")
        for index, (label, value) in enumerate(zip(categories, values, strict=True)):
            middle = left + round((right - left) * (index + 0.5) / len(values))
            top = round(bottom - plot_height * value / 1.20)
            if value:
                self.draw.rectangle((middle - 22, top, middle + 22, bottom - 1), "#" + BLUE)
            self.draw.text((middle, top - 7), f"{value:.0%}", font=font(19, True, self.language),
                           fill="#" + TEXT, anchor="mb")
            self.draw.text((middle, bottom + 15), label, font=font(18, False, self.language),
                           fill="#" + MUTED, anchor="mt")

    def note(self, script):
        frame = self.current.notes_slide.notes_text_frame
        frame.text = script
        if self.language == "ko":
            for paragraph in frame.paragraphs:
                for run in paragraph.runs:
                    self.format_run(run)

    def save(self):
        self.preview_dir.mkdir(parents=True, exist_ok=True)
        prefix = BASE / self.filename
        self.presentation.save(prefix.with_suffix(".pptx"))
        for index, image in enumerate(self.images, start=1):
            image.save(self.preview_dir / f"slide-{index:02}.png", optimize=True)
        self.images[0].save(prefix.with_suffix(".pdf"), dpi=(120, 120), resolution=120,
                            save_all=True, append_images=self.images[1:], quality=92,
                            title=self.presentation.core_properties.title)
