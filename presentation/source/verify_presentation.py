"""Check the generated PowerPoint package, PDF, notes and capture dimensions."""

from io import BytesIO
import re
import sys
from pathlib import Path
from zipfile import ZipFile

from PIL import Image, ImageDraw
import pypdfium2 as pdfium
from pptx import Presentation

BASE = Path(__file__).resolve().parents[1]
KOREAN = "--kr" in sys.argv
DECK = BASE / ("RageBait_Final_Presentation_KR.pptx" if KOREAN else "RageBait_Final_Presentation.pptx")
PDF = DECK.with_suffix(".pdf")
PREVIEWS = BASE / ("previews/kr" if KOREAN else "previews")
MAIN_COUNT = 18 if KOREAN else 15
SLIDE_COUNT = (33 if KOREAN else 32) + (BASE / "assets/screenshots/14-live-hybrid.png").is_file()
HANGUL = re.compile(r"[가-힣]")


def check_korean_runs(text_frame, glyphs):
    for paragraph in text_frame.paragraphs:
        for run in paragraph.runs:
            if HANGUL.search(run.text):
                assert "�" not in run.text
                assert run.font.name == "Malgun Gothic"
                east_asian = run._r.xpath("./a:rPr/a:ea")
                assert east_asian and east_asian[0].get("typeface") == "Malgun Gothic"
                glyphs.update(HANGUL.findall(run.text))


def check_package():
    with ZipFile(DECK) as package:
        assert package.testzip() is None
        worksheet = next(name for name in package.namelist() if name.startswith("ppt/embeddings/") and name.endswith(".xlsx"))
        with ZipFile(BytesIO(package.read(worksheet))) as embedded:
            assert embedded.testzip() is None
    presentation = Presentation(DECK)
    assert len(presentation.slides) == SLIDE_COUNT
    assert presentation.slide_width * 9 == presentation.slide_height * 16
    duration = 0
    glyphs = set()
    for number, slide in enumerate(presentation.slides, 1):
        assert len(slide.shapes) > 0
        for shape in slide.shapes:
            assert shape.left >= 0 and shape.top >= 0, (number, shape.name)
            assert shape.left + shape.width <= presentation.slide_width + 1, (number, shape.name)
            assert shape.top + shape.height <= presentation.slide_height + 1, (number, shape.name)
            if KOREAN and shape.has_text_frame:
                check_korean_runs(shape.text_frame, glyphs)
        frame = slide.notes_slide.notes_text_frame
        notes = frame.text.strip()
        if KOREAN:
            assert HANGUL.search(notes)
            check_korean_runs(frame, glyphs)
        if number <= MAIN_COUNT:
            timing = re.match(rf"{number:02} \| .+? \| (\d+):(\d\d)\n", notes)
            assert timing and len(notes) > (60 if KOREAN else 100), (number, notes)
            duration += 60 * int(timing[1]) + int(timing[2])
        else:
            assert notes.startswith("질의응답 참고 자료입니다." if KOREAN else "Backup slide for Q&A.")
    assert duration == 705
    chart = next(shape.chart for shape in presentation.slides[MAIN_COUNT + 4].shapes if shape.has_chart)
    assert tuple(chart.series[0].values) == (1, 0.5, 0, 1)
    if KOREAN:
        from layout import font
        assert len(glyphs) > 250
        for bold in (False, True):
            face = font(30, bold, "ko")
            missing = bytes(face.getmask(chr(0x10FFFF)))
            assert all(bytes(face.getmask(glyph)) != missing for glyph in glyphs)


def check_views():
    for capture in sorted((BASE / "assets" / "screenshots").glob("*.png")):
        with Image.open(capture) as image:
            assert image.size == (1920, 1080), capture
            image.verify()
    with pdfium.PdfDocument(PDF) as pdf:
        assert len(pdf) == SLIDE_COUNT
        for start in range(0, len(pdf), 6):
            contact = Image.new("RGB", (1280, 1140), "#32323a")
            draw = ImageDraw.Draw(contact)
            for offset in range(min(6, len(pdf) - start)):
                page_number = start + offset
                page = pdf[page_number]
                try:
                    assert page.get_size() == (960, 540)
                    image = page.render(scale=2 / 3).to_pil().convert("RGB")
                finally:
                    page.close()
                x, y = (offset % 2) * 640, (offset // 2) * 380
                contact.paste(image, (x, y))
                draw.text((x + 7, y + 363), f"Slide {page_number + 1:02}", fill="white")
                preview = PREVIEWS / f"slide-{page_number + 1:02}.png"
                with Image.open(preview) as source:
                    assert source.size == (1600, 900)
                    source.verify()
            contact.save(PREVIEWS / f"review-{start // 6 + 1}.jpg", quality=92)


if __name__ == "__main__":
    check_package()
    check_views()
    print(f"PowerPoint round-trip, slide bounds, chart data, {MAIN_COUNT} scripts, 11:45 timing and {SLIDE_COUNT} rendered PDF pages verified.")
