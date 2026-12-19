import base64
import json
import os
import sys
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Dict

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from src.engine.organizer import (
    merge_pdfs, split_pdf, rotate_pdf, organize_pages,
    get_pdf_page_count, render_page_thumbnail, remove_pages, extract_pages, nup_pdf
)
from src.engine.converter import (
    pdf_to_docx, docx_to_pdf, pdf_to_excel, excel_to_pdf,
    pdf_to_pptx, pptx_to_pdf, pdf_to_images, images_to_pdf,
    pdf_to_text, extract_images_from_pdf
)
from src.engine.optimizer import (
    compress_pdf, repair_pdf, pdf_to_grayscale,
    invert_pdf_colors, pdf_to_pdfa
)
from src.engine.security import protect_pdf, unlock_pdf, is_pdf_encrypted
from src.engine.editor import (
    add_watermark, add_page_numbers, get_pdf_metadata,
    set_pdf_metadata, apply_page_annotations, crop_pdf,
    flatten_pdf, sign_pdf, compare_pdfs, find_and_replace_text
)
from src.engine.ocr import extract_ocr_text, make_searchable_pdf


def _default_output_path(input_path: str, suffix: str, ext: str = ".pdf") -> str:
    base, _ = os.path.splitext(input_path)
    return f"{base}_{suffix}{ext}"


