import React, { useState, useEffect, useMemo, useRef } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import {
  Search, ArrowLeft, Upload, CheckCircle2, AlertCircle, Sun, Moon, Sparkles, Lock,
  Settings, FolderOpen, FileStack, History, Eye, X, ChevronLeft, ChevronRight, ArrowUp, ArrowDown, GripVertical, PanelLeftClose, PanelLeftOpen, LayoutGrid, Layers, RefreshCw, Zap, PenTool, Shield,
  Combine, Scissors, ArrowUpDown, RotateCw, Crop, Trash2, FileOutput, Grid2x2,
  FileText, FilePlus2, Table, FileSpreadsheet, Presentation, MonitorPlay, Image, Images,
  ScanText, SearchCheck, Minimize2, Wrench, Layers2, Contrast, MoonStar, Archive,
  SquarePen, Signature, Droplets, Hash, Tags, GitCompareArrows, Unlock
} from "lucide-react";
import { CATEGORIES, TOOLS } from "./toolsRegistry";

const API_BASE = "http://127.0.0.1:8765";

const ICON_MAP = {
  LayoutGrid, Layers, RefreshCw, Zap, PenTool, Shield,
  Combine, Scissors, ArrowUpDown, RotateCw, Crop, Trash2, FileOutput, Grid2x2,
  FileText, FilePlus2, Table, FileSpreadsheet, Presentation, MonitorPlay, Image, Images,
  ScanText, SearchCheck, Minimize2, Wrench, Layers2, Contrast, MoonStar, Archive,
  SquarePen, Signature, Droplets, Hash, Tags, GitCompareArrows, Lock, Unlock
};

