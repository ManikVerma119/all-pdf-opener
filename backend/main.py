import csv, html, io, os, shutil, subprocess, tempfile, urllib.request, zipfile
from pathlib import Path
import pymupdf as fitz
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import Response
from PIL import Image

app = FastAPI()
MAX = 50 * 1024 * 1024
OFFICE = {"word-to-pdf": "docx doc", "word-viewer": "docx doc", "excel-to-pdf": "xlsx xls", "excel-viewer": "xlsx xls",
          "powerpoint-to-pdf": "pptx ppt", "powerpoint-viewer": "pptx ppt", "csv-to-pdf": "csv"}

def soffice(src: Path):
    exe = shutil.which("soffice") or shutil.which("libreoffice")
    for p in (r"C:\Program Files\LibreOffice\program\soffice.exe", "/Applications/LibreOffice.app/Contents/MacOS/soffice"):
        if not exe and os.path.exists(p): exe = p
    if not exe: raise ValueError("This conversion is temporarily unavailable")
    profile = (src.parent / "profile").as_uri()
    subprocess.run([exe, f"-env:UserInstallation={profile}", "--headless", "--convert-to", "pdf", "--outdir", str(src.parent), str(src)],
                   check=True, timeout=120, capture_output=True)
    return src.with_suffix(".pdf").read_bytes()

def pages_of(text, n):
    if not text.strip(): return list(range(n))
    out = []
    for part in text.split(","):
        a, _, b = part.partition("-")
        a, b = int(a), int(b or a)
        if not 1 <= a <= b <= n: raise ValueError(f"Pages must be between 1 and {n}")
        out += range(a - 1, b)
    return out

def process(tool, path: Path, data: bytes, a: str, b: str, extra: bytes | None, tmp: Path, color: str = "#000000", font: str = "helv"):
    """returns (bytes, extension)"""
    if tool in OFFICE: return soffice(path), "pdf"
    if tool == "webp-to-pdf":
        out = io.BytesIO(); Image.open(path).convert("RGB").save(out, "PDF"); return out.getvalue(), "pdf"
    if tool == "html-to-pdf":  # Story never fetches remote resources
        out = io.BytesIO(); w = fitz.DocumentWriter(out)
        story = fitz.Story(data.decode("utf-8", "replace")); box = fitz.paper_rect("a4"); more = 1
        while more:
            dev = w.begin_page(box); more, _ = story.place(box + (40, 40, -40, -40)); story.draw(dev); w.end_page()
        w.close(); return out.getvalue(), "pdf"
    doc = fitz.open(path)
    if tool == "epub-reader": return doc.convert_to_pdf(), "pdf"
    if tool in ("unlock-pdf", "password-management"):
        if doc.needs_pass and not doc.authenticate(a): raise ValueError("Wrong password")
    elif doc.needs_pass: raise ValueError("This PDF is locked. Use Unlock PDF first")
    enc = lambda **k: (doc.tobytes(garbage=3, encryption=fitz.PDF_ENCRYPT_AES_256, **k), "pdf")
    if tool in ("protect-pdf", "password-management"):
        pw = b if tool == "password-management" else a
        if not pw: raise ValueError("Enter a password")
        return enc(user_pw=pw, owner_pw=pw)
    if tool == "pdf-permissions":
        if not a: raise ValueError("Enter an owner password")
        return enc(owner_pw=a, permissions=fitz.PDF_PERM_ACCESSIBILITY)  # no print, copy or edit
    if tool == "unlock-pdf": return doc.tobytes(encryption=fitz.PDF_ENCRYPT_NONE), "pdf"
    if tool.startswith("pdf-to-"):
        kind = tool[7:]; out = io.BytesIO()
        if kind in ("jpg", "png", "webp"):
            with zipfile.ZipFile(out, "w") as z:
                for i, p in enumerate(doc):
                    pix = p.get_pixmap(dpi=150); img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
                    one = io.BytesIO(); img.save(one, "JPEG" if kind == "jpg" else kind.upper()); z.writestr(f"page-{i+1}.{kind}", one.getvalue())
            return out.getvalue(), "zip"
        if kind == "txt": return "\n".join(p.get_text() for p in doc).encode(), "txt"
        if kind == "html":
            body = "".join(f"<pre>{html.escape(p.get_text())}</pre><hr>" for p in doc)
            return f"<!doctype html><meta charset=utf-8>{body}".encode(), "html"
        if kind == "word":
            from pdf2docx import Converter
            target = tmp / "out.docx"; c = Converter(str(path)); c.convert(str(target)); c.close(); return target.read_bytes(), "docx"
        if kind == "powerpoint":
            from pptx import Presentation
            prs = Presentation(); r = doc[0].rect; prs.slide_width, prs.slide_height = int(r.width * 12700), int(r.height * 12700)
            for p in doc:
                slide = prs.slides.add_slide(prs.slide_layouts[6])
                slide.shapes.add_picture(io.BytesIO(p.get_pixmap(dpi=150).tobytes("png")), 0, 0, prs.slide_width, prs.slide_height)
            prs.save(out); return out.getvalue(), "pptx"
        rows = [["" if c is None else c for c in row] for p in doc for t in p.find_tables().tables for row in t.extract()]
        if not rows: raise ValueError("No tables found in this PDF")
        safe = [["'" + c if c[:1] in ("=", "+", "@") else c for c in r] for r in rows]  # block formula injection
        if kind == "csv":
            s = io.StringIO(); csv.writer(s).writerows(safe); return s.getvalue().encode("utf-8-sig"), "csv"
        from openpyxl import Workbook
        wb = Workbook()
        for r in safe: wb.active.append(r)
        wb.save(out); return out.getvalue(), "xlsx"
    if tool == "compress-pdf":
        doc.rewrite_images(dpi_threshold=150, dpi_target=110, quality=70)
        new = doc.tobytes(garbage=4, deflate=True); return (new if len(new) < len(data) else data), "pdf"
    if tool == "crop-pdf":
        m = float(a or 36)
        for p in doc:
            r = p.cropbox
            if not 0 <= m < min(r.width, r.height) / 2: raise ValueError("Margin is too large")
            p.set_cropbox(r + (m, m, -m, -m))
    elif tool == "organize-pages": doc.select(pages_of(a, len(doc)))
    elif tool == "edit-pdf":
        if not a: raise ValueError("Enter the text to replace")
        found = False
        for p in doc:
            hits = p.search_for(a)
            for r in hits: p.add_redact_annot(r, text=b, fontname=font, text_color=tuple(int(color[i:i+2], 16) / 255 for i in (1, 3, 5)), fontsize=max(6, r.height * .7))
            if hits: found = True; p.apply_redactions()
        if not found: raise ValueError("Text not found")
    elif tool == "highlight-pdf":
        hits = [(p, r) for p in doc for r in p.search_for(a)] if a else []
        if not hits: raise ValueError("Text not found")
        for p, r in hits: p.add_highlight_annot(r)
    else:  # add-text, add-comments, add-image, add-signature, sign-pdf
        n = int(a or 1)
        if not 1 <= n <= len(doc): raise ValueError("Page number out of range")
        p = doc[n - 1]; r = p.rect
        if tool in ("add-text", "add-comments"):
            if not b: raise ValueError("Enter the text")
            if tool == "add-text": p.insert_text((50, 60), b, fontsize=14)
            else: p.add_text_annot((50, 50), b)
        else:
            if not extra: raise ValueError("Choose an image")
            box = fitz.Rect(r.width - 220, r.height - 130, r.width - 40, r.height - 40) if "sign" in tool else fitz.Rect(50, 50, r.width - 50, r.height / 2)
            p.insert_image(box, stream=extra)
    return doc.tobytes(garbage=3, deflate=True), "pdf"