def execute_tool(tool_id: str, params: Dict[str, Any]) -> Dict[str, Any]:
    files = params.get("files", [])
    primary = files[0] if files else params.get("file", "")
    output_path = params.get("output_path", "")

    if tool_id == "merge":
        out = output_path or _default_output_path(primary, "merged", ".pdf")
        merge_pdfs(files, out)
        return {"output": out, "message": f"Merged {len(files)} PDFs into {os.path.basename(out)}"}

    if tool_id == "split":
        out_dir = output_path or os.path.join(os.path.dirname(primary), f"{os.path.splitext(os.path.basename(primary))[0]}_split")
        res = split_pdf(primary, out_dir, split_type=params.get("split_type", "all"), page_ranges=params.get("page_ranges", ""), fixed_size=int(params.get("fixed_size", 1)))
        return {"output": out_dir, "files": res, "message": f"Split into {len(res)} PDFs in {os.path.basename(out_dir)}"}

    if tool_id == "rotate":
        out = output_path or _default_output_path(primary, "rotated", ".pdf")
        rotate_pdf(primary, out, rotation=int(params.get("rotation", 90)), pages=params.get("pages", "all"))
        return {"output": out, "message": f"Rotated PDF saved to {os.path.basename(out)}"}

    if tool_id == "organize":
        out = output_path or _default_output_path(primary, "organized", ".pdf")
        raw_ops = params.get("page_ops", [])
        if raw_ops:
            page_ops = [(int(p[0]), int(p[1])) for p in raw_ops]
        else:
            pages_str = str(params.get("pages", "1"))
            page_ops = [(int(x.strip()) - 1, 0) for x in pages_str.split(",") if x.strip().isdigit()]
        organize_pages(primary, out, page_ops)
        return {"output": out, "message": f"Organized PDF saved to {os.path.basename(out)}"}

    if tool_id == "crop":
        out = output_path or _default_output_path(primary, "cropped", ".pdf")
        crop_pdf(primary, out, top=float(params.get("top", 20)), bottom=float(params.get("bottom", 20)), left=float(params.get("left", 20)), right=float(params.get("right", 20)), pages=params.get("pages", "all"))
        return {"output": out, "message": f"Cropped PDF saved to {os.path.basename(out)}"}

    if tool_id == "remove_pages":
        out = output_path or _default_output_path(primary, "removed", ".pdf")
        remove_pages(primary, out, params.get("pages", "1"))
        return {"output": out, "message": f"Removed pages and saved to {os.path.basename(out)}"}

    if tool_id == "extract_pages":
        out = output_path or _default_output_path(primary, "extracted", ".pdf")
        extract_pages(primary, out, params.get("pages", "1"))
        return {"output": out, "message": f"Extracted pages to {os.path.basename(out)}"}

    if tool_id == "nup":
        out = output_path or _default_output_path(primary, f"{params.get('pages_per_sheet', 2)}up", ".pdf")
        nup_pdf(primary, out, pages_per_sheet=int(params.get("pages_per_sheet", 2)))
        return {"output": out, "message": f"Created N-Up layout at {os.path.basename(out)}"}

    if tool_id == "pdf_to_word":
        out = output_path or _default_output_path(primary, "converted", ".docx")
        pdf_to_docx(primary, out)
        return {"output": out, "message": f"Converted to Word: {os.path.basename(out)}"}

    if tool_id == "word_to_pdf":
        out = output_path or _default_output_path(primary, "from_word", ".pdf")
        docx_to_pdf(primary, out)
        return {"output": out, "message": f"Converted Word to PDF: {os.path.basename(out)}"}

    if tool_id == "pdf_to_excel":
        out = output_path or _default_output_path(primary, "tables", ".xlsx")
        pdf_to_excel(primary, out)
        return {"output": out, "message": f"Extracted tables to Excel: {os.path.basename(out)}"}

    if tool_id == "excel_to_pdf":
        out = output_path or _default_output_path(primary, "from_excel", ".pdf")
        excel_to_pdf(primary, out)
        return {"output": out, "message": f"Converted Excel to PDF: {os.path.basename(out)}"}

    if tool_id == "pdf_to_pptx":
        out = output_path or _default_output_path(primary, "slides", ".pptx")
        pdf_to_pptx(primary, out, dpi=int(params.get("dpi", 150)))
        return {"output": out, "message": f"Converted to PowerPoint: {os.path.basename(out)}"}

    if tool_id == "pptx_to_pdf":
        out = output_path or _default_output_path(primary, "from_pptx", ".pdf")
        pptx_to_pdf(primary, out)
        return {"output": out, "message": f"Converted PowerPoint to PDF: {os.path.basename(out)}"}

    if tool_id == "pdf_to_images":
        out_dir = output_path or os.path.join(os.path.dirname(primary), f"{os.path.splitext(os.path.basename(primary))[0]}_images")
        mode = params.get("mode", "render")
        if mode == "extract":
            res = extract_images_from_pdf(primary, out_dir)
        else:
            res = pdf_to_images(primary, out_dir, image_format=params.get("format", "PNG"), dpi=int(params.get("dpi", 150)))
        return {"output": out_dir, "files": res, "message": f"Saved {len(res)} images to {os.path.basename(out_dir)}"}

    if tool_id == "images_to_pdf":
        out = output_path or _default_output_path(primary, "images", ".pdf")
        images_to_pdf(files, out, page_size=params.get("page_size", "fit"), orientation=params.get("orientation", "auto"), margin=int(params.get("margin", 0)))
        return {"output": out, "message": f"Combined {len(files)} images into {os.path.basename(out)}"}

    if tool_id == "ocr":
        mode = params.get("mode", "text")
        if mode == "ocr":
            out = output_path or _default_output_path(primary, "ocr", ".txt")
            extract_ocr_text(primary, out)
        else:
            out = output_path or _default_output_path(primary, "text", ".txt")
            pdf_to_text(primary, out)
        return {"output": out, "message": f"Extracted text to {os.path.basename(out)}"}

    if tool_id == "searchable_pdf":
        out = output_path or _default_output_path(primary, "searchable", ".pdf")
        make_searchable_pdf(primary, out)
        return {"output": out, "message": f"Created searchable PDF: {os.path.basename(out)}"}

    if tool_id == "compress":
        out = output_path or _default_output_path(primary, "compressed", ".pdf")
        compress_pdf(primary, out, level=params.get("level", "recommended"))
        return {"output": out, "message": f"Compressed PDF saved to {os.path.basename(out)}"}

    if tool_id == "repair":
        out = output_path or _default_output_path(primary, "repaired", ".pdf")
        repair_pdf(primary, out)
        return {"output": out, "message": f"Repaired PDF saved to {os.path.basename(out)}"}

    if tool_id == "flatten":
        out = output_path or _default_output_path(primary, "flattened", ".pdf")
        flatten_pdf(primary, out)
        return {"output": out, "message": f"Flattened PDF saved to {os.path.basename(out)}"}

    if tool_id == "grayscale":
        out = output_path or _default_output_path(primary, "grayscale", ".pdf")
        pdf_to_grayscale(primary, out, dpi=int(params.get("dpi", 150)))
        return {"output": out, "message": f"Grayscale PDF saved to {os.path.basename(out)}"}

    if tool_id == "invert":
        out = output_path or _default_output_path(primary, "inverted", ".pdf")
        invert_pdf_colors(primary, out, dpi=int(params.get("dpi", 150)))
        return {"output": out, "message": f"Inverted dark-mode PDF saved to {os.path.basename(out)}"}

    if tool_id == "pdfa":
        out = output_path or _default_output_path(primary, "pdfa", ".pdf")
        pdf_to_pdfa(primary, out)
        return {"output": out, "message": f"Archival PDF/A saved to {os.path.basename(out)}"}

    if tool_id == "watermark":
        out = output_path or _default_output_path(primary, "watermarked", ".pdf")
        raw_color = str(params.get("color", "#808080")).lstrip("#")
        rgb_color = (0.5, 0.5, 0.5)
        if len(raw_color) == 6:
            try:
                rgb_color = tuple(int(raw_color[i:i+2], 16) / 255.0 for i in (0, 2, 4))
            except ValueError:
                pass
        add_watermark(
            primary,
            out,
            text=params.get("text", "CONFIDENTIAL"),
            font_size=float(params.get("font_size", 46)),
            opacity=float(params.get("opacity", 0.25)),
            rotation=float(params.get("rotation", 45)),
            color=rgb_color,
        )
        return {"output": out, "message": f"Watermarked PDF saved to {os.path.basename(out)}"}

    if tool_id == "page_numbers":
        out = output_path or _default_output_path(primary, "numbered", ".pdf")
        add_page_numbers(primary, out, format_pattern=params.get("format", "Page {page} of {total}"), position=params.get("position", "bottom-center"), start_number=int(params.get("start_number", 1)))
        return {"output": out, "message": f"Numbered PDF saved to {os.path.basename(out)}"}

    if tool_id == "metadata":
        if params.get("action") == "read":
            return {"metadata": get_pdf_metadata(primary)}
        out = output_path or _default_output_path(primary, "metadata", ".pdf")
        set_pdf_metadata(primary, out, params.get("metadata", {}))
        return {"output": out, "message": f"Updated metadata in {os.path.basename(out)}"}

    if tool_id == "edit_pdf":
        out = output_path or _default_output_path(primary, "edited", ".pdf")
        if params.get("find_text"):
            count = find_and_replace_text(primary, out, params["find_text"], params.get("replace_text", ""))
            return {"output": out, "count": count, "message": f"Replaced {count} occurrence(s) cleanly in {os.path.basename(out)}"}
        raw_annots = params.get("annotations", {})
        annots = {int(k): v for k, v in raw_annots.items()}
        apply_page_annotations(primary, out, annots)
        return {"output": out, "message": f"Applied edits to {os.path.basename(out)}"}

    if tool_id == "sign":
        out = output_path or _default_output_path(primary, "signed", ".pdf")
        sig_b64 = params.get("signature_base64", "")
        if sig_b64:
            if "," in sig_b64:
                sig_b64 = sig_b64.split(",", 1)[1]
            sig_bytes = base64.b64decode(sig_b64)
        else:
            import io
            from PIL import Image, ImageDraw
            im = Image.new("RGBA", (220, 60), (255, 255, 255, 0))
            draw = ImageDraw.Draw(im)
            draw.text((10, 15), "Approved & Signed", fill=(20, 20, 120, 255))
            draw.line([(10, 42), (200, 42)], fill=(20, 20, 120, 255), width=2)
            buf = io.BytesIO()
            im.save(buf, format="PNG")
            sig_bytes = buf.getvalue()
        rect = tuple(float(x) for x in params.get("rect", [100, 600, 260, 660]))
        sign_pdf(primary, out, sig_bytes, page_index=int(params.get("page_index", 0)), rect_coords=rect, date_stamp=params.get("date_stamp"))
        return {"output": out, "message": f"Signed PDF saved to {os.path.basename(out)}"}

    if tool_id == "compare":
        out = output_path or _default_output_path(primary, "diff_report", ".txt")
        compare_pdfs(files[0], files[1], out)
        return {"output": out, "message": f"Diff report saved to {os.path.basename(out)}"}

    if tool_id == "protect":
        out = output_path or _default_output_path(primary, "protected", ".pdf")
        protect_pdf(primary, out, user_password=params.get("password", ""), owner_password=params.get("owner_password") or None)
        return {"output": out, "message": f"AES-256 encrypted PDF saved to {os.path.basename(out)}"}

    if tool_id == "unlock":
        out = output_path or _default_output_path(primary, "unlocked", ".pdf")
        unlock_pdf(primary, out, password=params.get("password", ""))
        return {"output": out, "message": f"Decrypted PDF saved to {os.path.basename(out)}"}

    raise ValueError(f"Unknown tool_id: {tool_id}")


class EngineRequestHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass  # Keep stdout clean

    def _send_json(self, status: int, payload: Dict[str, Any]):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_json(200, {"ok": True})

    def do_GET(self):
        if self.path == "/api/health":
            self._send_json(200, {"status": "ok", "offline": True})
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", 0))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            data = json.loads(raw.decode("utf-8"))

            if self.path == "/api/file/preview":
                path = data.get("path", "")
                if not path or not os.path.exists(path):
                    self._send_json(404, {"ok": False, "error": "File not found"})
                    return
                ext = os.path.splitext(path)[1].lower()
                if ext in (".png", ".jpg", ".jpeg", ".webp", ".gif"):
                    with open(path, "rb") as f:
                        b64 = base64.b64encode(f.read()).decode("ascii")
                    mime = "image/png" if ext == ".png" else "image/jpeg"
                    self._send_json(200, {"ok": True, "kind": "image", "data": f"data:{mime};base64,{b64}"})
                    return
                if ext in (".txt", ".md", ".csv", ".log"):
                    with open(path, "r", encoding="utf-8", errors="replace") as f:
                        txt = f.read(200_000)
                    self._send_json(200, {"ok": True, "kind": "text", "data": txt})
                    return
                self._send_json(200, {"ok": True, "kind": "external", "ext": ext})
                return

            if self.path == "/api/open":
                target = data.get("path", "")
                if target and os.path.exists(target):
                    os.startfile(target)
                    self._send_json(200, {"ok": True})
                else:
                    self._send_json(404, {"ok": False, "error": "Path not found"})
                return

            if self.path == "/api/pdf/info":
                path = data.get("path", "")
                pages = get_pdf_page_count(path)
                meta = get_pdf_metadata(path)
                encrypted = is_pdf_encrypted(path)
                self._send_json(200, {"pages": pages, "metadata": meta, "encrypted": encrypted})
                return

            if self.path == "/api/pdf/preview":
                path = data.get("path", "")
                page_idx = int(data.get("page_index", 0))
                dpi = int(data.get("dpi", 110))
                png = render_page_thumbnail(path, page_idx, dpi=dpi)
                b64 = base64.b64encode(png).decode("ascii")
                self._send_json(200, {"image": f"data:image/png;base64,{b64}"})
                return

            if self.path.startswith("/api/run/"):
                tool_id = self.path.split("/api/run/", 1)[1]
                res = execute_tool(tool_id, data)
                self._send_json(200, {"ok": True, **res})
                return

            self._send_json(404, {"error": "Unknown endpoint"})
        except Exception as exc:
            traceback.print_exc()
            self._send_json(500, {"ok": False, "error": str(exc)})


def main():
    port = int(os.environ.get("FILEHUB_PORT", "8765"))
    server = ThreadingHTTPServer(("127.0.0.1", port), EngineRequestHandler)
    print(f"FileHub Python Engine listening on http://127.0.0.1:{port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
