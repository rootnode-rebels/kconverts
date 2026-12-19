import os
from typing import Dict, Callable, Optional, Tuple
import pymupdf


def add_watermark(
    pdf_path: str,
    output_path: str,
    text: str = "CONFIDENTIAL",
    font_size: float = 46.0,
    opacity: float = 0.25,
    rotation: float = 45.0,
    color: Tuple[float, float, float] = (0.5, 0.5, 0.5),  # RGB (0-1)
    pages: str = "all",
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """
    Apply a stylish diagonal text watermark across pages of a PDF.
    """
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    doc = pymupdf.open(pdf_path)
    total_pages = len(doc)

    try:
        for idx in range(total_pages):
            if progress_callback:
                progress_callback(idx + 1, total_pages, f"Watermarking page {idx + 1}...")

            page = doc[idx]
            rect = page.rect
            cx = (rect.x0 + rect.x1) / 2.0
            cy = (rect.y0 + rect.y1) / 2.0
            center = pymupdf.Point(cx, cy)

            tw = pymupdf.get_text_length(text, fontname="helv", fontsize=font_size)
            point = pymupdf.Point(cx - tw / 2.0, cy + font_size * 0.35)

            # Draw semi-transparent watermark text centered and rotated around page center
            page.insert_text(
                point,
                text,
                fontsize=font_size,
                fontname="helv",
                color=color,
                morph=(center, pymupdf.Matrix(rotation)),
                fill_opacity=opacity
            )

        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        doc.save(output_path, deflate=True)
    finally:
        doc.close()

    return output_path


def add_page_numbers(
    pdf_path: str,
    output_path: str,
    format_pattern: str = "Page {page} of {total}",
    position: str = "bottom-center",  # 'bottom-left', 'bottom-center', 'bottom-right', 'top-left', 'top-center', 'top-right'
    start_number: int = 1,
    font_size: float = 10.0,
    margin: float = 36.0,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """
    Add customizable page numbers across all pages of a PDF.
    """
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    doc = pymupdf.open(pdf_path)
    total_pages = len(doc)

    try:
        for idx in range(total_pages):
            if progress_callback:
                progress_callback(idx + 1, total_pages, f"Numbering page {idx + 1}...")

            page = doc[idx]
            rect = page.rect
            current_num = start_number + idx
            label = format_pattern.replace("{page}", str(current_num)).replace("{total}", str(total_pages))

            # Calculate coordinates based on position
            if position == "bottom-center":
                x = (rect.x0 + rect.x1) / 2.0 - (len(label) * font_size * 0.25)
                y = rect.y1 - margin
            elif position == "bottom-right":
                x = rect.x1 - margin - (len(label) * font_size * 0.5)
                y = rect.y1 - margin
            elif position == "bottom-left":
                x = rect.x0 + margin
                y = rect.y1 - margin
            elif position == "top-center":
                x = (rect.x0 + rect.x1) / 2.0 - (len(label) * font_size * 0.25)
                y = rect.y0 + margin
            elif position == "top-right":
                x = rect.x1 - margin - (len(label) * font_size * 0.5)
                y = rect.y0 + margin
            else:  # 'top-left'
                x = rect.x0 + margin
                y = rect.y0 + margin

            page.insert_text(
                pymupdf.Point(x, y),
                label,
                fontsize=font_size,
                fontname="helv",
                color=(0.3, 0.3, 0.3)
            )

        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        doc.save(output_path, deflate=True)
    finally:
        doc.close()

    return output_path


def get_pdf_metadata(pdf_path: str) -> Dict[str, str]:
    """Retrieve document metadata (title, author, subject, keywords, etc.)."""
    doc = pymupdf.open(pdf_path)
    meta = dict(doc.metadata) if doc.metadata else {}
    doc.close()
    return meta


def set_pdf_metadata(
    pdf_path: str,
    output_path: str,
    metadata: Dict[str, str],
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """Update PDF metadata fields."""
    if progress_callback:
        progress_callback(1, 2, "Reading and updating metadata...")

    doc = pymupdf.open(pdf_path)
    try:
        doc.set_metadata(metadata)
        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        doc.save(output_path, deflate=True)
    finally:
        doc.close()

    if progress_callback:
        progress_callback(2, 2, "Metadata updated successfully!")

    return output_path


def apply_page_annotations(
    pdf_path: str,
    output_path: str,
    annotations_by_page: dict,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """
    Apply visual edits and annotations (text boxes, images, redactions, highlights)
    directly onto the PDF document pages.
    """
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    doc = pymupdf.open(pdf_path)
    total_pages = len(doc)

    try:
        for idx in range(total_pages):
            if progress_callback:
                progress_callback(idx + 1, total_pages, f"Applying edits to page {idx + 1}...")

            page = doc[idx]
            annots = annotations_by_page.get(idx, [])
            
            # First pass: apply all redactions and text replacements so underlying content is physically purged
            redactions = [a for a in annots if a.get("type") == "redaction"]
            for item in redactions:
                rect = pymupdf.Rect(item["x0"], item["y0"], item["x1"], item["y1"])
                color = item.get("color", (0.0, 0.0, 0.0))
                # True forensic redaction: physically purge underlying text & image content from PDF
                page.add_redact_annot(rect, fill=color)
            if redactions:
                page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_PIXELS)

            # Second pass: apply new text, images, highlights, and lines on pristine cleaned page
            for item in annots:
                kind = item.get("type", "text")
                if kind == "text":
                    point = pymupdf.Point(item.get("x", 50), item.get("y", 50))
                    text = item.get("text", "")
                    fontsize = float(item.get("fontsize", 14.0))
                    color = item.get("color", (0.0, 0.0, 0.0))
                    page.insert_text(point, text, fontsize=fontsize, fontname="helv", color=color)

                elif kind == "image":
                    rect = pymupdf.Rect(item["x0"], item["y0"], item["x1"], item["y1"])
                    img_bytes = item.get("image_bytes")
                    if img_bytes:
                        page.insert_image(rect, stream=img_bytes)

                elif kind == "highlight":
                    rect = pymupdf.Rect(item["x0"], item["y0"], item["x1"], item["y1"])
                    color = item.get("color", (1.0, 0.95, 0.2))
                    page.draw_rect(rect, color=color, fill=color, fill_opacity=0.4)

                elif kind == "line":
                    p1 = pymupdf.Point(item["x0"], item["y0"])
                    p2 = pymupdf.Point(item["x1"], item["y1"])
                    color = item.get("color", (0.2, 0.5, 0.9))
                    width = float(item.get("width", 2.0))
                    page.draw_line(p1, p2, color=color, width=width)

        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        doc.save(output_path, deflate=True)
    finally:
        doc.close()

    return output_path


def crop_pdf(
    pdf_path: str,
    output_path: str,
    top: float = 0.0,
    bottom: float = 0.0,
    left: float = 0.0,
    right: float = 0.0,
    pages: str = "all",
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """
    Crop PDF page margins across all or specific pages.
    """
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    from .organizer import parse_page_ranges

    doc = pymupdf.open(pdf_path)
    total_pages = len(doc)

    try:
        if pages == "all":
            target_indices = set(range(total_pages))
        else:
            groups = parse_page_ranges(pages, total_pages)
            target_indices = {idx for g in groups for idx in g}

        for idx, page_idx in enumerate(target_indices):
            if progress_callback:
                progress_callback(idx + 1, len(target_indices), f"Cropping page {page_idx + 1}...")

            page = doc[page_idx]
            r = page.rect
            x0 = min(r.x0 + left, r.x1 - 20)
            y0 = min(r.y0 + top, r.y1 - 20)
            x1 = max(r.x1 - right, x0 + 20)
            y1 = max(r.y1 - bottom, y0 + 20)

            page.set_cropbox(pymupdf.Rect(x0, y0, x1, y1))

        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        doc.save(output_path, deflate=True)
    finally:
        doc.close()

    return output_path


def flatten_pdf(
    pdf_path: str,
    output_path: str,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """
    Flatten PDF annotations, form fields, and widgets into permanent page graphics.
    """
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    if progress_callback:
        progress_callback(1, 4, "Opening document...")

    doc = pymupdf.open(pdf_path)

    try:
        if progress_callback:
            progress_callback(2, 4, "Baking annotations and form widgets into page content...")

        # PyMuPDF doc.bake flattens interactive form fields and annotations
        if hasattr(doc, "bake"):
            doc.bake(annots=True, widgets=True)

        if progress_callback:
            progress_callback(3, 4, "Saving flattened document...")

        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        doc.save(output_path, deflate=True)
    finally:
        doc.close()

    if progress_callback:
        progress_callback(4, 4, "Flatten complete!")

    return output_path


def sign_pdf(
    pdf_path: str,
    output_path: str,
    signature_bytes: bytes,
    page_index: int = 0,
    rect_coords: Tuple[float, float, float, float] = (100, 600, 250, 680),
    date_stamp: Optional[str] = None,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """
    Stamp an image signature and optional date stamp onto a specific PDF page.
    """
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    doc = pymupdf.open(pdf_path)
    try:
        if progress_callback:
            progress_callback(1, 3, "Applying signature stamp...")

        if 0 <= page_index < len(doc):
            page = doc[page_index]
            rect = pymupdf.Rect(*rect_coords)
            page.insert_image(rect, stream=signature_bytes)

            if date_stamp:
                date_point = pymupdf.Point(rect.x0, rect.y1 + 14)
                page.insert_text(date_point, f"Signed on: {date_stamp}", fontsize=9, fontname="helv", color=(0.3, 0.3, 0.3))

        if progress_callback:
            progress_callback(2, 3, "Finalizing signed document...")

        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        doc.save(output_path, deflate=True)
    finally:
        doc.close()

    if progress_callback:
        progress_callback(3, 3, "Signed successfully!")

    return output_path


def compare_pdfs(
    pdf_path1: str,
    pdf_path2: str,
    output_report_path: str,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> str:
    """
    Compare two versions of a PDF document and generate a structured difference audit report.
    """
    import difflib

    if not os.path.exists(pdf_path1):
        raise FileNotFoundError(f"Original file not found: {pdf_path1}")
    if not os.path.exists(pdf_path2):
        raise FileNotFoundError(f"Modified file not found: {pdf_path2}")

    doc1 = pymupdf.open(pdf_path1)
    doc2 = pymupdf.open(pdf_path2)

    total_pages = max(len(doc1), len(doc2))
    report_lines = [
        "=" * 60,
        "FILEHUB PDF COMPARISON & REVISION AUDIT REPORT",
        "=" * 60,
        f"Original Document: {os.path.basename(pdf_path1)} ({len(doc1)} pages)",
        f"Modified Document: {os.path.basename(pdf_path2)} ({len(doc2)} pages)",
        "-" * 60,
        ""
    ]

    try:
        modified_pages = 0
        for idx in range(total_pages):
            if progress_callback:
                progress_callback(idx + 1, total_pages, f"Comparing page {idx + 1} of {total_pages}...")

            t1 = doc1[idx].get_text("text").splitlines() if idx < len(doc1) else ["(Page does not exist)"]
            t2 = doc2[idx].get_text("text").splitlines() if idx < len(doc2) else ["(Page does not exist)"]

            diff = list(difflib.unified_diff(t1, t2, fromfile="Original", tofile="Modified", lineterm=""))
            if diff:
                modified_pages += 1
                report_lines.append(f"PAGE {idx + 1}: CHANGES DETECTED")
                report_lines.append("-" * 30)
                for line in diff:
                    report_lines.append(line)
                report_lines.append("")
            else:
                report_lines.append(f"PAGE {idx + 1}: IDENTICAL")
                report_lines.append("")

        report_lines.append("=" * 60)
        report_lines.append(f"SUMMARY: {modified_pages} of {total_pages} pages contain differences.")
        report_lines.append("=" * 60)

        os.makedirs(os.path.dirname(os.path.abspath(output_report_path)), exist_ok=True)
        with open(output_report_path, "w", encoding="utf-8") as f:
            f.write("\n".join(report_lines))
    finally:
        doc1.close()
        doc2.close()

    return output_report_path


def find_and_replace_text(
    pdf_path: str,
    output_path: str,
    find_text: str,
    replace_text: str,
    case_sensitive: bool = False,
    progress_callback: Optional[Callable[[int, int, str], None]] = None
) -> int:
    """
    Find occurrences of existing text in the PDF and replace them cleanly.
    The original text is physically purged using PDF redaction, and replacement
    text is inserted without any ghosting, overlaying, or double-layering.
    """
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    doc = pymupdf.open(pdf_path)
    total_pages = len(doc)
    total_replacements = 0

    try:
        flags = 0 if case_sensitive else pymupdf.TEXT_DEHYPHENATE
        for idx in range(total_pages):
            if progress_callback:
                progress_callback(idx + 1, total_pages, f"Processing page {idx + 1}...")

            page = doc[idx]
            quads = page.search_for(find_text)
            if quads:
                text_dict = page.get_text("dict")
                spans = [
                    s
                    for b in text_dict.get("blocks", []) if b.get("type") == 0
                    for l in b.get("lines", [])
                    for s in l.get("spans", [])
                ]
                for rect in quads:
                    total_replacements += 1
                    fontname = "helv"
                    fontsize = max(9.0, rect.height * 0.8)
                    text_color = (0.0, 0.0, 0.0)

                    for s in spans:
                        if pymupdf.Rect(s["bbox"]).intersects(rect):
                            fontsize = max(6.0, float(s.get("size", fontsize)))
                            c_int = int(s.get("color", 0))
                            text_color = (
                                ((c_int >> 16) & 255) / 255.0,
                                ((c_int >> 8) & 255) / 255.0,
                                (c_int & 255) / 255.0,
                            )
                            flags = int(s.get("flags", 0))
                            is_bold = bool(flags & 16) or ("bold" in s.get("font", "").lower())
                            is_italic = bool(flags & 2) or ("italic" in s.get("font", "").lower())
                            if is_bold and is_italic:
                                fontname = "hebi"
                            elif is_bold:
                                fontname = "hebo"
                            elif is_italic:
                                fontname = "heit"
                            break

                    page.add_redact_annot(
                        rect,
                        text=replace_text,
                        fontname=fontname,
                        fontsize=fontsize,
                        fill=(1.0, 1.0, 1.0),
                        text_color=text_color,
                    )
                page.apply_redactions(images=0)

        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        doc.save(output_path, deflate=True)
    finally:
        doc.close()

    return total_replacements