SB_URL = "https://pcfdchdbqmgrqyvojyla.supabase.co"
SB_KEY = "sb_publishable_LGh0QUcFNaVnt9zqxL90bQ_s9i1mBnA"
FREE = {"pdf-to-jpg", "pdf-to-png", "pdf-to-txt", "word-viewer", "excel-viewer", "powerpoint-viewer", "epub-reader"}

def has_pro(auth: str) -> bool:
    if not auth.startswith("Bearer "): return False
    req = urllib.request.Request(f"{SB_URL}/rest/v1/rpc/has_pro", data=b"{}",
                                 headers={"apikey": SB_KEY, "Authorization": auth, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=10) as r: return r.read().strip() == b"true"
    except Exception: return False

@app.post("/api/{tool}")
def handle(tool: str, file: UploadFile = File(...), a: str = Form(""), b: str = Form(""), extra: UploadFile | None = File(None), color: str = Form("#000000"), font: str = Form("helv"), authorization: str = Header("")):
    if tool not in FREE and not has_pro(authorization): raise HTTPException(403, "This is a Pro tool. Sign in with a Pro account")
    data = file.file.read(MAX + 1)
    image = extra.file.read(MAX + 1) if extra else None
    if len(data) > MAX or len(image or b"") > MAX: raise HTTPException(413, "File is larger than 50 MB")
    ext = Path(file.filename or "").suffix.lower().lstrip(".")
    allowed = OFFICE.get(tool, {"webp-to-pdf": "webp", "html-to-pdf": "html htm", "epub-reader": "epub"}.get(tool, "pdf"))
    if ext not in allowed.split(): raise HTTPException(400, f"Upload a file of type: {allowed}")
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:  # deleted after each request
        path = Path(d) / f"input.{ext}"; path.write_bytes(data)
        try: out, kind = process(tool, path, data, a, b, image, Path(d), color, font if font in ("helv", "tiro", "cour") else "helv")
        except ValueError as e: raise HTTPException(400, str(e))
        except Exception: raise HTTPException(500, "Could not process this file")
    return Response(out, media_type="application/octet-stream", headers={"Content-Disposition": f'attachment; filename="{tool}.{kind}"'})

from payments import router as payments_router
app.include_router(payments_router)

# In production, serve the built website from the same server
DIST = Path(__file__).resolve().parent.parent / "dist"
if DIST.is_dir():
    from fastapi.responses import FileResponse
    @app.get("/{path:path}")
    def web(path: str):
        if path.startswith("api/"): raise HTTPException(404)
        target = (DIST / path).resolve()
        ok = target.is_relative_to(DIST) and target.is_file()
        return FileResponse(target if ok else DIST / "index.html")
