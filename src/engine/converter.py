import os
import re
import shutil
import subprocess
import tempfile
from typing import List, Callable, Optional
import pymupdf
from PIL import Image

# Prevent decompression bomb attacks
Image.MAX_IMAGE_PIXELS = 100_000_000


def _try_libreoffice_to_pdf(input_path: str, pdf_path: str) -> bool:
    """Try converting an Office document to PDF via headless LibreOffice if available."""
    candidates = [
        shutil.which("soffice"),
        shutil.which("libreoffice"),
        r"C:\Program Files\LibreOffice\program\soffice.exe",
        r"C:\Program Files (x86)\LibreOffice\program\soffice.exe",
    ]
    soffice = next((p for p in candidates if p and os.path.exists(p)), None)
    if not soffice:
        return False

    try:
        with tempfile.TemporaryDirectory() as tmp_dir:
            res = subprocess.run(
                [soffice, "--headless", "--norestore", "--convert-to", "pdf", "--outdir", tmp_dir, os.path.abspath(input_path)],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                timeout=120,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
            if res.returncode != 0:
                return False
            base = os.path.splitext(os.path.basename(input_path))[0]
            generated = os.path.join(tmp_dir, f"{base}.pdf")
            if os.path.exists(generated):
                shutil.move(generated, pdf_path)
                return True
    except Exception:
        return False
    return False


def pdf_to_docx(
    pdf_path: str,
    docx_path: str,
    start_page: int = 0,
    end_page: Optional[int] = None,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """
    Convert PDF to editable DOCX format preserving layout, tables, fonts, and images.
    Powered by pdf2docx.
    """
    from pdf2docx import Converter

    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    os.makedirs(os.path.dirname(os.path.abspath(docx_path)), exist_ok=True)

    if progress_callback:
        progress_callback(1, 10, "Analyzing PDF structure and layout...")

    cv = Converter(pdf_path)
    try:
        if progress_callback:
            progress_callback(4, 10, "Reconstructing text, tables and graphics...")
        cv.convert(docx_path, start=start_page, end=end_page)
        if progress_callback:
            progress_callback(10, 10, "Conversion complete!")
    finally:
        cv.close()

    return docx_path


def docx_to_pdf(
    docx_path: str,
    pdf_path: str,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """
    Convert DOCX document to PDF.
    Tries Windows native Word automation for 100% exact rendering,
    or falls back to python-docx + reportlab.
    """
    if not os.path.exists(docx_path):
        raise FileNotFoundError(f"DOCX not found: {docx_path}")

    os.makedirs(os.path.dirname(os.path.abspath(pdf_path)), exist_ok=True)

    if progress_callback:
        progress_callback(1, 4, "Preparing document...")

    converted = False
    try:
        import win32com.client
        import pythoncom
        pythoncom.CoInitialize()
        word = win32com.client.DispatchEx("Word.Application")
        word.Visible = False
        try:
            if progress_callback:
                progress_callback(2, 4, "Exporting via Word engine...")
            doc = word.Documents.Open(os.path.abspath(docx_path))
            doc.SaveAs(os.path.abspath(pdf_path), FileFormat=17)
            doc.Close()
            converted = True
        finally:
            word.Quit()
            pythoncom.CoUninitialize()
    except Exception:
        converted = False

    if not converted:
        converted = _try_libreoffice_to_pdf(docx_path, pdf_path)

    if not converted:
        import html
        import io
        import docx
        from docx.text.paragraph import Paragraph as DocxParagraph
        from docx.table import Table as DocxTable
        from reportlab.lib.pagesizes import letter
        from reportlab.platypus import (
            SimpleDocTemplate,
            Paragraph,
            Spacer,
            Table,
            TableStyle,
            PageBreak,
            Image as RLImage,
        )
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib import colors
        from PIL import Image as PILImage

        doc = docx.Document(docx_path)
        if doc.sections:
            sec = doc.sections[0]
            page_w = float(sec.page_width.pt) if sec.page_width else letter[0]
            page_h = float(sec.page_height.pt) if sec.page_height else letter[1]
            left_m = float(sec.left_margin.pt) if sec.left_margin else 40.0
            right_m = float(sec.right_margin.pt) if sec.right_margin else 40.0
            top_m = float(sec.top_margin.pt) if sec.top_margin else 40.0
            bottom_m = float(sec.bottom_margin.pt) if sec.bottom_margin else 40.0
        else:
            page_w, page_h = letter
            left_m = right_m = top_m = bottom_m = 40.0

        pdf_doc = SimpleDocTemplate(
            pdf_path,
            pagesize=(page_w, page_h),
            rightMargin=right_m,
            leftMargin=left_m,
            topMargin=top_m,
            bottomMargin=bottom_m,
        )
        avail_w = max(100.0, page_w - left_m - right_m)
        avail_h = max(100.0, page_h - top_m - bottom_m)
        styles = getSampleStyleSheet()
        elements = []

        normal_style = ParagraphStyle(
            name="DocxNormal",
            parent=styles["Normal"],
            fontSize=11,
            leading=15,
        )
        cell_style = ParagraphStyle(
            name="DocxCell",
            parent=styles["Normal"],
            fontSize=9,
            leading=12,
        )

        heading_sizes = {
            "Title": (24, True),
            "Subtitle": (15, False),
            "Heading 1": (20, True),
            "Heading 2": (16, True),
            "Heading 3": (13, True),
            "Heading 4": (12, True),
        }

        def _append_paragraph(p: DocxParagraph):
            style_name = p.style.name if p.style and p.style.name else ""
            base_pt, default_bold = heading_sizes.get(style_name, (11, False))

            if p.text.strip():
                rich_parts = []
                max_pt = base_pt
                for run in p.runs:
                    txt = html.escape(run.text)
                    if not txt:
                        continue
                    attrs = []
                    try:
                        if run.font and run.font.color and run.font.color.rgb:
                            attrs.append(f'color="#{run.font.color.rgb}"')
                    except Exception:
                        pass
                    if run.font and run.font.size:
                        pt = max(6, min(int(run.font.size.pt), 36))
                    else:
                        pt = base_pt
                    if pt > max_pt:
                        max_pt = pt
                    if pt != 11 or attrs:
                        attrs.append(f'size="{pt}"')
                    if attrs:
                        txt = f'<font {" ".join(attrs)}>{txt}</font>'
                    if run.bold or (default_bold and run.bold is None):
                        txt = f'<b>{txt}</b>'
                    if run.italic:
                        txt = f'<i>{txt}</i>'
                    if run.underline:
                        txt = f'<u>{txt}</u>'
                    rich_parts.append(txt)

                if rich_parts:
                    markup = "".join(rich_parts)
                else:
                    markup = html.escape(p.text)
                    if default_bold:
                        markup = f"<b>{markup}</b>"
                p_style = ParagraphStyle(
                    name=f"DocxPara_{max_pt}",
                    parent=normal_style,
                    fontSize=max_pt,
                    leading=max(15, int(max_pt * 1.28)),
                )
                elements.append(Paragraph(markup, p_style))
                elements.append(Spacer(1, 6))

            # Render any inline images inside this paragraph
            try:
                blips = p._element.xpath(".//*[local-name()='blip']")
                for blip in blips:
                    r_id = blip.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed")
                    if r_id and r_id in doc.part.related_parts:
                        blob = doc.part.related_parts[r_id].blob
                        pil_img = PILImage.open(io.BytesIO(blob))
                        iw, ih = pil_img.size
                        if iw > 0 and ih > 0:
                            scale = min(avail_w / iw, (avail_h * 0.65) / ih, 1.0)
                            elements.append(RLImage(io.BytesIO(blob), width=iw * scale, height=ih * scale))
                            elements.append(Spacer(1, 6))
            except Exception:
                pass

            # Preserve explicit page breaks
            try:
                if p._element.xpath(".//*[local-name()='br' and @*[local-name()='type']='page']"):
                    elements.append(PageBreak())
            except Exception:
                pass

        def _append_table(t: DocxTable):
            table_data = []
            for row in t.rows:
                row_data = [
                    Paragraph(html.escape(cell.text.strip()).replace("\n", "<br/>"), cell_style)
                    for cell in row.cells
                ]
                table_data.append(row_data)
            if table_data:
                col_count = max(len(r) for r in table_data)
                col_w = avail_w / max(col_count, 1)
                rep_table = Table(
                    table_data,
                    colWidths=[col_w] * col_count,
                    repeatRows=1 if len(table_data) > 1 else 0,
                )
                rep_table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.whitesmoke),
                    ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
                    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                    ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                    ('TOPPADDING', (0, 0), (-1, -1), 4),
                    ('LEFTPADDING', (0, 0), (-1, -1), 5),
                    ('RIGHTPADDING', (0, 0), (-1, -1), 5),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
                ]))
                elements.append(rep_table)
                elements.append(Spacer(1, 10))

        for child in doc.element.body:
            tag = child.tag.split("}")[-1]
            if tag == "p":
                _append_paragraph(DocxParagraph(child, doc))
            elif tag == "tbl":
                _append_table(DocxTable(child, doc))

        if not elements:
            elements.append(Paragraph("(Empty Document)", normal_style))

        pdf_doc.build(elements)

    if progress_callback:
        progress_callback(4, 4, "Done!")

    return pdf_path