function KConvertsLogo({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="kconverts logo">
      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.9" />
      <path d="M8.5 7.5V16.5M8.5 12L14.5 7.5M10.8 10.5L15.5 16.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ToolIcon({ name, className = "w-5 h-5" }) {
  const Icon = ICON_MAP[name] || FileText;
  return <Icon className={className} strokeWidth={1.85} />;
}

const ACCENT_THEMES = {
  indigo: { label: "Indigo", swatch: "#6366f1", bg: "bg-indigo-600 hover:bg-indigo-500 text-white", soft: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30", softLight: "bg-indigo-50 text-indigo-700 border-indigo-200", ring: "focus:border-indigo-500" },
  emerald: { label: "Emerald", swatch: "#10b981", bg: "bg-emerald-600 hover:bg-emerald-500 text-white", soft: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", softLight: "bg-emerald-50 text-emerald-700 border-emerald-200", ring: "focus:border-emerald-500" },
  rose: { label: "Rose", swatch: "#f43f5e", bg: "bg-rose-600 hover:bg-rose-500 text-white", soft: "bg-rose-500/15 text-rose-400 border-rose-500/30", softLight: "bg-rose-50 text-rose-700 border-rose-200", ring: "focus:border-rose-500" },
  amber: { label: "Amber", swatch: "#f59e0b", bg: "bg-amber-500 hover:bg-amber-400 text-black", soft: "bg-amber-500/15 text-amber-400 border-amber-500/30", softLight: "bg-amber-50 text-amber-700 border-amber-200", ring: "focus:border-amber-500" },
  cyan: { label: "Cyan", swatch: "#06b6d4", bg: "bg-cyan-600 hover:bg-cyan-500 text-white", soft: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30", softLight: "bg-cyan-50 text-cyan-700 border-cyan-200", ring: "focus:border-cyan-500" },
};

const TRANSLATIONS = {
  en: {
    heroTitle: "Every tool you need to work with files in one place",
    heroSub: "Select a tool below to process, convert, or edit your documents completely offline.",
    searchPlaceholder: "Search all 32 tools (Ctrl+K)...",
    settingsTitle: "Settings",
    activityTitle: "Activity & Conversions",
    backToAll: "Back to All Tools",
  },
  hi: {
    heroTitle: "फ़ाइलों के साथ काम करने के लिए हर टूल एक जगह",
    heroSub: "अपने दस्तावेज़ों को पूरी तरह ऑफ़लाइन प्रोसेस, कन्वर्ट या एडिट करने के लिए नीचे एक टूल चुनें।",
    searchPlaceholder: "सभी 32 टूल खोजें (Ctrl+K)...",
    settingsTitle: "सेटिंग्स",
    activityTitle: "गतिविधि और रूपांतरण",
    backToAll: "सभी टूल्स पर वापस जाएं",
  },
  es: {
    heroTitle: "Todas las herramientas para trabajar con archivos en un solo lugar",
    heroSub: "Selecciona una herramienta para procesar, convertir o editar tus documentos sin conexión.",
    searchPlaceholder: "Buscar las 32 herramientas (Ctrl+K)...",
    settingsTitle: "Configuración",
    activityTitle: "Actividad y Conversiones",
    backToAll: "Volver a todas las herramientas",
  },
  fr: {
    heroTitle: "Tous les outils pour travailler avec vos fichiers au même endroit",
    heroSub: "Sélectionnez un outil ci-dessous pour traiter, convertir ou modifier vos documents hors ligne.",
    searchPlaceholder: "Rechercher les 32 outils (Ctrl+K)...",
    settingsTitle: "Paramètres",
    activityTitle: "Activité et Conversions",
    backToAll: "Retour aux outils",
  },
  de: {
    heroTitle: "Alle Werkzeuge für Ihre Dateien an einem Ort",
    heroSub: "Wählen Sie ein Tool aus, um Ihre Dokumente vollständig offline zu bearbeiten oder zu konvertieren.",
    searchPlaceholder: "Alle 32 Tools durchsuchen (Ctrl+K)...",
    settingsTitle: "Einstellungen",
    activityTitle: "Aktivität & Konvertierungen",
    backToAll: "Zurück zu allen Tools",
  },
};

const DEFAULT_SETTINGS = {
  outputMode: "same", // "same" | "custom"
  customOutputDir: "",
  defaultDpi: 150,
  defaultCompression: "recommended",
  darkMode: true,
  accentColor: "indigo",
  language: "en",
  autoOpenOutput: false,
  compactCards: false,
};

export default function App() {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem("filehub_settings");
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [activeCategory, setActiveCategory] = useState("all");
  const [sortBy, setSortBy] = useState("default"); // "default" | "az" | "za" | "category"
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTool, setSelectedTool] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [kconvertsMenuOpen, setKconvertsMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const isCollapsed = sidebarCollapsed && !sidebarHovered;
  const [sidebarExpandedReady, setSidebarExpandedReady] = useState(true);

  useEffect(() => {
    if (isCollapsed) {
      setSidebarExpandedReady(false);
      return;
    }
    const timer = setTimeout(() => setSidebarExpandedReady(true), 160);
    return () => clearTimeout(timer);
  }, [isCollapsed]);
  const [hubTab, setHubTab] = useState("settings"); // "settings" | "local_data" | "about" | "privacy" | "developer"
  const [showHistory, setShowHistory] = useState(false);
  const [openTabs, setOpenTabs] = useState([]); // [{ id, path, name, kind, pageIndex, totalPages, data, loading }]
  const [activeTabId, setActiveTabId] = useState(null);
  const [showReviewBanner, setShowReviewBanner] = useState(() => {
    try {
      const reviewed = localStorage.getItem("kconverts_reviewed");
      if (reviewed) return false;
      let firstRun = localStorage.getItem("kconverts_first_run");
      if (!firstRun) {
        firstRun = String(Date.now());
        localStorage.setItem("kconverts_first_run", firstRun);
        return false;
      }
      const daysUsed = (Date.now() - Number(firstRun)) / (1000 * 60 * 60 * 24);
      const dismissed5 = localStorage.getItem("kconverts_review_dismissed_5");
      const dismissed30 = localStorage.getItem("kconverts_review_dismissed_30");
      if (daysUsed >= 30 && !dismissed30) return true;
      if (daysUsed >= 5 && !dismissed5) return true;
      return false;
    } catch {
      return false;
    }
  });
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem("filehub_history");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [dragIdx, setDragIdx] = useState(null);
  const [fieldValues, setFieldValues] = useState({});
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [engineOnline, setEngineOnline] = useState(false);
  const [previewState, setPreviewState] = useState(null); // { path, pageIndex, totalPages, image, loading }
  const searchRef = useRef(null);

  const darkMode = settings.darkMode;
  const accent = ACCENT_THEMES[settings.accentColor] || ACCENT_THEMES.indigo;
  const t = TRANSLATIONS[settings.language] || TRANSLATIONS.en;

  useEffect(() => {
    try {
      localStorage.setItem("filehub_settings", JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem("filehub_history", JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/health`);
        if (res.ok) setEngineOnline(true);
      } catch {
        setEngineOnline(false);
      }
    };
    checkHealth();
    const timer = setInterval(checkHealth, 3000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "k" || e.key.toLowerCase() === "f")) {
        e.preventDefault();
        setSelectedTool(null);
        setShowSettings(false);
        setTimeout(() => searchRef.current?.focus(), 20);
      } else if (e.key === "Escape") {
        if (showSettings) setShowSettings(false);
        else if (selectedTool) setSelectedTool(null);
        else setSearchQuery("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedTool, showSettings]);

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = TOOLS.filter((t) => {
      const catOk = activeCategory === "all" || t.category === activeCategory;
      const qOk = !q || t.title.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
    if (sortBy === "az") return [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sortBy === "za") return [...list].sort((a, b) => b.title.localeCompare(a.title));
    if (sortBy === "category") return [...list].sort((a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title));
    return list;
  }, [activeCategory, searchQuery, sortBy]);

  const openTool = (tool) => {
    setShowSettings(false);
    setShowHistory(false);
    setSelectedTool(tool);
    setSelectedFiles([]);
    setResult(null);
    setError(null);
    const defaults = {};
    tool.fields.forEach((f) => {
      if (f.name === "dpi") defaults[f.name] = settings.defaultDpi;
      else if (f.name === "level") defaults[f.name] = settings.defaultCompression;
      else defaults[f.name] = f.default;
    });
    setFieldValues(defaults);
  };

  const pickFiles = async () => {
    try {
      const picked = await open({
        multiple: selectedTool.multi,
        filters: [{ name: "Documents", extensions: selectedTool.accept }],
      });
      if (picked) {
        setSelectedFiles(Array.isArray(picked) ? picked : [picked]);
        setError(null);
        setResult(null);
      }
    } catch (err) {
      setError(`File dialog error: ${err.message}`);
    }
  };

  const pickOutputFolder = async () => {
    try {
      const folder = await open({ directory: true, multiple: false });
      if (folder && typeof folder === "string") {
        setSettings((s) => ({ ...s, outputMode: "custom", customOutputDir: folder }));
      }
    } catch (err) {
      setError(`Folder dialog error: ${err.message}`);
    }
  };

  const buildCustomOutputPath = (toolId, inputFile) => {
    if (settings.outputMode !== "custom" || !settings.customOutputDir) return "";
    const baseName = inputFile.split(/[/\\]/).pop().replace(/\.[^.]+$/, "");
    const dir = settings.customOutputDir.replace(/[/\\]+$/, "");
    const extMap = {
      pdf_to_word: ".docx",
      pdf_to_excel: ".xlsx",
      pdf_to_pptx: ".pptx",
      ocr: ".txt",
      compare: ".txt",
      split: "",
      pdf_to_images: "",
    };
    const ext = extMap[toolId] !== undefined ? extMap[toolId] : ".pdf";
    return `${dir}/${baseName}_${toolId}${ext}`;
  };

  const runTool = async () => {
    if (!engineOnline) {
      setError("Local engine is still starting up. Please wait a moment and try again.");
      return;
    }
    if (!selectedFiles.length) {
      setError("Please select at least one file first.");
      return;
    }
    setRunning(true);
    setError(null);
    setResult(null);

    try {
      const multiInputSingleOutput = new Set(["merge", "images_to_pdf", "compare"]);
      const isBatch = !multiInputSingleOutput.has(selectedTool.id) && selectedFiles.length > 1;
      const targetBatches = isBatch ? selectedFiles.map((f) => [f]) : [selectedFiles];
      const batchOutputs = [];
      let lastData = null;

      for (const batchFiles of targetBatches) {
        const payload = { files: batchFiles, ...fieldValues };
        const customOut = buildCustomOutputPath(selectedTool.id, batchFiles[0]);
        if (customOut) payload.output_path = customOut;

        if (selectedTool.id === "metadata") {
          payload.metadata = {
            title: fieldValues.title || "",
            author: fieldValues.author || "",
            subject: fieldValues.subject || "",
          };
        }
        const res = await fetch(`${API_BASE}/api/run/${selectedTool.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || "Engine execution failed");
        }
        lastData = data;
        if (data.output) batchOutputs.push(data.output);
        if (settings.autoOpenOutput && data.output) {
          if (data.output.toLowerCase().endsWith(".pdf")) {
            openPreview(data.output);
          } else {
            openOutput(data.output);
          }
        }
        setHistory((prev) => [
          {
            id: Date.now() + Math.random(),
            toolId: selectedTool.id,
            toolTitle: selectedTool.title,
            output: data.output || "",
            message: data.message,
            timestamp: new Date().toLocaleString(),
          },
          ...prev.slice(0, 99),
        ]);
      }

      if (isBatch) {
        setResult({
          ok: true,
          output: batchOutputs[0] || "",
          outputs: batchOutputs,
          message: `Batch complete: processed ${batchOutputs.length} files`,
        });
      } else {
        setResult(lastData);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  const openPreview = async (path, pageIndex = 0, existingTabId = null) => {
    if (!path) return;
    const lower = path.toLowerCase();
    const name = path.split(/[/\\]/).pop();
    const tabId = existingTabId || `${path}-${Date.now()}`;

    setOpenTabs((prev) => {
      const exists = prev.find((t) => t.id === tabId);
      if (exists) return prev.map((t) => (t.id === tabId ? { ...t, loading: true, pageIndex } : t));
      return [...prev, { id: tabId, path, name, kind: "loading", pageIndex, totalPages: 1, data: null, loading: true }];
    });
    setActiveTabId(tabId);

    try {
      if (lower.endsWith(".pdf")) {
        const [infoRes, prevRes] = await Promise.all([
          fetch(`${API_BASE}/api/pdf/info`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ path }),
          }),
          fetch(`${API_BASE}/api/pdf/preview`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ path, page_index: pageIndex, dpi: 110 }),
          }),
        ]);
        if (!infoRes.ok || !prevRes.ok) throw new Error("File not found — it may have been moved or deleted.");
        const info = await infoRes.json();
        const prev = await prevRes.json();
        setOpenTabs((tabs) =>
          tabs.map((t) =>
            t.id === tabId ? { ...t, kind: "pdf", pageIndex, totalPages: info.pages || 1, data: prev.image, loading: false } : t
          )
        );
      } else {
        const res = await fetch(`${API_BASE}/api/file/preview`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path }),
        });
        if (!res.ok) throw new Error("File not found — it may have been moved or deleted.");
        const fileRes = await res.json();
        setOpenTabs((tabs) =>
          tabs.map((t) => (t.id === tabId ? { ...t, kind: fileRes.kind, data: fileRes.data || null, loading: false } : t))
        );
      }
    } catch (err) {
      setOpenTabs((tabs) => tabs.filter((t) => t.id !== tabId));
      setActiveTabId(null);
      setError(err.message || "Could not preview file.");
    }
  };

  const openOutput = async (path) => {
    try {
      const res = await fetch(`${API_BASE}/api/open`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "File not found — it may have been moved or deleted from disk.");
      }
    } catch {
      setError("Could not reach local engine to open file.");
    }
  };

  const bgClass = darkMode ? "bg-zinc-950 text-zinc-100" : "bg-slate-50 text-zinc-900";
  const headerClass = darkMode ? "bg-zinc-950/90 border-white/8" : "bg-white/95 border-zinc-200 text-zinc-900";
  const sidebarClass = darkMode ? "bg-zinc-950/60 border-white/8" : "bg-white/90 border-zinc-200 text-zinc-900";
  const mutedText = darkMode ? "text-zinc-400" : "text-zinc-600";

  return (
    <div className={`flex flex-col h-screen w-screen select-none ${bgClass}`}>
      {/* Header */}
      <header className={`h-16 px-6 border-b flex items-center justify-between backdrop-blur-xl ${headerClass}`}>
        <div
          className="flex items-center gap-3 cursor-pointer"
          onClick={() => {
            setSelectedTool(null);
            setShowSettings(false);
          }}
        >
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${accent.bg} border-transparent`}>
            <KConvertsLogo className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight leading-tight">kconverts</h1>
            <p className={`text-[11px] font-medium ${mutedText}`}>100% Offline • Zero Cloud Uploads • Private</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (selectedTool) setSelectedTool(null);
                if (showSettings) setShowSettings(false);
              }}
              placeholder={t.searchPlaceholder}
              className={`w-80 pl-10 pr-4 py-2 text-xs rounded-full border outline-none transition ${
                darkMode
                  ? "bg-white/5 border-white/15 text-white placeholder:text-zinc-500 focus:border-white/40 focus:bg-white/10"
                  : "bg-white border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500"
              }`}
            />
          </div>

          <button
            onClick={() => setSettings((s) => ({ ...s, darkMode: !s.darkMode }))}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition cursor-pointer ${
              darkMode
                ? "bg-white/5 border-white/15 hover:bg-white/10 text-zinc-200"
                : "bg-white border-zinc-300 hover:bg-zinc-100 text-zinc-800"
            }`}
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {darkMode ? "Light" : "Dark"}
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Glass Sidebar */}
        <aside
          onMouseEnter={() => sidebarCollapsed && setSidebarHovered(true)}
          onMouseLeave={() => setSidebarHovered(false)}
          className={`${isCollapsed ? "w-16" : "w-60"} p-3 border-r flex flex-col backdrop-blur-xl transition-[width] duration-150 ${sidebarClass}`}
        >
          <div>
            <div className="h-7 flex items-center justify-between px-2 mb-2">
              <p className={`text-[11px] font-bold tracking-widest text-zinc-500 transition-opacity ${isCollapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100"}`}>CATEGORIES</p>
              <button
                onClick={() => {
                  setSidebarCollapsed(!sidebarCollapsed);
                  setSidebarHovered(false);
                }}
                className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 cursor-pointer"
                title={sidebarCollapsed ? "Pin Sidebar Open" : "Collapse Sidebar"}
              >
                {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
            </div>
            <nav className="space-y-1">
              {CATEGORIES.map((cat) => {
                const count = cat.id === "all" ? TOOLS.length : TOOLS.filter((t) => t.category === cat.id).length;
                const active = activeCategory === cat.id && !selectedTool && !showSettings;
                return (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setSelectedTool(null);
                      setShowSettings(false);
                      setShowHistory(false);
                    }}
                    className={`w-full h-10 flex items-center justify-between px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap overflow-hidden transition-colors cursor-pointer ${
                      active
                        ? darkMode
                          ? `${accent.soft} border`
                          : `${accent.softLight} border`
                        : darkMode
                        ? "text-zinc-400 hover:bg-white/8 hover:text-white border border-transparent"
                        : "text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900 border border-transparent"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <ToolIcon name={cat.icon} className="w-4 h-4 shrink-0" />
                      {!isCollapsed && <span>{cat.label}</span>}
                    </span>
                    {!isCollapsed && <span className="text-[11px] opacity-70">{count}</span>}
                  </button>
                );
              })}
            </nav>

            <div className="mt-5 pt-4 border-t border-white/8 space-y-1">
              <button
                onClick={() => {
                  setShowHistory(true);
                  setShowSettings(false);
                  setSelectedTool(null);
                  setError(null);
                }}
                className={`w-full h-10 flex items-center justify-between px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap overflow-hidden transition-colors cursor-pointer ${
                  showHistory
                    ? darkMode ? `${accent.soft} border` : `${accent.softLight} border`
                    : darkMode
                    ? "text-zinc-400 hover:bg-white/8 hover:text-white border border-transparent"
                    : "text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900 border border-transparent"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <History className="w-4 h-4 shrink-0" />
                  {!isCollapsed && <span>Activity</span>}
                </span>
                {!isCollapsed && <span className="text-[11px] opacity-70">{history.length}</span>}
              </button>
            </div>
          </div>

          <div className={`mt-auto relative h-[54px] shrink-0 rounded-2xl border p-1.5 ${
            darkMode ? "bg-white/[0.03] border-white/10" : "bg-white border-zinc-200"
          }`}>
            {kconvertsMenuOpen && sidebarExpandedReady && (
              <div className={`absolute bottom-14 left-0 w-[216px] flex flex-col gap-0.5 rounded-2xl border p-1.5 shadow-2xl z-50 whitespace-nowrap ${
                darkMode ? "bg-zinc-900 border-white/15" : "bg-white border-zinc-200"
              }`}>
                {[
                  { id: "settings", label: t.settingsTitle },
                  { id: "local_data", label: `Local Data (${history.length})` },
                  { id: "about", label: "About App" },
                  { id: "privacy", label: "Privacy & Terms" },
                  { id: "developer", label: "Developer & Donate" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setHubTab(tab.id);
                      setShowSettings(true);
                      setShowHistory(false);
                      setSelectedTool(null);
                    }}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition ${
                      showSettings && hubTab === tab.id
                        ? darkMode ? `${accent.soft}` : `${accent.softLight}`
                        : darkMode ? "text-zinc-400 hover:text-white hover:bg-white/5" : "text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
            <button
              onClick={() => setKconvertsMenuOpen(!kconvertsMenuOpen)}
              className={`w-full h-10 flex items-center justify-between px-2 rounded-xl transition cursor-pointer whitespace-nowrap overflow-hidden ${
                showSettings
                  ? darkMode ? `${accent.soft}` : `${accent.softLight}`
                  : darkMode ? "hover:bg-white/[0.05]" : "hover:bg-zinc-100"
              }`}
            >
              <div className="flex items-center gap-2.5 text-xs font-bold">
                <KConvertsLogo className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span>kconverts</span>}
              </div>
              {!isCollapsed && <Settings className="w-3.5 h-3.5 opacity-60 shrink-0" />}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto smooth-scroll p-8">
          {!engineOnline && (
            <div className="max-w-3xl mx-auto mb-6 p-3.5 rounded-xl border border-white/10 bg-white/[0.04]">
              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <span>Starting local offline PDF engine...</span>
                <span className={mutedText}>Initializing</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full w-2/3 rounded-full animate-pulse" style={{ backgroundColor: accent.swatch }} />
              </div>
            </div>
          )}
          {showHistory ? (
            /* Activity History & Stats View */
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight">{t.activityTitle}</h2>
                  <p className={`text-sm mt-1 ${mutedText}`}>
                    Total operations completed: <span className="font-bold">{history.length}</span>
                  </p>
                </div>
                {history.length > 0 && (
                  <button
                    onClick={() => setHistory([])}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      darkMode ? "border-white/15 text-zinc-300 hover:bg-white/10" : "border-zinc-300 text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    Clear History
                  </button>
                )}
              </div>

              {error && (
                <div className="mb-4 p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-red-500 font-medium">{error}</p>
                </div>
              )}

              {history.length === 0 ? (
                <div className={`rounded-2xl p-10 text-center ${darkMode ? "tool-tile-dark" : "tool-tile-light"}`}>
                  <History className="w-8 h-8 mx-auto text-zinc-500 mb-2" />
                  <p className="text-sm font-semibold">No conversions yet</p>
                  <p className={`text-xs mt-1 ${mutedText}`}>Your processed files and conversion history will appear here.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-xl p-4 flex items-center justify-between gap-4 ${
                        darkMode ? "tool-tile-dark" : "tool-tile-light"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold">{item.toolTitle}</span>
                          <span className={`text-[11px] ${mutedText}`}>• {item.timestamp}</span>
                        </div>
                        <p className={`text-xs mt-0.5 truncate ${mutedText}`}>{item.output || item.message}</p>
                      </div>
                      {item.output && (
                        <div className="flex items-center gap-2 shrink-0">
                          {item.output.toLowerCase().endsWith(".pdf") && (
                            <button
                              onClick={() => openPreview(item.output)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition ${
                                darkMode ? "border-white/15 text-zinc-200 hover:bg-white/10" : "border-zinc-300 text-zinc-800 hover:bg-zinc-100"
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Preview
                            </button>
                          )}
                          <button
                            onClick={() => openOutput(item.output)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${accent.bg}`}
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            Open
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : showSettings ? (
            /* kconverts Tabbed Hub: Settings | Local Data | About | Privacy & Terms | Developer */
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center gap-3 mb-5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accent.bg}`}>
                  <KConvertsLogo className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight">kconverts</h2>
                  <p className={`text-xs ${mutedText}`}>Preferences, Local Data, App Info & Support</p>
                </div>
              </div>

              {/* Hub Tabs */}
              <div className="flex flex-wrap gap-2 mb-6">
                {[
                  { id: "settings", label: t.settingsTitle },
                  { id: "local_data", label: `Local Data (${history.length})` },
                  { id: "about", label: "About App" },
                  { id: "privacy", label: "Privacy & Terms" },
                  { id: "developer", label: "Developer & Donate" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setHubTab(tab.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                      hubTab === tab.id
                        ? darkMode ? `${accent.soft}` : `${accent.softLight}`
                        : darkMode ? "border-white/10 text-zinc-400 hover:text-white" : "border-zinc-200 text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {hubTab === "settings" && (
                <div className={`rounded-2xl p-6 space-y-6 ${darkMode ? "tool-tile-dark" : "tool-tile-light"}`}>
                {/* Accent Color Picker */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2.5">
                    Accent Color
                  </label>
                  <div className="flex flex-wrap gap-2.5">
                    {Object.entries(ACCENT_THEMES).map(([key, theme]) => {
                      const selected = settings.accentColor === key;
                      return (
                        <button
                          key={key}
                          onClick={() => setSettings((s) => ({ ...s, accentColor: key }))}
                          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                            selected
                              ? darkMode ? "border-white bg-white/10 text-white" : "border-zinc-900 bg-zinc-100 text-zinc-900"
                              : darkMode ? "border-white/10 text-zinc-400 hover:border-white/25" : "border-zinc-200 text-zinc-600 hover:border-zinc-400"
                          }`}
                        >
                          <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: theme.swatch }} />
                          <span>{theme.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Output Location */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2">
                    Default Output / Downloads Location
                  </label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSettings((s) => ({ ...s, outputMode: "same" }))}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                        settings.outputMode === "same"
                          ? darkMode ? "bg-white text-black border-white" : "bg-zinc-900 text-white border-zinc-900"
                          : darkMode ? "bg-white/5 border-white/15 text-zinc-300" : "bg-zinc-100 border-zinc-300 text-zinc-700"
                      }`}
                    >
                      Same folder as input file
                    </button>
                    <button
                      onClick={pickOutputFolder}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold border flex items-center gap-2 cursor-pointer transition ${
                        settings.outputMode === "custom"
                          ? darkMode ? "bg-white text-black border-white" : "bg-zinc-900 text-white border-zinc-900"
                          : darkMode ? "bg-white/5 border-white/15 text-zinc-300" : "bg-zinc-100 border-zinc-300 text-zinc-700"
                      }`}
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      Choose Custom Folder
                    </button>
                  </div>
                  {settings.outputMode === "custom" && settings.customOutputDir && (
                    <p className={`text-xs mt-2 break-all ${mutedText}`}>Saving to: {settings.customOutputDir}</p>
                  )}
                </div>

                {/* Default DPI */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2">
                    Default Render DPI (Images, Grayscale, Invert, PPTX)
                  </label>
                  <select
                    value={settings.defaultDpi}
                    onChange={(e) => setSettings((s) => ({ ...s, defaultDpi: Number(e.target.value) }))}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs border outline-none ${
                      darkMode ? "bg-zinc-900 border-white/15 text-white" : "bg-white border-zinc-300 text-zinc-900"
                    }`}
                  >
                    <option value={72}>72 DPI (Fast / Web)</option>
                    <option value={150}>150 DPI (Balanced — Recommended)</option>
                    <option value={300}>300 DPI (Print Quality)</option>
                  </select>
                </div>

                {/* Default Compression */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2">
                    Default Compression Level
                  </label>
                  <select
                    value={settings.defaultCompression}
                    onChange={(e) => setSettings((s) => ({ ...s, defaultCompression: e.target.value }))}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs border outline-none ${
                      darkMode ? "bg-zinc-900 border-white/15 text-white" : "bg-white border-zinc-300 text-zinc-900"
                    }`}
                  >
                    <option value="recommended">Recommended (Best quality/size)</option>
                    <option value="extreme">Extreme (Smallest file)</option>
                    <option value="low">Low (Lossless stream cleanup)</option>
                  </select>
                </div>

                {/* Language Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2">
                      Language
                    </label>
                    <select
                      value={settings.language}
                      onChange={(e) => setSettings((s) => ({ ...s, language: e.target.value }))}
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs border outline-none ${
                        darkMode ? "bg-zinc-900 border-white/15 text-white" : "bg-white border-zinc-300 text-zinc-900"
                      }`}
                    >
                      <option value="en">English (Default)</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                      <option value="es">Español (Spanish)</option>
                      <option value="fr">Français (French)</option>
                      <option value="de">Deutsch (German)</option>
                    </select>
                  </div>

                  <div className="flex flex-col justify-end gap-2">
                    <label className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.autoOpenOutput}
                        onChange={(e) => setSettings((s) => ({ ...s, autoOpenOutput: e.target.checked }))}
                        className="rounded"
                      />
                      <span>Auto-open output file after completion</span>
                    </label>
                    <label className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.compactCards}
                        onChange={(e) => setSettings((s) => ({ ...s, compactCards: e.target.checked }))}
                        className="rounded"
                      />
                      <span>Compact dashboard cards</span>
                    </label>
                  </div>
                </div>

                {/* Reset */}
                <div className="pt-2 border-t border-white/10 flex justify-end items-center">
                  <button
                    onClick={() => setSettings(DEFAULT_SETTINGS)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      darkMode ? "border-white/15 text-zinc-300 hover:bg-white/10" : "border-zinc-300 text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    Reset Defaults
                  </button>
                </div>
              </div>
              )}

              {hubTab === "local_data" && (
                <div className={`rounded-2xl p-6 ${darkMode ? "tool-tile-dark" : "tool-tile-light"}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm font-bold">Local Data & Previous Conversions</h3>
                      <p className={`text-xs mt-0.5 ${mutedText}`}>{history.length} total conversion(s) stored locally on this device.</p>
                    </div>
                    {history.length > 0 && (
                      <button
                        onClick={() => setHistory([])}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          darkMode ? "border-white/15 text-zinc-300 hover:bg-white/10" : "border-zinc-300 text-zinc-700 hover:bg-zinc-100"
                        }`}
                      >
                        Clear Local Data
                      </button>
                    )}
                  </div>
                  {history.length === 0 ? (
                    <p className={`text-xs py-6 text-center ${mutedText}`}>No previous conversions yet.</p>
                  ) : (
                    <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1">
                      {history.map((item) => (
                        <div
                          key={item.id}
                          className={`rounded-xl p-3.5 flex items-center justify-between gap-3 border ${
                            darkMode ? "bg-white/[0.02] border-white/10" : "bg-zinc-50 border-zinc-200"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold">{item.toolTitle} <span className={`font-normal ${mutedText}`}>• {item.timestamp}</span></p>
                            <p className={`text-[11px] truncate mt-0.5 ${mutedText}`}>{item.output || item.message}</p>
                          </div>
                          {item.output && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              {item.output.toLowerCase().endsWith(".pdf") && (
                                <button
                                  onClick={() => openPreview(item.output)}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                                    darkMode ? "border-white/15 text-zinc-200 hover:bg-white/10" : "border-zinc-300 text-zinc-800 hover:bg-zinc-100"
                                  }`}
                                >
                                  Preview
                                </button>
                              )}
                              <button
                                onClick={() => openOutput(item.output)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${accent.bg}`}
                              >
                                Open
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {hubTab === "about" && (
                <div className={`rounded-2xl p-6 ${darkMode ? "tool-tile-dark" : "tool-tile-light"}`}>
                  <h3 className="text-sm font-bold mb-2">About kconverts</h3>
                  <p className={`text-xs leading-relaxed ${mutedText}`}>
                    kconverts v0.1.0 is a 100% offline, privacy-first document & PDF studio built with Tauri (Rust + WebView2) and local Python processing engines.
                  </p>
                  <p className={`text-xs mt-3 ${mutedText}`}>Repository: https://github.com/rootnode-rebels/kconverts</p>
                </div>
              )}

              {hubTab === "privacy" && (
                <div className={`rounded-2xl p-6 ${darkMode ? "tool-tile-dark" : "tool-tile-light"}`}>
                  <h3 className="text-sm font-bold mb-2">Privacy & Terms</h3>
                  <p className={`text-xs leading-relaxed ${mutedText}`}>
                    Zero cloud uploads. Every PDF merge, split, conversion, OCR scan, and encryption runs strictly on your own machine. No telemetry or tracking. Provided as-is under open-source terms.
                  </p>
                </div>
              )}

              {hubTab === "developer" && (
                <div className={`rounded-2xl p-6 space-y-3 ${darkMode ? "tool-tile-dark" : "tool-tile-light"}`}>
                  <h3 className="text-sm font-bold">Developer & Support</h3>
                  <p className={`text-xs leading-relaxed ${mutedText}`}>
                    Built by Suhas Hoskere. Visit my portfolio or support kconverts on GitHub.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openOutput("https://suhas.is-a.dev")}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${accent.bg}`}
                    >
                      Visit suhas.is-a.dev
                    </button>
                    <button
                      type="button"
                      onClick={() => openOutput("https://github.com/rootnode-rebels/kconverts")}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        darkMode ? "border-white/15 text-zinc-200 hover:bg-white/10" : "border-zinc-300 text-zinc-800 hover:bg-zinc-100"
                      }`}
                    >
                      GitHub Repo
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : !selectedTool ? (
            /* Dashboard View */
            <div className="max-w-7xl mx-auto">
              {showReviewBanner && (
                <div className={`mb-5 p-4 rounded-2xl border flex items-center justify-between gap-4 ${
                  darkMode ? `${accent.soft}` : `${accent.softLight}`
                }`}>
                  <div className="text-xs">
                    <p className="font-bold">Enjoying kconverts?</p>
                    <p className="opacity-85 mt-0.5">You've been using kconverts for 5+ days. A quick review on the Microsoft Store helps a lot!</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        openOutput("ms-windows-store://review/?ProductId=9MVHN37V99J7");
                        localStorage.setItem("kconverts_reviewed", "1");
                        setShowReviewBanner(false);
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${accent.bg}`}
                    >
                      Review on Store
                    </button>
                    <button
                      onClick={() => {
                        const firstRun = Number(localStorage.getItem("kconverts_first_run") || Date.now());
                        const daysUsed = (Date.now() - firstRun) / (1000 * 60 * 60 * 24);
                        if (daysUsed >= 30) localStorage.setItem("kconverts_review_dismissed_30", "1");
                        else localStorage.setItem("kconverts_review_dismissed_5", "1");
                        setShowReviewBanner(false);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-current/20 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}
              <p className="text-[11px] font-bold tracking-widest text-zinc-500 mb-1">LOCAL PDF WORKSUITE</p>
              <h2 className="text-2xl font-extrabold tracking-tight">{t.heroTitle}</h2>
              <p className={`text-sm mt-1 ${mutedText}`}>{t.heroSub}</p>

              {/* Popular Quick Pills & Sort Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 mt-4 mb-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-xs font-semibold flex items-center gap-1 ${mutedText}`}>
                    <Sparkles className="w-3.5 h-3.5" /> Popular:
                  </span>
                  {["merge", "compress", "pdf_to_word", "edit_pdf", "protect"].map((id) => {
                    const t = TOOLS.find((x) => x.id === id);
                    return (
                      <button
                        key={id}
                        onClick={() => openTool(t)}
                        className={`px-3.5 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                          darkMode
                            ? "bg-white/5 border-white/15 text-zinc-300 hover:bg-white/15 hover:text-white"
                            : "bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-100"
                        }`}
                      >
                        {t.title}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className={`text-xs font-semibold ${mutedText}`}>Sort:</span>
                  {[
                    { id: "default", label: "Default" },
                    { id: "az", label: "A–Z" },
                    { id: "za", label: "Z–A" },
                    { id: "category", label: "Category" },
                  ].map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSortBy(s.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                        sortBy === s.id
                          ? darkMode ? `${accent.soft}` : `${accent.softLight}`
                          : darkMode ? "border-white/10 text-zinc-400 hover:text-white" : "border-zinc-200 text-zinc-600 hover:text-zinc-900"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3-column Bento Tool Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {filteredTools.map((tool) => (
                  <div
                    key={tool.id}
                    onClick={() => openTool(tool)}
                    className={`group rounded-xl ${settings.compactCards ? "p-3" : "p-4"} cursor-pointer flex items-center gap-3.5 ${
                      darkMode ? "tool-tile-dark" : "tool-tile-light"
                    }`}
                  >
                    <div className={`w-11 h-11 rounded-xl shrink-0 flex items-center justify-center border ${
                      darkMode ? accent.soft : accent.softLight
                    }`}>
                      <ToolIcon name={tool.icon} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className={`text-sm font-semibold truncate ${darkMode ? "text-zinc-100" : "text-zinc-900"}`}>{tool.title}</h3>
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${
                          darkMode ? "bg-white/[0.06] text-zinc-400" : "bg-zinc-100 text-zinc-600"
                        }`}>
                          {tool.category}
                        </span>
                      </div>
                      <p className={`text-xs mt-0.5 truncate ${mutedText}`}>{tool.desc}</p>
                    </div>
                    <span className={`text-sm transition-transform duration-150 group-hover:translate-x-0.5 ${
                      darkMode ? "text-zinc-500 group-hover:text-zinc-200" : "text-zinc-400 group-hover:text-zinc-900"
                    }`}>→</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Tool Execution View */
            <div className="max-w-3xl mx-auto">
              <button
                onClick={() => setSelectedTool(null)}
                className={`flex items-center gap-2 text-xs font-semibold mb-6 cursor-pointer ${
                  darkMode ? "text-zinc-400 hover:text-white" : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <ArrowLeft className="w-4 h-4" /> {t.backToAll}
              </button>

              <div className={`rounded-2xl p-7 ${darkMode ? "tool-tile-dark" : "tool-tile-light"}`}>
                <div className="flex items-center gap-3.5 mb-2">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${
                    darkMode ? "bg-white/[0.05] border-white/10 text-white" : "bg-zinc-100 border-zinc-200 text-zinc-900"
                  }`}>
                    <ToolIcon name={selectedTool.icon} className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold">{selectedTool.title}</h2>
                    <p className={`text-xs ${mutedText}`}>{selectedTool.desc}</p>
                  </div>
                </div>

                {/* File Picker */}
                <div
                  onClick={pickFiles}
                  className={`mt-6 border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition ${
                    darkMode
                      ? "border-white/15 hover:border-white/40 bg-white/[0.02]"
                      : "border-zinc-300 hover:border-zinc-500 bg-zinc-50"
                  }`}
                >
                  <Upload className="w-8 h-8 mx-auto text-zinc-400 mb-2" />
                  <p className="text-sm font-semibold">
                    {selectedFiles.length
                      ? `${selectedFiles.length} file(s) selected`
                      : `Click to select ${selectedTool.multi ? "files" : "a file"} (${selectedTool.accept.join(", ").toUpperCase()})`}
                  </p>
                  {selectedFiles.length > 0 && (
                    <div className="mt-2 flex flex-col items-center gap-2">
                      <p className={`text-xs break-all ${mutedText}`}>{selectedFiles.join(" • ")}</p>
                      {selectedFiles[0].toLowerCase().endsWith(".pdf") && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openPreview(selectedFiles[0]);
                          }}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition ${
                            darkMode ? "border-white/15 text-zinc-200 hover:bg-white/10" : "border-zinc-300 text-zinc-800 hover:bg-zinc-100"
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Preview Input PDF
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Reorderable File List (for multi-file tools) */}
                {selectedFiles.length > 0 && (
                  <div
                    className="mt-4 space-y-2 select-none"
                    onMouseUp={() => setDragIdx(null)}
                    onMouseLeave={() => setDragIdx(null)}
                  >
                    {selectedFiles.map((file, idx) => (
                      <div
                        key={file}
                        onMouseEnter={() => {
                          if (dragIdx === null || dragIdx === idx) return;
                          const next = [...selectedFiles];
                          const [moved] = next.splice(dragIdx, 1);
                          next.splice(idx, 0, moved);
                          setSelectedFiles(next);
                          setDragIdx(idx);
                        }}
                        className={`px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs transition-all duration-150 ease-out ${
                          dragIdx === idx
                            ? "border-indigo-500 bg-indigo-500/15 scale-[1.015] shadow-md z-10 relative"
                            : dragIdx !== null
                            ? darkMode
                              ? "bg-white/[0.02] border-white/10 opacity-85"
                              : "bg-zinc-50 border-zinc-200 opacity-85"
                            : darkMode
                            ? "bg-white/[0.03] border-white/10"
                            : "bg-zinc-50 border-zinc-200"
                        }`}
                      >
                        {selectedFiles.length > 1 && (
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setDragIdx(idx);
                            }}
                            className="p-0.5 rounded hover:bg-white/10 cursor-grab active:cursor-grabbing shrink-0"
                            title="Drag up or down to reorder"
                          >
                            <GripVertical className="w-4 h-4 text-zinc-400" />
                          </button>
                        )}
                        <span className="truncate flex-1 font-medium">{idx + 1}. {file.split(/[/\\]/).pop()}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {file.toLowerCase().endsWith(".pdf") && (
                            <button
                              type="button"
                              onClick={() => openPreview(file)}
                              className="p-1 rounded hover:bg-white/10 cursor-pointer"
                              title="Preview"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {selectedFiles.length > 1 && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  const next = [...selectedFiles];
                                  [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                  setSelectedFiles(next);
                                }}
                                className="p-1 rounded hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                                title="Move Up"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === selectedFiles.length - 1}
                                onClick={() => {
                                  const next = [...selectedFiles];
                                  [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                                  setSelectedFiles(next);
                                }}
                                className="p-1 rounded hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                                title="Move Down"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedFiles(selectedFiles.filter((_, i) => i !== idx))}
                            className="p-1 rounded hover:bg-red-500/20 text-red-400 cursor-pointer"
                            title="Remove"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Dynamic Options */}
                {selectedTool.fields.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                    {selectedTool.fields.map((f) => (
                      <div key={f.name}>
                        <label className={`block text-xs font-semibold mb-1.5 ${mutedText}`}>{f.label}</label>
                        {f.type === "select" ? (
                          <select
                            value={fieldValues[f.name] ?? f.default}
                            onChange={(e) => setFieldValues({ ...fieldValues, [f.name]: e.target.value })}
                            className={`w-full px-3.5 py-2.5 rounded-xl text-xs border outline-none ${
                              darkMode ? "bg-zinc-900 border-white/15 text-white" : "bg-white border-zinc-300 text-zinc-900"
                            }`}
                          >
                            {f.options.map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={f.type}
                            value={fieldValues[f.name] ?? f.default}
                            onChange={(e) => setFieldValues({ ...fieldValues, [f.name]: e.target.value })}
                            className={`w-full px-3.5 py-2.5 rounded-xl text-xs border outline-none ${
                              darkMode ? "bg-zinc-900 border-white/15 text-white" : "bg-white border-zinc-300 text-zinc-900"
                            }`}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Run Button */}
                <button
                  onClick={runTool}
                  disabled={running}
                  className={`mt-6 w-full py-3 rounded-xl text-sm font-bold transition cursor-pointer ${
                    running
                      ? "bg-zinc-700 text-zinc-400 cursor-not-allowed"
                      : accent.bg
                  }`}
                >
                  {running ? "Processing locally..." : `Run ${selectedTool.title}`}
                </button>

                {/* Result / Error */}
                {result && (
                  <div className="mt-5 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-bold text-emerald-500">{result.message}</p>
                          {result.output && !result.outputs?.length && (
                            <p className={`mt-1 break-all ${mutedText}`}>Saved to: {result.output}</p>
                          )}
                        </div>
                      </div>
                      {result.output && !result.outputs?.length && (
                        <div className="flex items-center gap-2 shrink-0">
                          {result.output.toLowerCase().endsWith(".pdf") && (
                            <button
                              onClick={() => openPreview(result.output)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition ${
                                darkMode ? "border-white/15 text-zinc-200 hover:bg-white/10" : "border-zinc-300 text-zinc-800 hover:bg-zinc-100"
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Preview
                            </button>
                          )}
                          <button
                            onClick={() => openOutput(result.output)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${accent.bg}`}
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            Open
                          </button>
                        </div>
                      )}
                    </div>
                    {result.outputs && result.outputs.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-emerald-500/20">
                        {result.outputs.map((outPath, idx) => (
                          <div key={`${outPath}-${idx}`} className="flex items-center justify-between gap-2 text-xs">
                            <span className={`truncate flex-1 ${mutedText}`}>{idx + 1}. {outPath.split(/[/\\]/).pop()}</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {outPath.toLowerCase().endsWith(".pdf") && (
                                <button
                                  onClick={() => openPreview(outPath)}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer transition ${
                                    darkMode ? "border-white/15 text-zinc-200 hover:bg-white/10" : "border-zinc-300 text-zinc-800 hover:bg-zinc-100"
                                  }`}
                                >
                                  <Eye className="w-3 h-3" />
                                  Preview
                                </button>
                              )}
                              <button
                                onClick={() => openOutput(outPath)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition ${accent.bg}`}
                              >
                                <FolderOpen className="w-3 h-3" />
                                Open
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-emerald-500/20">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFiles([]);
                          setResult(null);
                          setError(null);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                          darkMode ? "border-white/15 text-zinc-200 hover:bg-white/10" : "border-zinc-300 text-zinc-800 hover:bg-zinc-100"
                        }`}
                      >
                        {(() => {
                          const verbMap = {
                            merge: "Merge",
                            split: "Split",
                            organize: "Organize",
                            rotate: "Rotate",
                            crop: "Crop",
                            remove_pages: "Remove Pages",
                            extract_pages: "Extract",
                            nup: "Tile",
                            edit_pdf: "Edit",
                            sign: "Sign",
                            watermark: "Watermark",
                            page_numbers: "Number",
                            metadata: "Update Metadata",
                            compare: "Compare",
                            compress: "Compress",
                            repair: "Repair",
                            flatten: "Flatten",
                            grayscale: "Grayscale",
                            invert: "Invert",
                            pdfa: "Convert",
                            protect: "Protect",
                            unlock: "Unlock",
                            ocr: "Extract",
                            searchable_pdf: "Make Searchable",
                          };
                          const verb = verbMap[selectedTool.id] || "Convert";
                          return `${verb} Again`;
                        })()}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTool(null);
                          setSelectedFiles([]);
                          setResult(null);
                          setError(null);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                          darkMode ? "border-white/15 text-zinc-200 hover:bg-white/10" : "border-zinc-300 text-zinc-800 hover:bg-zinc-100"
                        }`}
                      >
                        Go to Home
                      </button>
                    </div>
                  </div>
                )}
                {error && (
                  <div className="mt-5 p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-red-500 font-medium">{error}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Multi-Tab In-App File Viewer Modal */}
      {openTabs.length > 0 && activeTabId && (() => {
        const activeTab = openTabs.find((t) => t.id === activeTabId) || openTabs[0];
        return (
          <div
            onClick={() => setActiveTabId(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`max-w-4xl w-full max-h-[90vh] rounded-2xl border flex flex-col overflow-hidden ${
                darkMode ? "bg-zinc-900 border-white/15 text-white" : "bg-white border-zinc-200 text-zinc-900"
              }`}
            >
              {/* Open File Tabs */}
              <div className="px-3 pt-2.5 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto">
                {openTabs.map((tab) => (
                  <div
                    key={tab.id}
                    onClick={() => setActiveTabId(tab.id)}
                    className={`px-3 py-1.5 rounded-t-lg text-xs font-semibold flex items-center gap-2 cursor-pointer shrink-0 ${
                      tab.id === activeTab.id
                        ? darkMode ? "bg-zinc-800 text-white" : "bg-zinc-100 text-zinc-900"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <span className="truncate max-w-[140px]">{tab.name}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const remaining = openTabs.filter((x) => x.id !== tab.id);
                        setOpenTabs(remaining);
                        if (activeTabId === tab.id) {
                          setActiveTabId(remaining[0]?.id || null);
                        }
                      }}
                      className="hover:text-red-400 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Toolbar */}
              <div className="px-5 py-2.5 border-b border-white/10 flex items-center justify-between gap-4">
                <p className={`text-[11px] ${mutedText}`}>
                  {activeTab.kind === "pdf" ? `Page ${activeTab.pageIndex + 1} of ${activeTab.totalPages}` : activeTab.path}
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  {activeTab.kind === "pdf" && (
                    <>
                      <button
                        disabled={activeTab.pageIndex <= 0 || activeTab.loading}
                        onClick={() => openPreview(activeTab.path, activeTab.pageIndex - 1, activeTab.id)}
                        className="p-1.5 rounded-lg border border-white/15 disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        disabled={activeTab.pageIndex >= activeTab.totalPages - 1 || activeTab.loading}
                        onClick={() => openPreview(activeTab.path, activeTab.pageIndex + 1, activeTab.id)}
                        className="p-1.5 rounded-lg border border-white/15 disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => openOutput(activeTab.path)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${accent.bg}`}
                  >
                    Open Externally
                  </button>
                  <button
                    onClick={() => setActiveTabId(null)}
                    className="p-1.5 rounded-lg border border-white/15 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-black/20">
                {activeTab.loading ? (
                  <p className={`text-xs ${mutedText}`}>Loading preview...</p>
                ) : activeTab.kind === "pdf" || activeTab.kind === "image" ? (
                  <img src={activeTab.data} alt={activeTab.name} className="max-h-[68vh] rounded-lg shadow-xl" />
                ) : activeTab.kind === "text" ? (
                  <pre className="w-full text-xs whitespace-pre-wrap font-mono p-4 rounded-xl bg-black/30 max-h-[65vh] overflow-auto">
                    {activeTab.data}
                  </pre>
                ) : (
                  <div className="text-center space-y-3">
                    <p className="text-sm font-semibold">Office document ready</p>
                    <p className={`text-xs ${mutedText}`}>Click "Open Externally" above to view {activeTab.name} in its native app.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
