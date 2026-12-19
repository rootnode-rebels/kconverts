export const CATEGORIES = [
  { id: "all", label: "All Tools", icon: "LayoutGrid" },
  { id: "Organize", label: "Organize", icon: "Layers" },
  { id: "Convert", label: "Convert", icon: "RefreshCw" },
  { id: "Optimize", label: "Optimize", icon: "Zap" },
  { id: "Edit", label: "Edit", icon: "PenTool" },
  { id: "Security", label: "Security", icon: "Shield" },
];

export const TOOLS = [
  // Organize (8)
  { id: "merge", title: "Merge PDF", desc: "Combine multiple PDFs into one unified document in any order.", icon: "Combine", category: "Organize", multi: true, accept: ["pdf"], fields: [] },
  { id: "split", title: "Split PDF", desc: "Extract separate pages or custom page ranges into individual files.", icon: "Scissors", category: "Organize", multi: true, accept: ["pdf"], fields: [{ name: "split_type", label: "Split Mode", type: "select", options: ["all", "ranges", "fixed"], default: "all" }, { name: "page_ranges", label: "Page Ranges (e.g. 1-3, 5)", type: "text", default: "" }] },
  { id: "organize", title: "Organize Pages", desc: "Reorder, delete, or rotate specific pages cleanly.", icon: "ArrowUpDown", category: "Organize", multi: true, accept: ["pdf"], fields: [{ name: "pages", label: "Page Order (e.g. 1, 3, 2)", type: "text", default: "1" }] },
  { id: "rotate", title: "Rotate PDF", desc: "Rotate all or specific pages of your document permanently.", icon: "RotateCw", category: "Organize", multi: true, accept: ["pdf"], fields: [{ name: "rotation", label: "Rotation Angle", type: "select", options: ["90", "180", "270"], default: "90" }, { name: "pages", label: "Pages", type: "text", default: "all" }] },
  { id: "crop", title: "Crop PDF", desc: "Trim document margins and adjust visible page boundaries.", icon: "Crop", category: "Organize", multi: true, accept: ["pdf"], fields: [{ name: "top", label: "Top (pt)", type: "number", default: 20 }, { name: "bottom", label: "Bottom (pt)", type: "number", default: 20 }, { name: "left", label: "Left (pt)", type: "number", default: 20 }, { name: "right", label: "Right (pt)", type: "number", default: 20 }] },
  { id: "remove_pages", title: "Remove Pages", desc: "Quickly delete specific pages or ranges from a document.", icon: "Trash2", category: "Organize", multi: true, accept: ["pdf"], fields: [{ name: "pages", label: "Pages to Remove (e.g. 2, 4-5)", type: "text", default: "1" }] },
  { id: "extract_pages", title: "Extract Pages", desc: "Extract chosen pages into a new consolidated document.", icon: "FileOutput", category: "Organize", multi: true, accept: ["pdf"], fields: [{ name: "pages", label: "Pages to Extract (e.g. 1, 3)", type: "text", default: "1" }] },
  { id: "nup", title: "N-Up & Booklet", desc: "Tile 2 or 4 pages per sheet for handouts, notes, and booklets.", icon: "Grid2x2", category: "Organize", multi: true, accept: ["pdf"], fields: [{ name: "pages_per_sheet", label: "Pages Per Sheet", type: "select", options: ["2", "4"], default: "2" }] },

  // Convert (10)
  { id: "pdf_to_word", title: "PDF to Word", desc: "Convert PDF documents to editable Microsoft Word (.docx) files.", icon: "FileText", category: "Convert", multi: true, accept: ["pdf"], fields: [] },
  { id: "word_to_pdf", title: "Word to PDF", desc: "Convert DOCX files directly to clean, standard PDF documents.", icon: "FilePlus2", category: "Convert", multi: true, accept: ["docx"], fields: [] },
  { id: "pdf_to_excel", title: "PDF to Excel", desc: "Extract financial tables and data directly into Excel (.xlsx).", icon: "Table", category: "Convert", multi: true, accept: ["pdf"], fields: [] },
  { id: "excel_to_pdf", title: "Excel to PDF", desc: "Convert Excel (.xlsx, .xls) workbooks into formatted PDFs.", icon: "FileSpreadsheet", category: "Convert", multi: true, accept: ["xlsx", "xls"], fields: [] },
  { id: "pdf_to_pptx", title: "PDF to PowerPoint", desc: "Convert PDF documents into Microsoft PowerPoint (.pptx) slides.", icon: "Presentation", category: "Convert", multi: true, accept: ["pdf"], fields: [{ name: "dpi", label: "Slide DPI", type: "number", default: 150 }] },
  { id: "pptx_to_pdf", title: "PowerPoint to PDF", desc: "Convert PowerPoint (.pptx, .ppt) decks into standard PDFs.", icon: "MonitorPlay", category: "Convert", multi: true, accept: ["pptx", "ppt"], fields: [] },
  { id: "pdf_to_images", title: "PDF to Images", desc: "Render pages into high-res PNG/JPEG or extract raw photos.", icon: "Image", category: "Convert", multi: true, accept: ["pdf"], fields: [{ name: "mode", label: "Mode", type: "select", options: ["render", "extract"], default: "render" }, { name: "format", label: "Format", type: "select", options: ["PNG", "JPEG"], default: "PNG" }, { name: "dpi", label: "DPI", type: "number", default: 150 }] },
  { id: "images_to_pdf", title: "Images to PDF", desc: "Combine multiple PNG/JPG images into a single PDF.", icon: "Images", category: "Convert", multi: true, accept: ["png", "jpg", "jpeg"], fields: [{ name: "page_size", label: "Page Size", type: "select", options: ["fit", "a4", "letter"], default: "a4" }] },
  { id: "ocr", title: "OCR & Extract Text", desc: "Extract plain text or run offline OCR on scanned PDFs.", icon: "ScanText", category: "Convert", multi: true, accept: ["pdf"], fields: [{ name: "mode", label: "Extraction Mode", type: "select", options: ["text", "ocr"], default: "text" }] },
  { id: "searchable_pdf", title: "Searchable PDF", desc: "Embed an invisible OCR text layer into scanned PDFs.", icon: "SearchCheck", category: "Convert", multi: true, accept: ["pdf"], fields: [] },

  // Optimize (6)
  { id: "compress", title: "Compress PDF", desc: "Reduce PDF file size while keeping maximal visual quality.", icon: "Minimize2", category: "Optimize", multi: true, accept: ["pdf"], fields: [{ name: "level", label: "Compression Level", type: "select", options: ["recommended", "extreme", "low"], default: "recommended" }] },
  { id: "repair", title: "Repair PDF", desc: "Recover corrupt, unreadable, or malformed PDF documents locally.", icon: "Wrench", category: "Optimize", multi: true, accept: ["pdf"], fields: [] },
  { id: "flatten", title: "Flatten PDF", desc: "Bake interactive form fields and annotations into static graphics.", icon: "Layers2", category: "Optimize", multi: true, accept: ["pdf"], fields: [] },
  { id: "grayscale", title: "Grayscale PDF", desc: "Convert color documents into crisp monochrome to save ink.", icon: "Contrast", category: "Optimize", multi: true, accept: ["pdf"], fields: [{ name: "dpi", label: "Render DPI", type: "number", default: 150 }] },
  { id: "invert", title: "Invert Colors", desc: "Invert color spectrum for dark mode night reading.", icon: "MoonStar", category: "Optimize", multi: true, accept: ["pdf"], fields: [{ name: "dpi", label: "Render DPI", type: "number", default: 150 }] },
  { id: "pdfa", title: "PDF to PDF/A", desc: "Standardize documents for ISO-compliant long-term archiving.", icon: "Archive", category: "Optimize", multi: true, accept: ["pdf"], fields: [] },

  // Edit (6)
  { id: "edit_pdf", title: "Edit PDF", desc: "Cleanly find & replace text with physical redaction (no ghosting).", icon: "SquarePen", category: "Edit", multi: true, accept: ["pdf"], fields: [{ name: "find_text", label: "Find Text", type: "text", default: "" }, { name: "replace_text", label: "Replace With", type: "text", default: "" }] },
  { id: "sign", title: "Sign PDF", desc: "Apply signature stamp with verifiable date stamping.", icon: "Signature", category: "Edit", multi: true, accept: ["pdf"], fields: [{ name: "page_index", label: "Page Index (0-based)", type: "number", default: 0 }, { name: "date_stamp", label: "Date Stamp", type: "text", default: "2026-12-09" }] },
  { id: "watermark", title: "Watermark", desc: "Stamp custom text watermarks across every page.", icon: "Droplets", category: "Edit", multi: true, accept: ["pdf"], fields: [{ name: "text", label: "Watermark Text", type: "text", default: "CONFIDENTIAL" }, { name: "font_size", label: "Font Size", type: "number", default: 46 }, { name: "opacity", label: "Opacity (0.1 - 1.0)", type: "number", default: 0.25 }, { name: "rotation", label: "Rotation (deg)", type: "number", default: 45 }, { name: "color", label: "Color", type: "color", default: "#808080" }] },
  { id: "page_numbers", title: "Page Numbers", desc: "Add custom page numbers with selectable positions.", icon: "Hash", category: "Edit", multi: true, accept: ["pdf"], fields: [{ name: "format", label: "Format", type: "text", default: "Page {page} of {total}" }, { name: "position", label: "Position", type: "select", options: ["bottom-center", "bottom-right", "bottom-left", "top-center", "top-right"], default: "bottom-center" }] },
  { id: "metadata", title: "PDF Metadata", desc: "Edit document title, author, subject, and keywords.", icon: "Tags", category: "Edit", multi: true, accept: ["pdf"], fields: [{ name: "title", label: "Title", type: "text", default: "" }, { name: "author", label: "Author", type: "text", default: "" }, { name: "subject", label: "Subject", type: "text", default: "" }] },
  { id: "compare", title: "Compare PDFs", desc: "Compare two PDF versions and generate a revision diff report.", icon: "GitCompareArrows", category: "Edit", multi: true, accept: ["pdf"], fields: [] },

  // Security (2)
  { id: "protect", title: "Protect PDF", desc: "Encrypt PDFs with AES-256 standard password protection.", icon: "Lock", category: "Security", multi: true, accept: ["pdf"], fields: [{ name: "password", label: "Password", type: "password", default: "" }] },
  { id: "unlock", title: "Unlock PDF", desc: "Remove password restrictions from encrypted PDFs.", icon: "Unlock", category: "Security", multi: true, accept: ["pdf"], fields: [{ name: "password", label: "Current Password", type: "password", default: "" }] },
];