def pdf_to_excel(
    pdf_path: str,
    xlsx_path: str,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """
    Extract tables and structured data from PDF into an Excel (.xlsx) workbook.
    """
    import pdfplumber
    import openpyxl

    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    wb = openpyxl.Workbook()
    default_sheet = wb.active
    has_any_data = False

    with pdfplumber.open(pdf_path) as pdf:
        total_pages = len(pdf.pages)
        for idx, page in enumerate(pdf.pages):
            if progress_callback:
                progress_callback(idx + 1, total_pages, f"Extracting tables from page {idx + 1}...")

            tables = page.extract_tables()
            if not tables:
                text = page.extract_text()
                if text and text.strip():
                    lines = [line.split() for line in text.split("\n") if line.strip()]
                    if lines:
                        sheet = wb.create_sheet(title=f"Page {idx + 1}")
                        has_any_data = True
                        for r_idx, row in enumerate(lines, start=1):
                            for c_idx, val in enumerate(row, start=1):
                                sheet.cell(row=r_idx, column=c_idx, value=val)
                continue

            for t_idx, table in enumerate(tables):
                sheet_title = f"P{idx + 1}_T{t_idx + 1}"[:31]
                sheet = wb.create_sheet(title=sheet_title)
                has_any_data = True

                for r_idx, row in enumerate(table, start=1):
                    for c_idx, val in enumerate(row, start=1):
                        sheet.cell(row=r_idx, column=c_idx, value=val if val is not None else "")

    if has_any_data and default_sheet in wb.worksheets:
        wb.remove(default_sheet)
    elif not has_any_data:
        default_sheet.title = "No Tables Found"
        default_sheet.cell(row=1, column=1, value="No tables or text detected in PDF.")

    os.makedirs(os.path.dirname(os.path.abspath(xlsx_path)), exist_ok=True)
    wb.save(xlsx_path)
    wb.close()
    return xlsx_path


def pdf_to_images(
    pdf_path: str,
    output_dir: str,
    image_format: str = "PNG",
    dpi: int = 200,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> List[str]:
    """Render every page of PDF into images (PNG or JPEG). Clamps DPI to prevent memory exhaustion DoS."""
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    # Clamping DPI to safe, high-resolution bounds (36-600) prevents memory allocation crashes
    safe_dpi = max(36, min(int(dpi), 600))
    abs_output_dir = os.path.abspath(output_dir)
    os.makedirs(abs_output_dir, exist_ok=True)
    raw_name = os.path.splitext(os.path.basename(pdf_path))[0]
    base_name = re.sub(r'[^a-zA-Z0-9_\-\.]', '_', raw_name) or "doc"
    output_images = []
    ext = "jpg" if image_format.upper() in ("JPG", "JPEG") else "png"

    doc = pymupdf.open(pdf_path)
    total_pages = len(doc)
    try:
        for idx in range(total_pages):
            if progress_callback:
                progress_callback(idx + 1, total_pages, f"Rendering page {idx + 1} ({safe_dpi} DPI)...")
            page = doc[idx]
            pix = page.get_pixmap(dpi=safe_dpi)
            out_file = os.path.join(abs_output_dir, f"{base_name}_page_{idx + 1:03d}.{ext}")
            pix.save(out_file)
            output_images.append(out_file)
    finally:
        doc.close()

    return output_images


def images_to_pdf(
    image_paths: List[str],
    output_path: str,
    page_size: str = "fit",
    orientation: str = "auto",
    margin: int = 0,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """Combine multiple images into a single clean PDF."""
    if not image_paths:
        raise ValueError("No images provided.")

    pdf_doc = pymupdf.open()
    total = len(image_paths)

    try:
        for idx, img_path in enumerate(image_paths):
            if not os.path.exists(img_path):
                continue
            if progress_callback:
                progress_callback(idx + 1, total, f"Adding image {idx + 1} of {total}...")

            with Image.open(img_path) as img:
                img_w, img_h = img.size

            if page_size.lower() == "a4":
                pw, ph = 595.28, 841.89
                if (orientation == "landscape") or (orientation == "auto" and img_w > img_h):
                    pw, ph = ph, pw
            elif page_size.lower() == "letter":
                pw, ph = 612.0, 792.0
                if (orientation == "landscape") or (orientation == "auto" and img_w > img_h):
                    pw, ph = ph, pw
            else:
                pw, ph = float(img_w), float(img_h)

            page = pdf_doc.new_page(width=pw, height=ph)
            safe_margin = max(0, min(int(margin), int(min(pw, ph) / 4)))
            rect = pymupdf.Rect(safe_margin, safe_margin, pw - safe_margin, ph - safe_margin)
            page.insert_image(rect, filename=img_path, keep_proportion=True)

        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        pdf_doc.save(output_path, deflate=True)
    finally:
        pdf_doc.close()

    return output_path


def pdf_to_text(
    pdf_path: str,
    txt_path: str,
    preserve_layout: bool = True,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """Extract text from PDF to text file."""
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    doc = pymupdf.open(pdf_path)
    total_pages = len(doc)
    text_content = []

    try:
        for idx in range(total_pages):
            if progress_callback:
                progress_callback(idx + 1, total_pages, f"Extracting text from page {idx + 1}...")
            page = doc[idx]
            page_text = page.get_text("text", sort=preserve_layout)
            text_content.append(f"--- [PAGE {idx + 1}] ---\n\n{page_text}\n")

        os.makedirs(os.path.dirname(os.path.abspath(txt_path)), exist_ok=True)
        with open(txt_path, "w", encoding="utf-8") as f:
            f.write("\n".join(text_content))
    finally:
        doc.close()

    return txt_path


def extract_images_from_pdf(
    pdf_path: str,
    output_dir: str,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> List[str]:
    """
    Extract all raw embedded images from PDF without re-rendering or losing quality.
    Enforces strict path traversal mitigation and extension whitelisting.
    """
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    abs_output_dir = os.path.abspath(output_dir)
    os.makedirs(abs_output_dir, exist_ok=True)
    raw_name = os.path.splitext(os.path.basename(pdf_path))[0]
    base_name = re.sub(r'[^a-zA-Z0-9_\-\.]', '_', raw_name) or "doc"
    ALLOWED_IMG_EXTS = {"png", "jpeg", "jpg", "jpx", "jbig2", "tiff", "bmp", "webp"}
    extracted = []

    doc = pymupdf.open(pdf_path)
    total_pages = len(doc)
    processed_xrefs = set()
    img_counter = 1

    try:
        for p_idx in range(total_pages):
            if progress_callback:
                progress_callback(p_idx + 1, total_pages, f"Scanning page {p_idx + 1} for embedded images...")
            page = doc[p_idx]
            image_list = page.get_images(full=True)
            for img_info in image_list:
                xref = img_info[0]
                if xref in processed_xrefs:
                    continue
                processed_xrefs.add(xref)

                try:
                    base_image = doc.extract_image(xref)
                    image_bytes = base_image["image"]
                    raw_ext = str(base_image.get("ext", "png")).lower()
                    ext = raw_ext if raw_ext in ALLOWED_IMG_EXTS else "png"
                    
                    filename = f"{base_name}_img_{img_counter:03d}.{ext}"
                    out_name = os.path.normpath(os.path.join(abs_output_dir, filename))
                    
                    # Prevent directory traversal
                    if not os.path.abspath(out_name).startswith(abs_output_dir):
                        continue

                    with open(out_name, "wb") as f:
                        f.write(image_bytes)
                    extracted.append(out_name)
                    img_counter += 1
                except Exception:
                    pass
    finally:
        doc.close()

    return extracted


def pdf_to_pptx(
    pdf_path: str,
    pptx_path: str,
    dpi: int = 150,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """
    Convert PDF document into editable Microsoft PowerPoint (.pptx) slides.
    """
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    from pptx import Presentation
    from pptx.util import Inches, Pt
    import io

    safe_dpi = max(36, min(int(dpi), 600))
    doc = pymupdf.open(pdf_path)
    total_pages = len(doc)
    prs = Presentation()

    # Set slide dimensions from the first page aspect ratio
    if total_pages > 0:
        first_rect = doc[0].rect
        prs.slide_width = Inches(first_rect.width / 72.0)
        prs.slide_height = Inches(first_rect.height / 72.0)

    blank_layout = prs.slide_layouts[6]

    try:
        for idx in range(total_pages):
            if progress_callback:
                progress_callback(idx + 1, total_pages, f"Converting page {idx + 1} to slide...")

            page = doc[idx]
            slide = prs.slides.add_slide(blank_layout)

            # High-resolution page background image
            pix = page.get_pixmap(dpi=safe_dpi)
            img_stream = io.BytesIO(pix.tobytes("png"))
            slide.shapes.add_picture(img_stream, 0, 0, width=prs.slide_width, height=prs.slide_height)

        os.makedirs(os.path.dirname(os.path.abspath(pptx_path)), exist_ok=True)
        prs.save(pptx_path)
    finally:
        doc.close()

    return pptx_path


def pptx_to_pdf(
    pptx_path: str,
    pdf_path: str,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """
    Convert Microsoft PowerPoint (.pptx) presentation to standard PDF.
    Uses Windows PowerPoint COM engine if installed, or falls back to python-pptx + reportlab.
    """
    if not os.path.exists(pptx_path):
        raise FileNotFoundError(f"PowerPoint file not found: {pptx_path}")

    os.makedirs(os.path.dirname(os.path.abspath(pdf_path)), exist_ok=True)

    if progress_callback:
        progress_callback(1, 4, "Preparing presentation...")

    converted = False
    try:
        import win32com.client
        import pythoncom
        pythoncom.CoInitialize()
        ppt_app = win32com.client.DispatchEx("PowerPoint.Application")
        try:
            if progress_callback:
                progress_callback(2, 4, "Exporting slides via PowerPoint engine...")
            deck = ppt_app.Presentations.Open(os.path.abspath(pptx_path), WithWindow=False)
            deck.SaveAs(os.path.abspath(pdf_path), 32)  # 32 = ppSaveAsPDF
            deck.Close()
            converted = True
        finally:
            ppt_app.Quit()
            pythoncom.CoUninitialize()
    except Exception:
        converted = False

    if not converted:
        converted = _try_libreoffice_to_pdf(pptx_path, pdf_path)

    if not converted:
        if progress_callback:
            progress_callback(2, 4, "Extracting slide contents...")

        import html
        import io
        from pptx import Presentation
        from pptx.enum.text import PP_ALIGN
        from reportlab.lib import colors
        from reportlab.pdfgen import canvas as rl_canvas
        from reportlab.platypus import (
            Paragraph,
            Spacer,
            Table,
            TableStyle,
            Frame,
            KeepInFrame,
        )
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_RIGHT, TA_JUSTIFY
        from reportlab.lib.utils import ImageReader

        prs = Presentation(pptx_path)
        slide_w = float(prs.slide_width) / 12700.0 if prs.slide_width else 960.0
        slide_h = float(prs.slide_height) / 12700.0 if prs.slide_height else 540.0
        c = rl_canvas.Canvas(pdf_path, pagesize=(slide_w, slide_h))
        styles = getSampleStyleSheet()

        align_map = {
            PP_ALIGN.LEFT: TA_LEFT,
            PP_ALIGN.CENTER: TA_CENTER,
            PP_ALIGN.RIGHT: TA_RIGHT,
            PP_ALIGN.JUSTIFY: TA_JUSTIFY,
        }

        def _rgb_to_rl_color(rgb_obj):
            if rgb_obj is None:
                return None
            hex_str = str(rgb_obj)
            if len(hex_str) == 6:
                r = int(hex_str[0:2], 16) / 255.0
                g = int(hex_str[2:4], 16) / 255.0
                b = int(hex_str[4:6], 16) / 255.0
                return colors.Color(r, g, b)
            return None

        for s_idx, slide in enumerate(prs.slides):
            # Slide / Layout / Master solid background if set
            bg_drawn = False
            for bg_owner in (
                slide,
                getattr(slide, "slide_layout", None),
                getattr(getattr(slide, "slide_layout", None), "slide_master", None),
            ):
                if bg_drawn or bg_owner is None:
                    continue
                try:
                    bg_fill = bg_owner.background.fill
                    if bg_fill.type == 1 and bg_fill.fore_color and bg_fill.fore_color.rgb:
                        bg_col = _rgb_to_rl_color(bg_fill.fore_color.rgb)
                        if bg_col:
                            c.saveState()
                            c.setFillColor(bg_col)
                            c.rect(0, 0, slide_w, slide_h, fill=1, stroke=0)
                            c.restoreState()
                            bg_drawn = True
                except Exception:
                    pass

            def _render_shape(shape, ox=0.0, oy=0.0, sx=1.0, sy=1.0):
                if getattr(shape, "shape_type", None) == 6 and hasattr(shape, "shapes"):
                    child_ox, child_oy, child_sx, child_sy = ox, oy, sx, sy
                    try:
                        xfrm = shape._element.xpath("./*[local-name()='grpSpPr']/*[local-name()='xfrm']")
                        if xfrm:
                            xf = xfrm[0]
                            off = xf.find("{http://schemas.openxmlformats.org/drawingml/2006/main}off")
                            ext = xf.find("{http://schemas.openxmlformats.org/drawingml/2006/main}ext")
                            choff = xf.find("{http://schemas.openxmlformats.org/drawingml/2006/main}chOff")
                            chext = xf.find("{http://schemas.openxmlformats.org/drawingml/2006/main}chExt")
                            gx = float(off.get("x", 0)) if off is not None else float(getattr(shape, "left", 0) or 0)
                            gy = float(off.get("y", 0)) if off is not None else float(getattr(shape, "top", 0) or 0)
                            gw = float(ext.get("cx", 0)) if ext is not None else float(getattr(shape, "width", 0) or 0)
                            gh = float(ext.get("cy", 0)) if ext is not None else float(getattr(shape, "height", 0) or 0)
                            cx_off = float(choff.get("x", 0)) if choff is not None else 0.0
                            cy_off = float(chext_y := choff.get("y", 0)) if choff is not None else 0.0
                            cw = float(chext.get("cx", 0)) if chext is not None else gw
                            ch = float(chext.get("cy", 0)) if chext is not None else gh
                            scale_x = (gw / cw) if cw > 0 else 1.0
                            scale_y = (gh / ch) if ch > 0 else 1.0
                            child_sx = sx * scale_x
                            child_sy = sy * scale_y
                            child_ox = ox + gx * sx - cx_off * child_sx
                            child_oy = oy + gy * sy - cy_off * child_sy
                    except Exception:
                        pass
                    for sub_shape in shape.shapes:
                        _render_shape(sub_shape, child_ox, child_oy, child_sx, child_sy)
                    return

                raw_left = float(getattr(shape, "left", 0) or 0)
                raw_top = float(getattr(shape, "top", 0) or 0)
                raw_w = float(getattr(shape, "width", 0) or 0)
                raw_h = float(getattr(shape, "height", 0) or 0)

                left_pt = (ox + raw_left * sx) / 12700.0
                top_pt = (oy + raw_top * sy) / 12700.0
                w_pt = (raw_w * sx) / 12700.0
                h_pt = (raw_h * sy) / 12700.0
                y_bottom = max(0.0, slide_h - top_pt - h_pt)

                # Connector / straight line shapes
                if getattr(shape, "shape_type", None) == 9:
                    try:
                        if hasattr(shape, "line") and shape.line.fill.type == 1:
                            line_col = colors.black
                            line_w = max(0.5, float(shape.line.width or 12700) / 12700.0)
                            if shape.line.color and shape.line.color.rgb:
                                lc = _rgb_to_rl_color(shape.line.color.rgb)
                                if lc:
                                    line_col = lc
                            c.saveState()
                            c.setStrokeColor(line_col)
                            c.setLineWidth(line_w)
                            c.line(left_pt, slide_h - top_pt, left_pt + w_pt, slide_h - top_pt - h_pt)
                            c.restoreState()
                    except Exception:
                        pass
                    return

                w_box = max(20.0, w_pt if w_pt > 0 else slide_w)
                h_box = max(20.0, h_pt if h_pt > 0 else slide_h)
                rot = float(getattr(shape, "rotation", 0) or 0)
                if abs(rot) > 0.1:
                    cx_rot = left_pt + w_box / 2.0
                    cy_rot = y_bottom + h_box / 2.0
                    c.saveState()
                    c.translate(cx_rot, cy_rot)
                    c.rotate(-rot)
                    c.translate(-cx_rot, -cy_rot)

                # Optional solid shape fill and explicit border line
                try:
                    has_fill = hasattr(shape, "fill") and shape.fill.type == 1 and shape.fill.fore_color and shape.fill.fore_color.rgb
                    has_line = (
                        hasattr(shape, "line")
                        and shape.line.fill.type == 1
                        and (shape.line.width is not None and shape.line.width > 0)
                        and shape.line.color
                        and shape.line.color.rgb
                    )
                    if has_fill or has_line:
                        c.saveState()
                        if has_fill:
                            s_col = _rgb_to_rl_color(shape.fill.fore_color.rgb)
                            if s_col:
                                c.setFillColor(s_col)
                            else:
                                has_fill = False
                        if has_line:
                            l_col = _rgb_to_rl_color(shape.line.color.rgb)
                            if l_col:
                                c.setStrokeColor(l_col)
                                c.setLineWidth(max(0.5, float(shape.line.width) / 12700.0))
                            else:
                                has_line = False
                        if has_fill or has_line:
                            c.rect(left_pt, y_bottom, w_box, h_box, fill=1 if has_fill else 0, stroke=1 if has_line else 0)
                        c.restoreState()
                except Exception:
                    pass

                if getattr(shape, "shape_type", None) == 13 or hasattr(shape, "image"):
                    try:
                        blob = shape.image.blob
                        c.drawImage(
                            ImageReader(io.BytesIO(blob)),
                            left_pt,
                            y_bottom,
                            width=w_box,
                            height=h_box,
                            preserveAspectRatio=True,
                            anchor="c",
                            mask="auto",
                        )
                    except Exception:
                        pass
                elif getattr(shape, "has_table", False):
                    try:
                        tbl = shape.table
                        rows_data = []
                        tbl_styles = [
                            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                            ("LEFTPADDING", (0, 0), (-1, -1), 4),
                            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                            ("TOPPADDING", (0, 0), (-1, -1), 3),
                            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                        ]
                        for r_idx, row in enumerate(tbl.rows):
                            row_cells = []
                            for c_idx, cell in enumerate(row.cells):
                                if getattr(cell, "is_merge_origin", False):
                                    sw = getattr(cell, "span_width", 1) or 1
                                    sh = getattr(cell, "span_height", 1) or 1
                                    if sw > 1 or sh > 1:
                                        tbl_styles.append(("SPAN", (c_idx, r_idx), (c_idx + sw - 1, r_idx + sh - 1)))
                                # Preserve cell fill color
                                try:
                                    if cell.fill and cell.fill.type == 1 and cell.fill.fore_color and cell.fill.fore_color.rgb:
                                        bg_c = _rgb_to_rl_color(cell.fill.fore_color.rgb)
                                        if bg_c:
                                            tbl_styles.append(("BACKGROUND", (c_idx, r_idx), (c_idx, r_idx), bg_c))
                                except Exception:
                                    pass

                                cell_parts = []
                                cell_max_pt = 9
                                for cp in cell.text_frame.paragraphs:
                                    cp_parts = []
                                    for run in cp.runs:
                                        r_txt = html.escape(run.text).replace("\r\n", "<br/>").replace("\n", "<br/>").replace("\x0b", "<br/>")
                                        if not r_txt:
                                            continue
                                        r_attrs = []
                                        try:
                                            if run.font and run.font.color and run.font.color.rgb:
                                                r_attrs.append(f'color="#{run.font.color.rgb}"')
                                        except Exception:
                                            pass
                                        if run.font and run.font.size:
                                            r_pt = max(6, min(int(run.font.size.pt), 36))
                                            if r_pt > cell_max_pt:
                                                cell_max_pt = r_pt
                                            r_attrs.append(f'size="{r_pt}"')
                                        if r_attrs:
                                            r_txt = f'<font {" ".join(r_attrs)}>{r_txt}</font>'
                                        if run.font and run.font.bold:
                                            r_txt = f'<b>{r_txt}</b>'
                                        if run.font and run.font.italic:
                                            r_txt = f'<i>{r_txt}</i>'
                                        cp_parts.append(r_txt)
                                    if cp_parts:
                                        cell_parts.append("".join(cp_parts))
                                cell_markup = "<br/>".join(cell_parts) if cell_parts else html.escape(cell.text or "").replace("\n", "<br/>")
                                cell_style = ParagraphStyle(
                                    name=f"SlideTblCell_{cell_max_pt}",
                                    parent=styles["Normal"],
                                    fontSize=cell_max_pt,
                                    leading=max(12, int(cell_max_pt * 1.28)),
                                )
                                row_cells.append(Paragraph(cell_markup, cell_style))
                            rows_data.append(row_cells)
                        if rows_data:
                            col_count = max(len(r) for r in rows_data)
                            col_w = w_box / max(col_count, 1)
                            rl_table = Table(rows_data, colWidths=[col_w] * col_count)
                            rl_table.setStyle(TableStyle(tbl_styles))
                            frame = Frame(left_pt, y_bottom, w_box, h_box, leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0, showBoundary=0)
                            frame.addFromList([KeepInFrame(w_box, h_box, [rl_table], mode="shrink")], c)
                    except Exception:
                        pass
                elif getattr(shape, "has_chart", False):
                    try:
                        chart = shape.chart
                        plot = chart.plots[0]
                        cats = [str(cat) for cat in plot.categories] if plot.categories else []
                        series_list = list(plot.series)
                        if series_list:
                            n_cats = max(len(cats), max(len(s.values) for s in series_list), 1)
                            all_vals = [float(v) for s in series_list for v in s.values if v is not None]
                            max_v = max(all_vals + [1.0])
                            min_v = min(all_vals + [0.0])
                            span_v = max(max_v - min_v, 1e-6)
                            chart_l = left_pt + 28
                            chart_b = y_bottom + 24
                            chart_w = max(40.0, w_box - 40)
                            chart_h = max(40.0, h_box - 36)
                            zero_y = chart_b + ((-min_v) / span_v) * chart_h

                            c.saveState()
                            c.setStrokeColor(colors.grey)
                            c.setLineWidth(0.6)
                            c.rect(chart_l, chart_b, chart_w, chart_h, fill=0, stroke=1)
                            c.line(chart_l, zero_y, chart_l + chart_w, zero_y)

                            palette = [colors.HexColor("#C00000"), colors.HexColor("#7F7F7F"), colors.HexColor("#2563EB"), colors.HexColor("#10B981")]
                            group_w = chart_w / n_cats
                            bar_w = max(4.0, (group_w * 0.7) / max(len(series_list), 1))
                            for ci in range(n_cats):
                                gx = chart_l + ci * group_w + group_w * 0.15
                                for si, ser in enumerate(series_list):
                                    val = float(ser.values[ci]) if ci < len(ser.values) and ser.values[ci] is not None else 0.0
                                    bh = (val / span_v) * chart_h
                                    c.setFillColor(palette[si % len(palette)])
                                    by = zero_y if bh >= 0 else zero_y + bh
                                    c.rect(gx + si * bar_w, by, bar_w * 0.9, abs(bh), fill=1, stroke=0)
                                if ci < len(cats):
                                    c.setFillColor(colors.black)
                                    c.setFont("Helvetica", 7)
                                    c.drawCentredString(chart_l + (ci + 0.5) * group_w, chart_b - 10, cats[ci][:10])
                            c.restoreState()
                    except Exception:
                        pass
                elif shape.has_text_frame:
                    # Infer default placeholder font size when run/paragraph size is inherited
                    ph_default_pt = 12
                    ph_default_bold = False
                    try:
                        if getattr(shape, "is_placeholder", False):
                            ph_type = int(shape.placeholder_format.type)
                            if ph_type in (1, 3):  # TITLE, CENTER_TITLE
                                ph_default_pt, ph_default_bold = 28, True
                            elif ph_type == 4:  # SUBTITLE
                                ph_default_pt = 18
                            elif ph_type in (2, 7):  # BODY, OBJECT
                                ph_default_pt = 14
                            elif ph_type in (13, 14, 15, 16):  # SLIDE_NUMBER, HEADER, FOOTER, DATE
                                ph_default_pt = 10
                    except Exception:
                        pass

                    flowables = []
                    for p_idx, paragraph in enumerate(shape.text_frame.paragraphs):
                        rich_parts = []
                        max_pt = ph_default_pt
                        p_font = getattr(paragraph, "font", None)
                        p_level = int(getattr(paragraph, "level", 0) or 0)

                        # Detect bullet character or auto-numbering
                        bullet_prefix = ""
                        try:
                            pPr = paragraph._p.pPr
                            if pPr is not None:
                                has_bu_none = pPr.find("{http://schemas.openxmlformats.org/drawingml/2006/main}buNone") is not None
                                if not has_bu_none:
                                    bu_char = pPr.find("{http://schemas.openxmlformats.org/drawingml/2006/main}buChar")
                                    bu_num = pPr.find("{http://schemas.openxmlformats.org/drawingml/2006/main}buAutoNum")
                                    if bu_char is not None:
                                        bullet_prefix = html.escape(bu_char.get("char", "•")) + " "
                                    elif bu_num is not None:
                                        bullet_prefix = f"{p_idx + 1}. "
                                    elif p_level > 0:
                                        bullet_prefix = "• "
                        except Exception:
                            if p_level > 0:
                                bullet_prefix = "• "

                        for run in paragraph.runs:
                            txt = html.escape(run.text).replace("\r\n", "<br/>").replace("\n", "<br/>").replace("\x0b", "<br/>")
                            if not txt:
                                continue
                            attrs = []
                            rgb_val = None
                            try:
                                if run.font and run.font.color and run.font.color.rgb:
                                    rgb_val = run.font.color.rgb
                                elif p_font and p_font.color and p_font.color.rgb:
                                    rgb_val = p_font.color.rgb
                            except Exception:
                                pass
                            if rgb_val:
                                attrs.append(f'color="#{rgb_val}"')

                            pt = None
                            if run.font and run.font.size:
                                pt = int(run.font.size.pt)
                            elif p_font and p_font.size:
                                pt = int(p_font.size.pt)
                            else:
                                pt = ph_default_pt
                            if pt:
                                pt = max(6, min(pt, 60))
                                if pt > max_pt:
                                    max_pt = pt
                                attrs.append(f'size="{pt}"')
                            if attrs:
                                txt = f'<font {" ".join(attrs)}>{txt}</font>'
                            is_bold = (run.font and run.font.bold) or (p_font and p_font.bold and (not run.font or run.font.bold is None)) or (ph_default_bold and (not run.font or run.font.bold is None))
                            is_italic = (run.font and run.font.italic) or (p_font and p_font.italic and (not run.font or run.font.italic is None))
                            if is_bold:
                                txt = f'<b>{txt}</b>'
                            if is_italic:
                                txt = f'<i>{txt}</i>'
                            rich_parts.append(txt)
                        if rich_parts:
                            rl_align = align_map.get(getattr(paragraph, "alignment", None), TA_LEFT)
                            left_indent = (12 * (p_level + 1)) if bullet_prefix else (12 * p_level)
                            first_indent = -10 if bullet_prefix else 0
                            p_style = ParagraphStyle(
                                name=f"SlidePara_{max_pt}_{rl_align}_{p_level}",
                                parent=styles["Normal"],
                                fontSize=max_pt,
                                leading=max(16, int(max_pt * 1.32)),
                                alignment=rl_align,
                                leftIndent=left_indent,
                                firstLineIndent=first_indent,
                            )
                            flowables.append(Paragraph(f"{bullet_prefix}{''.join(rich_parts)}", p_style))
                            flowables.append(Spacer(1, 4))
                    if flowables:
                        frame = Frame(
                            left_pt,
                            y_bottom,
                            w_box,
                            h_box,
                            leftPadding=4,
                            rightPadding=4,
                            topPadding=2,
                            bottomPadding=2,
                            showBoundary=0,
                        )
                        frame.addFromList([KeepInFrame(max(10.0, w_box - 8), max(10.0, h_box - 4), flowables, mode="shrink")], c)

                if abs(rot) > 0.1:
                    c.restoreState()

            # Render non-placeholder shapes from Slide Master and Slide Layout first
            layout = getattr(slide, "slide_layout", None)
            master = getattr(layout, "slide_master", None)
            for bg_shapes_owner in (master, layout):
                if bg_shapes_owner is None:
                    continue
                for bg_shape in bg_shapes_owner.shapes:
                    if getattr(bg_shape, "is_placeholder", False):
                        continue
                    _render_shape(bg_shape)

            for shape in slide.shapes:
                _render_shape(shape)

            c.showPage()

        if len(prs.slides) == 0:
            c.drawString(40, slide_h - 60, "(Empty Presentation)")
            c.showPage()

        c.save()

    if progress_callback:
        progress_callback(4, 4, "Conversion complete!")

    return pdf_path


def excel_to_pdf(
    xlsx_path: str,
    pdf_path: str,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """
    Convert Excel spreadsheet (.xlsx, .xls) to PDF.
    Uses Windows Excel COM engine if installed, or falls back to openpyxl + reportlab.
    """
    if not os.path.exists(xlsx_path):
        raise FileNotFoundError(f"Excel file not found: {xlsx_path}")

    os.makedirs(os.path.dirname(os.path.abspath(pdf_path)), exist_ok=True)

    if progress_callback:
        progress_callback(1, 4, "Preparing workbook...")

    converted = False
    try:
        import win32com.client
        import pythoncom
        pythoncom.CoInitialize()
        xl_app = win32com.client.DispatchEx("Excel.Application")
        xl_app.Visible = False
        try:
            if progress_callback:
                progress_callback(2, 4, "Exporting sheets via Excel engine...")
            wb = xl_app.Workbooks.Open(os.path.abspath(xlsx_path))
            wb.ExportAsFixedFormat(0, os.path.abspath(pdf_path))  # 0 = xlTypePDF
            wb.Close(SaveChanges=False)
            converted = True
        finally:
            xl_app.Quit()
            pythoncom.CoUninitialize()
    except Exception:
        converted = False

    if not converted:
        converted = _try_libreoffice_to_pdf(xlsx_path, pdf_path)

    if not converted:
        if progress_callback:
            progress_callback(2, 4, "Parsing worksheets...")

        import html
        import openpyxl
        from reportlab.lib.pagesizes import letter, landscape
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, PageBreak
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib import colors

        wb = openpyxl.load_workbook(xlsx_path, data_only=True)
        page_w, page_h = landscape(letter)
        pdf_doc = SimpleDocTemplate(
            pdf_path,
            pagesize=(page_w, page_h),
            leftMargin=30,
            rightMargin=30,
            topMargin=30,
            bottomMargin=30,
        )
        avail_w = page_w - 60
        styles = getSampleStyleSheet()
        cell_style = ParagraphStyle(
            name="ExcelCell",
            parent=styles["Normal"],
            fontSize=8,
            leading=10,
        )
        elements = []

        try:
            for s_idx, sheet in enumerate(wb.worksheets):
                if s_idx > 0:
                    elements.append(PageBreak())
                elements.append(Paragraph(f"<b>Sheet: {html.escape(sheet.title)}</b>", styles["Heading2"]))
                elements.append(Spacer(1, 8))

                table_data = []
                for row in sheet.iter_rows(values_only=True):
                    if any(v is not None for v in row):
                        row_vals = [
                            Paragraph(
                                html.escape(str(v) if v is not None else "").replace("\n", "<br/>"),
                                cell_style,
                            )
                            for v in row[:12]
                        ]
                        table_data.append(row_vals)

                if table_data:
                    col_count = max(len(r) for r in table_data)
                    for r in table_data:
                        while len(r) < col_count:
                            r.append(Paragraph("", cell_style))
                    col_w = avail_w / max(col_count, 1)
                    rep_table = Table(
                        table_data,
                        colWidths=[col_w] * col_count,
                        repeatRows=1 if len(table_data) > 1 else 0,
                    )
                    rep_table.setStyle(TableStyle([
                        ('BACKGROUND', (0, 0), (-1, 0), colors.whitesmoke),
                        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
                        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
                        ('TOPPADDING', (0, 0), (-1, -1), 3),
                        ('LEFTPADDING', (0, 0), (-1, -1), 4),
                        ('RIGHTPADDING', (0, 0), (-1, -1), 4),
                        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
                    ]))
                    elements.append(rep_table)
                    elements.append(Spacer(1, 14))
        finally:
            wb.close()

        if not elements:
            elements.append(Paragraph("(Empty Workbook)", styles["Normal"]))

        pdf_doc.build(elements)

    if progress_callback:
        progress_callback(4, 4, "Excel to PDF complete!")

    return pdf_path
