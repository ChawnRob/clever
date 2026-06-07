import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  SiBitwarden,
  SiCalendly,
  SiFigma,
  SiNotion,
  SiN8N,
  SiZapier,
} from "react-icons/si";
import {
  Server,
  Activity,
  Workflow,
  Network,
  Settings,
  X,
  Code,
  TerminalSquare,
  Database,
  Link as LinkIcon,
  Mic,
  Image as ImageIcon,
  Cpu,
  BrainCircuit,
  MessageSquare,
  Repeat,
  History,
  TestTube,
  Users,
  Search,
  Download,
  Copy,
  Check,
  FileDown,
  Layers,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { flushSync } from "react-dom";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";

// Types
type LayerId = 1 | 2 | 3 | 4 | 5 | 6;

interface Tool {
  id: string;
  name: string;
  categoryBadge: string;
  description: string;
  replaces?: string;
  role: string;
  icon: React.ElementType;
  url?: string;
}

interface Layer {
  id: LayerId;
  name: string;
  color: string;
  tools: Tool[];
}

const LAYERS: Layer[] = [
  {
    id: 1,
    name: "Productivité & Collaboration",
    color: "bg-layer-1",
    tools: [
      {
        id: "bitwarden",
        name: "Bitwarden",
        categoryBadge: "Security",
        description: "Gestionnaire de mots de passe open-source avec chiffrement de bout en bout.",
        replaces: "LastPass / 1Password",
        role: "Sécurise l'ensemble de l'accès aux autres outils.",
        icon: SiBitwarden,
        url: "https://bitwarden.com",
      },
      {
        id: "cal",
        name: "Cal.com",
        categoryBadge: "Scheduling",
        description: "Plateforme de planification de calendrier open-source.",
        replaces: "Calendly",
        role: "Gestion du temps et intégration avec les workflows d'automatisation.",
        icon: SiCalendly,
        url: "https://cal.com",
      },
      {
        id: "penpot",
        name: "Penpot",
        categoryBadge: "Design",
        description: "Outil de design et prototypage collaboratif open-source.",
        replaces: "Figma",
        role: "Conception visuelle des interfaces avant implémentation.",
        icon: SiFigma,
        url: "https://penpot.app",
      },
      {
        id: "appflowy",
        name: "AppFlowy / Affine",
        categoryBadge: "Workspace",
        description: "Alternative open-source pour la prise de notes et la gestion de projet.",
        replaces: "Notion",
        role: "Centre de connaissance et hub documentaire de l'organisation.",
        icon: SiNotion,
        url: "https://appflowy.io",
      },
      {
        id: "plausible",
        name: "Plausible",
        categoryBadge: "Analytics",
        description: "Analytique web légère et respectueuse de la vie privée.",
        replaces: "Google Analytics",
        role: "Suivi du trafic web sans compromettre les données utilisateurs.",
        icon: Activity,
        url: "https://plausible.io",
      },
    ],
  },
  {
    id: 2,
    name: "Automatisation & Intégration",
    color: "bg-layer-2",
    tools: [
      {
        id: "n8n",
        name: "N8N",
        categoryBadge: "Automation",
        description: "Outil d'automatisation de flux de travail puissant et hébergeable.",
        replaces: "Zapier / Make",
        role: "Le système nerveux central qui relie toutes les applications.",
        icon: SiN8N,
        url: "https://n8n.io",
      },
      {
        id: "rest",
        name: "REST API",
        categoryBadge: "Interface",
        description: "Contrat d'interface universel pour les microservices.",
        role: "Permet la communication standardisée entre les différents nœuds.",
        icon: Network,
      },
      {
        id: "ytdlp",
        name: "yt-dlp",
        categoryBadge: "Extraction",
        description: "Outil en ligne de commande pour extraire des médias depuis de multiples plateformes.",
        replaces: "Proprietary downloaders",
        role: "Alimente le pipeline de données avec des médias externes.",
        icon: Server,
        url: "https://github.com/yt-dlp/yt-dlp",
      },
    ],
  },
  {
    id: 3,
    name: "IA & Outils Media",
    color: "bg-layer-3",
    tools: [
      {
        id: "whisper",
        name: "Whisper",
        categoryBadge: "Speech-to-Text",
        description: "Modèle de reconnaissance vocale robuste et multilingue.",
        replaces: "Otter.ai",
        role: "Transcrit l'audio pour alimenter les bases vectorielles et le pipeline ML.",
        icon: Mic,
        url: "https://github.com/openai/whisper",
      },
      {
        id: "fooocus",
        name: "Fooocus",
        categoryBadge: "Image Gen",
        description: "Génération d'images simplifiée basée sur Stable Diffusion.",
        replaces: "Midjourney",
        role: "Création d'assets visuels à la volée ou intégrés dans des workflows.",
        icon: ImageIcon,
        url: "https://github.com/lllyasviel/Fooocus",
      },
      {
        id: "ollama",
        name: "Ollama / SLM",
        categoryBadge: "LLM",
        description: "Exécution locale de grands modèles de langage.",
        replaces: "ChatGPT API / Claude",
        role: "Le cerveau local pour le raisonnement, la génération et l'orchestration.",
        icon: BrainCircuit,
        url: "https://ollama.com",
      },
    ],
  },
  {
    id: 4,
    name: "Infrastructure Dev",
    color: "bg-layer-4",
    tools: [
      {
        id: "python",
        name: "Python + SQL + Bash",
        categoryBadge: "Scripting",
        description: "Trio de langages pour le traitement de données et l'automatisation système.",
        role: "Les fondations de la logique sur mesure et des scripts glue.",
        icon: TerminalSquare,
        url: "https://www.python.org",
      },
      {
        id: "vscode",
        name: "VS Code + CLI",
        categoryBadge: "Environment",
        description: "Environnement de développement extensible et terminal natif.",
        role: "L'interface directe du développeur avec le code et les serveurs.",
        icon: Code,
        url: "https://code.visualstudio.com",
      },
    ],
  },
  {
    id: 5,
    name: "Pipeline ML/AI",
    color: "bg-layer-5",
    tools: [
      {
        id: "active-learning",
        name: "Active Learning",
        categoryBadge: "Pipeline",
        description: "Boucle d'apprentissage continu pour améliorer les modèles au fil du temps.",
        role: "S'assure que les modèles restent pertinents avec de nouvelles données.",
        icon: Repeat,
      },
      {
        id: "tag-vector",
        name: "TAG + Vector DB",
        categoryBadge: "Retrieval",
        description: "Retrieval Augmenté par Graphes et stockage vectoriel.",
        role: "Fournit la mémoire sémantique et relationnelle aux agents IA.",
        icon: Database,
      },
      {
        id: "dvc",
        name: "Data Versioning",
        categoryBadge: "MLOps",
        description: "Système de contrôle de version pour les datasets et modèles ML.",
        role: "Garantit la reproductibilité des expérimentations ML.",
        icon: History,
        url: "https://dvc.org",
      },
      {
        id: "prompt-versioning",
        name: "Prompt Versioning",
        categoryBadge: "Evaluation",
        description: "Itération et tests A/B systématiques sur les prompts.",
        role: "Optimisation de l'interaction avec les LLMs.",
        icon: TestTube,
      },
      {
        id: "fine-tune",
        name: "Fine-tune Domain",
        categoryBadge: "Training",
        description: "Spécialisation des modèles sur des connaissances métier spécifiques.",
        role: "Adaptation des SLMs aux tâches expertes.",
        icon: Cpu,
      },
      {
        id: "memory",
        name: "Context Engine",
        categoryBadge: "Memory",
        description: "Gestion avancée de la mémoire et compression de contexte.",
        role: "Permet aux agents de gérer de longues conversations sans oublier.",
        icon: Search,
      },
    ],
  },
  {
    id: 6,
    name: "Orchestration Patterns",
    color: "bg-layer-6",
    tools: [
      {
        id: "tool-calling",
        name: "Tool Calling",
        categoryBadge: "Pattern",
        description: "Capacité des LLMs à exécuter des fonctions définies (API, scripts).",
        role: "Fait le pont entre le raisonnement IA et l'action concrète.",
        icon: LinkIcon,
      },
      {
        id: "hitl",
        name: "Human-in-the-Loop",
        categoryBadge: "Governance",
        description: "Validation et intervention humaine dans les processus automatisés.",
        role: "Garantit la sécurité et l'alignement éthique des actions critiques.",
        icon: Users,
      },
      {
        id: "multi-agent",
        name: "Multi-Agent Orchestration",
        categoryBadge: "System",
        description: "Système coordonnant plusieurs agents spécialisés.",
        role: "Résout des problèmes complexes via la division du travail.",
        icon: Workflow,
      },
      {
        id: "mcp",
        name: "MCP",
        categoryBadge: "Protocol",
        description: "Model Context Protocol pour standardiser l'accès aux outils.",
        role: "Unifie l'interface entre les LLMs et les outils externes.",
        icon: Settings,
        url: "https://modelcontextprotocol.io",
      },
    ],
  },
];

// Find a tool (and the layer it belongs to) by its id
const findToolById = (
  id: string,
): { tool: Tool; layerId: LayerId } | null => {
  for (const layer of LAYERS) {
    const tool = layer.tools.find((t) => t.id === id);
    if (tool) return { tool, layerId: layer.id };
  }
  return null;
};

export default function Home() {
  const diagramRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [copied, setCopied] = useState(false);

  // Initialize activeLayer from URL query param, falling back to localStorage
  const getInitialLayer = (): LayerId | null => {
    const params = new URLSearchParams(window.location.search);
    const layer = params.get("layer");
    if (layer !== null) {
      const num = Number(layer);
      if (num >= 1 && num <= 6) return num as LayerId;
      return null;
    }
    // No URL param present — restore saved preference from localStorage
    try {
      const stored = localStorage.getItem("activeLayer");
      const num = Number(stored);
      if (num >= 1 && num <= 6) return num as LayerId;
    } catch {
      // localStorage unavailable — ignore
    }
    return null;
  };

  // Resolve a tool id to a Tool, unless it belongs to a layer that would be
  // faded/hidden by the active layer filter (avoids a confusing detached panel).
  const resolveTool = (
    id: string | null,
    initialLayer: LayerId | null,
  ): Tool | null => {
    if (!id) return null;
    const found = findToolById(id);
    if (!found) return null;
    if (initialLayer !== null && found.layerId !== initialLayer) return null;
    return found.tool;
  };

  // Initialize the open tool from the URL query param, falling back to
  // localStorage. URL takes precedence (matching getInitialLayer).
  const getInitialTool = (initialLayer: LayerId | null): Tool | null => {
    const params = new URLSearchParams(window.location.search);
    const urlTool = params.get("tool");
    if (urlTool !== null) {
      // A tool param is present — honor it exclusively, don't fall back
      return resolveTool(urlTool, initialLayer);
    }
    // No URL param present — restore saved preference from localStorage
    try {
      return resolveTool(localStorage.getItem("selectedTool"), initialLayer);
    } catch {
      // localStorage unavailable — ignore
      return null;
    }
  };

  const [activeLayer, setActiveLayer] = useState<LayerId | null>(getInitialLayer);
  const [selectedTool, setSelectedTool] = useState<Tool | null>(() =>
    getInitialTool(getInitialLayer()),
  );

  // Export dialog: which layers the user wants in the exported file, and the
  // target format ("png" or "pdf"). Null means the dialog is closed.
  const [exportFormat, setExportFormat] = useState<"png" | "pdf" | null>(null);
  const [exportSelection, setExportSelection] = useState<Set<LayerId>>(new Set());
  // Display/export order of the layers in the dialog. Defaults to numeric order;
  // users can reorder (up/down) to control slide-deck page sequence ("multi" PDF).
  const [exportOrder, setExportOrder] = useState<LayerId[]>(() =>
    LAYERS.map((l) => l.id),
  );
  // Optional caption/note printed under the PDF header (e.g. client or project name)
  const PDF_CAPTION_MAX = 80;
  const [pdfCaption, setPdfCaption] = useState("");
  // PDF layout: "single" = all selected layers on one tall page (default),
  // "multi" = one selected layer per page (slide-deck mode)
  const [pdfPageMode, setPdfPageMode] = useState<"single" | "multi">("single");
  // In "multi" (slide-deck) mode, prepend a branded title/cover page
  const [pdfIncludeCover, setPdfIncludeCover] = useState(true);
  // PNG export resolution multiplier (1x / 2x / 3x). 2x is a sensible default —
  // crisp on screen without producing an unnecessarily large file.
  const [pngScale, setPngScale] = useState<1 | 2 | 3>(2);
  // When non-null, the diagram renders ONLY these layers (used for capture)
  const [exportRenderLayers, setExportRenderLayers] = useState<LayerId[] | null>(
    null,
  );

  const openExportDialog = useCallback(
    (format: "png" | "pdf") => {
      const initial =
        activeLayer !== null
          ? new Set<LayerId>([activeLayer])
          : new Set<LayerId>(LAYERS.map((l) => l.id));
      setExportSelection(initial);
      setExportOrder(LAYERS.map((l) => l.id));
      setExportFormat(format);
    },
    [activeLayer],
  );

  const toggleExportLayer = useCallback((id: LayerId) => {
    setExportSelection((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAllExportLayers = useCallback(() => {
    setExportSelection((prev) =>
      prev.size === LAYERS.length
        ? new Set<LayerId>()
        : new Set<LayerId>(LAYERS.map((l) => l.id)),
    );
  }, []);

  // Move a selected layer up/down among the other selected layers, controlling
  // the slide-deck page order. Swaps with the nearest selected neighbor so any
  // currently unselected layers in between are skipped over.
  const moveExportLayer = useCallback(
    (id: LayerId, dir: -1 | 1) => {
      setExportOrder((prev) => {
        const idx = prev.indexOf(id);
        if (idx === -1) return prev;
        let j = idx + dir;
        while (j >= 0 && j < prev.length && !exportSelection.has(prev[j])) {
          j += dir;
        }
        if (j < 0 || j >= prev.length) return prev;
        const next = [...prev];
        [next[idx], next[j]] = [next[j], next[idx]];
        return next;
      });
    },
    [exportSelection],
  );

  // Sync active layer to URL and persist the preference to localStorage
  useEffect(() => {
    const url = new URL(window.location.href);
    if (activeLayer !== null) {
      url.searchParams.set("layer", String(activeLayer));
    } else {
      url.searchParams.delete("layer");
    }
    window.history.replaceState({}, "", url.toString());

    try {
      if (activeLayer !== null) {
        localStorage.setItem("activeLayer", String(activeLayer));
      } else {
        localStorage.removeItem("activeLayer");
      }
    } catch {
      // localStorage unavailable — ignore
    }
  }, [activeLayer]);

  // Sync the open tool to the URL (so the panel is shareable/deep-linkable) and
  // persist it to localStorage so it can be restored on the next visit
  useEffect(() => {
    const url = new URL(window.location.href);
    if (selectedTool) {
      url.searchParams.set("tool", selectedTool.id);
    } else {
      url.searchParams.delete("tool");
    }
    window.history.replaceState({}, "", url.toString());

    try {
      if (selectedTool) {
        localStorage.setItem("selectedTool", selectedTool.id);
      } else {
        localStorage.removeItem("selectedTool");
      }
    } catch {
      // localStorage unavailable — ignore
    }
  }, [selectedTool]);

  const handleExportPng = useCallback(async (layerIds: LayerId[], caption = "", scale: 1 | 2 | 3 = 2) => {
    if (!diagramRef.current || layerIds.length === 0) return;
    const sorted = [...layerIds].sort((a, b) => a - b);
    // Collapse whitespace and clamp length so the caption never overflows the band
    // (same sanitization the PDF export uses).
    const cleanCaption = caption
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, PDF_CAPTION_MAX);
    setIsExporting(true);

    // Re-render the diagram showing ONLY the selected layers, then wait for the
    // DOM to flush + paint so html-to-image captures the correct subset.
    flushSync(() => setExportRenderLayers(sorted));
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );

    try {
      const dataUrl = await toPng(diagramRef.current, {
        backgroundColor: "#09090b",
        pixelRatio: scale,
        style: {
          borderRadius: "0",
        },
      });

      // When a caption is supplied, composite the captured diagram below a header
      // band that shows the same caption, mirroring the PDF export. With no
      // caption we keep the raw capture so the layout stays clean.
      let finalUrl = dataUrl;
      if (cleanCaption) {
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () =>
            reject(new Error("Failed to load diagram image"));
          img.src = dataUrl;
        });

        // Caption band must scale with the same multiplier used for the capture
        // above so the header stays proportional to the diagram.
        const bandHeight = 56 * scale;
        const padX = 24 * scale;
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height + bandHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#09090b";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = "#d4d4d8";
          ctx.font = `italic ${15 * scale}px Helvetica, Arial, sans-serif`;
          ctx.textBaseline = "middle";
          ctx.fillText(cleanCaption, padX, bandHeight / 2);
          ctx.drawImage(img, 0, bandHeight);
          finalUrl = canvas.toDataURL("image/png");
        }
      }

      const link = document.createElement("a");
      const layerSuffix =
        sorted.length === LAYERS.length
          ? "-all-layers"
          : sorted.length === 1
            ? `-layer-0${sorted[0]}`
            : `-layers-${sorted.map((id) => `0${id}`).join("-")}`;
      link.download = `orchestration-hub${layerSuffix}.png`;
      link.href = finalUrl;
      link.click();
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setExportRenderLayers(null);
      setIsExporting(false);
    }
  }, []);

  const handleExportPdf = useCallback(
    async (
      layerIds: LayerId[],
      caption = "",
      pageMode: "single" | "multi" = "single",
      includeCover = true,
    ) => {
      if (!diagramRef.current || layerIds.length === 0) return;
      // Preserve the caller's chosen order for slide-deck page sequencing.
      const ordered = [...layerIds];
      // Numeric order is still used for filenames and summary labels so those
      // stay stable regardless of how the user arranged the deck.
      const sorted = [...layerIds].sort((a, b) => a - b);
      // Collapse whitespace and clamp length so the caption never overflows the header
      const cleanCaption = caption
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, PDF_CAPTION_MAX);
      setIsExportingPdf(true);

      // Each "page group" is the set of layers captured together on one page.
      // single -> one page containing every selected layer (existing behavior)
      // multi  -> one page per selected layer (slide-deck mode)
      const pageGroups: LayerId[][] =
        pageMode === "multi" ? ordered.map((id) => [id]) : [sorted];

      // Page geometry (points) — header grows to fit an optional caption line
      const margin = 40;
      const captionLineHeight = 18;
      const headerHeight = 70 + (cleanCaption ? captionLineHeight : 0);
      const pageWidth = 800;
      const contentWidth = pageWidth - margin * 2;
      const footerHeight = 28;

      // Generation date stamp (French format)
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, "0");
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const yyyy = now.getFullYear();
      const generatedAt = `Généré le ${dd}/${mm}/${yyyy}`;

      // Build the accent label for a given group of layers
      const labelForGroup = (group: LayerId[]) => {
        const objs = LAYERS.filter((l) => group.includes(l.id));
        if (group.length === LAYERS.length) return "Toutes les couches";
        if (group.length === 1)
          return `Layer 0${objs[0].id} — ${objs[0].name}`;
        return objs.map((l) => `Layer 0${l.id}`).join("  ·  ");
      };

      // Draws the static branding + the diagram image onto the current page
      const drawPage = (
        doc: jsPDF,
        dataUrl: string,
        imgDisplayHeight: number,
        pageHeight: number,
        layerLabel: string,
      ) => {
        // Dark background
        doc.setFillColor(9, 9, 11);
        doc.rect(0, 0, pageWidth, pageHeight, "F");

        // Logo mark (orange rounded square, matching the brand favicon)
        const logoSize = 26;
        doc.setFillColor(255, 60, 0);
        doc.roundedRect(margin, margin, logoSize, logoSize, 6, 6, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(255, 255, 255);
        doc.text("C", margin + logoSize / 2, margin + logoSize / 2 + 6, {
          align: "center",
        });

        const titleX = margin + logoSize + 14;

        // Title
        doc.setFont("helvetica", "bold");
        doc.setFontSize(26);
        doc.setTextColor(255, 255, 255);
        doc.text("CLEVER", titleX, margin + 22);

        // Generation date (header, right-aligned)
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(161, 161, 170);
        doc.text(generatedAt, pageWidth - margin, margin + 14, {
          align: "right",
        });

        // Subtitle
        doc.setFont("helvetica", "normal");
        doc.setFontSize(12);
        doc.setTextColor(161, 161, 170);
        doc.text(
          "Votre stack souverain — du mot de passe au multi-agent",
          titleX,
          margin + 44,
        );

        // Active layer badge (accent color)
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(110, 231, 183);
        doc.text(layerLabel.toUpperCase(), titleX, margin + 62);

        // Optional caption / note (e.g. project or client name)
        if (cleanCaption) {
          doc.setFont("helvetica", "italic");
          doc.setFontSize(11);
          doc.setTextColor(212, 212, 216);
          doc.text(cleanCaption, titleX, margin + 62 + captionLineHeight);
        }

        // Diagram image
        doc.addImage(
          dataUrl,
          "PNG",
          margin,
          margin + headerHeight,
          contentWidth,
          imgDisplayHeight,
        );

        // Footer
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(113, 113, 122);
        doc.text(
          "Stack 100% open-source · Self-hosted · Souverain",
          margin,
          pageHeight - margin + 4,
        );
      };

      // Draws a branded title/cover page for slide-deck (multi) exports.
      // Lists every included layer so the deck opens like a finished presentation.
      const drawCoverPage = (doc: jsPDF, coverHeight: number) => {
        // Dark background
        doc.setFillColor(9, 9, 11);
        doc.rect(0, 0, pageWidth, coverHeight, "F");

        // Subtle accent rule across the top
        doc.setFillColor(255, 60, 0);
        doc.rect(0, 0, pageWidth, 4, "F");

        // Large logo mark (orange rounded square, matching the brand favicon)
        const logoSize = 56;
        const logoY = margin + 24;
        doc.setFillColor(255, 60, 0);
        doc.roundedRect(margin, logoY, logoSize, logoSize, 12, 12, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(32);
        doc.setTextColor(255, 255, 255);
        doc.text("C", margin + logoSize / 2, logoY + logoSize / 2 + 12, {
          align: "center",
        });

        // Generation date (top-right)
        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        doc.setTextColor(161, 161, 170);
        doc.text(generatedAt, pageWidth - margin, margin + 20, {
          align: "right",
        });

        // Title block
        let cursorY = logoY + logoSize + 64;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(54);
        doc.setTextColor(255, 255, 255);
        doc.text("CLEVER", margin, cursorY);

        cursorY += 30;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(14);
        doc.setTextColor(161, 161, 170);
        doc.text(
          "Votre stack souverain — du mot de passe au multi-agent",
          margin,
          cursorY,
        );

        // Optional caption / note (e.g. project or client name)
        if (cleanCaption) {
          cursorY += 26;
          doc.setFont("helvetica", "italic");
          doc.setFontSize(13);
          doc.setTextColor(212, 212, 216);
          doc.text(cleanCaption, margin, cursorY);
        }

        // Overview heading
        cursorY += 56;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(110, 231, 183);
        const overviewLabel =
          sorted.length === LAYERS.length
            ? "TOUTES LES COUCHES"
            : `${sorted.length} COUCHE${sorted.length > 1 ? "S" : ""} INCLUSE${
                sorted.length > 1 ? "S" : ""
              }`;
        doc.text(overviewLabel, margin, cursorY);

        // List of included layers
        cursorY += 22;
        const includedLayers = LAYERS.filter((l) => sorted.includes(l.id));
        for (const layer of includedLayers) {
          doc.setFont("helvetica", "bold");
          doc.setFontSize(12);
          doc.setTextColor(244, 244, 245);
          doc.text(`Layer 0${layer.id}`, margin, cursorY);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(161, 161, 170);
          doc.text(layer.name, margin + 70, cursorY);
          cursorY += 20;
        }

        // Footer
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(113, 113, 122);
        doc.text(
          "Stack 100% open-source · Self-hosted · Souverain",
          margin,
          coverHeight - margin + 4,
        );
      };

      try {
        let doc: jsPDF | null = null;

        // Slide-deck mode opens with an optional branded cover page
        if (pageMode === "multi" && includeCover) {
          const coverHeight = 600;
          doc = new jsPDF({
            orientation: pageWidth >= coverHeight ? "landscape" : "portrait",
            unit: "pt",
            format: [pageWidth, coverHeight],
          });
          drawCoverPage(doc, coverHeight);
        }

        for (const group of pageGroups) {
          // Re-render the diagram showing ONLY this group's layers, then wait for
          // the DOM to flush + paint so html-to-image captures the correct subset.
          flushSync(() => setExportRenderLayers(group));
          await new Promise<void>((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve()),
            ),
          );

          const dataUrl = await toPng(diagramRef.current!, {
            backgroundColor: "#09090b",
            pixelRatio: 2,
            style: {
              borderRadius: "0",
            },
          });

          // Natural dimensions of the rendered image, to preserve aspect ratio
          const img = new Image();
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () =>
              reject(new Error("Failed to load diagram image"));
            img.src = dataUrl;
          });

          const imgDisplayHeight = contentWidth * (img.height / img.width);
          const pageHeight =
            margin + headerHeight + imgDisplayHeight + footerHeight + margin;
          const orientation =
            pageWidth >= pageHeight ? "landscape" : "portrait";

          if (!doc) {
            doc = new jsPDF({
              orientation,
              unit: "pt",
              format: [pageWidth, pageHeight],
            });
          } else {
            // Each layer can have a different height, so give every page its own size
            doc.addPage([pageWidth, pageHeight], orientation);
          }

          drawPage(
            doc,
            dataUrl,
            imgDisplayHeight,
            pageHeight,
            labelForGroup(group),
          );
        }

        if (!doc) return;

        const allSelected = sorted.length === LAYERS.length;
        const layerSuffix = allSelected
          ? "-all-layers"
          : sorted.length === 1
            ? `-layer-0${sorted[0]}`
            : `-layers-${sorted.map((id) => `0${id}`).join("-")}`;
        const modeSuffix = pageMode === "multi" ? "-slides" : "";
        doc.save(`orchestration-hub${layerSuffix}${modeSuffix}.pdf`);
      } catch (err) {
        console.error("PDF export failed:", err);
      } finally {
        setExportRenderLayers(null);
        setIsExportingPdf(false);
      }
    },
    [],
  );

  const handleCopyLink = useCallback(() => {
    const url = new URL(window.location.href);
    navigator.clipboard.writeText(url.toString()).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden selection:bg-primary selection:text-primary-foreground relative font-sans">
      
      {/* Background elements */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-0 w-full h-[50vh] bg-gradient-to-b from-primary/5 to-transparent"></div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-16 relative z-10">

        {/* Top nav */}
        <nav className="flex items-center justify-between mb-16">
          <span className="font-mono text-lg font-bold uppercase tracking-tight text-primary">
            Clever
          </span>
          <div className="flex items-center gap-2">
            <a
              href={`${import.meta.env.BASE_URL.replace(/\/$/, "")}/sign-in`}
              className="px-4 py-2 rounded-md text-sm font-mono border border-border text-foreground hover:bg-accent transition-colors"
            >
              Se connecter
            </a>
            <a
              href={`${import.meta.env.BASE_URL.replace(/\/$/, "")}/sign-up`}
              className="px-4 py-2 rounded-md text-sm font-mono bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Commencer
            </a>
          </div>
        </nav>

        {/* Header */}
        <header className="mb-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center"
          >
            <div className="inline-flex items-center gap-3 px-3 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-sm font-medium mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              Système Actif
            </div>
            
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-4 text-foreground font-mono uppercase">
              <span className="text-primary">Clever</span>
            </h1>
            
            <h2 className="text-xl md:text-2xl text-muted-foreground mb-6 font-medium">
              Votre stack souverain — du mot de passe au multi-agent
            </h2>
            
            <p className="max-w-2xl text-muted-foreground/80 leading-relaxed mx-auto">
              Un schéma complet d'orchestration d'outils open-source. De la productivité quotidienne aux pipelines d'IA avancés.
            </p>
          </motion.div>
        </header>

        {/* Legend / Filter */}
        <div className="flex flex-wrap justify-center gap-3 mb-6">
          <button
            onClick={() => setActiveLayer(null)}
            className={`px-4 py-2 rounded-md text-sm font-mono border transition-all ${
              activeLayer === null 
                ? "bg-foreground text-background border-foreground shadow-[0_0_15px_rgba(255,255,255,0.1)]" 
                : "bg-card border-border hover:border-muted-foreground/50 text-muted-foreground"
            }`}
            data-testid="filter-all"
          >
            ALL_LAYERS
          </button>
          
          {LAYERS.map((layer) => {
            const isActive = activeLayer === layer.id;
            return (
              <button
                key={layer.id}
                onClick={() => setActiveLayer(layer.id)}
                className={`px-4 py-2 rounded-md text-sm font-mono border transition-all flex items-center gap-2`}
                style={{
                  backgroundColor: isActive ? `var(--color-layer-${layer.id})` : 'var(--card)',
                  borderColor: isActive ? `var(--color-layer-${layer.id})` : 'var(--border)',
                  color: isActive ? '#000' : 'hsl(var(--muted-foreground))',
                  boxShadow: isActive ? `0 0 20px var(--color-layer-${layer.id})` : 'none',
                }}
                data-testid={`filter-layer-${layer.id}`}
              >
                <div 
                  className="w-2 h-2 rounded-full" 
                  style={{ backgroundColor: isActive ? '#000' : `var(--color-layer-${layer.id})` }}
                />
                L{layer.id}
              </button>
            );
          })}
        </div>

        {/* Export / Share toolbar */}
        <div className="flex justify-center gap-3 mb-16">
          <button
            onClick={handleCopyLink}
            data-testid="copy-link-btn"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-mono border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-green-500" />
                <span className="text-green-500">Lien copié !</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copier le lien
              </>
            )}
          </button>

          <button
            onClick={() => openExportDialog("png")}
            disabled={isExporting}
            data-testid="export-png-btn"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-mono border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            {isExporting ? "Export en cours…" : "Exporter PNG"}
          </button>

          <button
            onClick={() => openExportDialog("pdf")}
            disabled={isExportingPdf}
            data-testid="export-pdf-btn"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-mono border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileDown className="w-4 h-4" />
            {isExportingPdf ? "Export en cours…" : "Exporter PDF"}
          </button>
        </div>

        {/* Interactive Architecture Diagram — captured for PNG export */}
        <div ref={diagramRef} className="relative bg-background p-4 rounded-xl">
          {/* Animated Flow Lines (Simplified representation via CSS/SVG) */}
          <div className="absolute inset-0 pointer-events-none opacity-30 z-0">
             {/* We simulate connections with a single SVG covering the area */}
             <svg className="w-full h-full" viewBox="0 0 1000 1000" preserveAspectRatio="none">
               <defs>
                 <linearGradient id="lineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                   <stop offset="0%" stopColor="var(--color-layer-2)" />
                   <stop offset="100%" stopColor="var(--color-layer-3)" />
                 </linearGradient>
                 <linearGradient id="lineGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
                   <stop offset="0%" stopColor="var(--color-layer-3)" />
                   <stop offset="100%" stopColor="var(--color-layer-5)" />
                 </linearGradient>
               </defs>
               <motion.path
                 d="M 500 80 L 500 300 M 200 200 L 200 400 M 800 300 L 800 600 M 350 450 L 650 700 M 150 550 L 850 800"
                 stroke="url(#lineGrad)"
                 strokeWidth="2"
                 strokeDasharray="4 8"
                 fill="none"
                 animate={{ strokeDashoffset: [0, -100] }}
                 transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
               />
               <motion.path
                 d="M 300 600 L 700 900 M 500 700 L 500 950"
                 stroke="url(#lineGrad2)"
                 strokeWidth="1.5"
                 strokeDasharray="3 10"
                 fill="none"
                 animate={{ strokeDashoffset: [0, -80] }}
                 transition={{ duration: 7, repeat: Infinity, ease: "linear", delay: 1 }}
               />
             </svg>
          </div>

          <div className="flex flex-col gap-12 relative z-10">
            {LAYERS.map((layer, layerIndex) => {
              const isExportMode = exportRenderLayers !== null;
              const hiddenForExport =
                isExportMode && !exportRenderLayers.includes(layer.id);
              const isFaded =
                !isExportMode && activeLayer !== null && activeLayer !== layer.id;

              return (
                <motion.div 
                  key={layer.id}
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.5, delay: layerIndex * 0.1 }}
                  className={`transition-opacity duration-500 ${hiddenForExport ? "hidden" : isFaded ? "opacity-20 pointer-events-none grayscale" : "opacity-100"}`}
                >
                  <div className="flex flex-col md:flex-row gap-6 items-start">
                    
                    {/* Layer Label */}
                    <div className="w-full md:w-48 shrink-0 flex items-center md:items-start gap-4">
                      <div 
                        className="w-1.5 h-12 rounded-full hidden md:block" 
                        style={{ backgroundColor: `var(--color-layer-${layer.id})` }}
                      ></div>
                      <div>
                        <div 
                          className="font-mono text-xs mb-1 uppercase tracking-wider"
                          style={{ color: `var(--color-layer-${layer.id})` }}
                        >
                          Layer 0{layer.id}
                        </div>
                        <h3 className="font-semibold text-lg">{layer.name}</h3>
                      </div>
                    </div>
                    
                    {/* Tool Cards */}
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {layer.tools.map((tool) => {
                        const Icon = tool.icon;
                        return (
                          <button
                            key={tool.id}
                            onClick={() => setSelectedTool(tool)}
                            data-testid={`node-${tool.id}`}
                            className="text-left group relative p-5 rounded-xl border border-border bg-card hover:bg-card/80 transition-all overflow-hidden"
                          >
                            {/* Hover effect glow */}
                            <div 
                              className="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-300 pointer-events-none"
                              style={{ backgroundColor: `var(--color-layer-${layer.id})` }}
                            ></div>
                            
                            <div className="flex items-start justify-between mb-4 relative z-10">
                              <div 
                                className="p-2.5 rounded-lg bg-background border border-border"
                                style={{ color: `var(--color-layer-${layer.id})` }}
                              >
                                <Icon className="w-5 h-5" />
                              </div>
                              <Badge variant="outline" className="font-mono text-[10px] bg-background">
                                {tool.categoryBadge}
                              </Badge>
                            </div>
                            
                            <h4 className="font-bold text-foreground mb-1 relative z-10">{tool.name}</h4>
                            <p className="text-xs text-muted-foreground line-clamp-2 relative z-10">{tool.description}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-32 pt-8 border-t border-border text-center text-sm text-muted-foreground font-mono">
          <p>Stack 100% open-source · Self-hosted · Souverain</p>
        </footer>
      </div>

      {/* Export Dialog — pick which layers to include (PNG or PDF) */}
      <AnimatePresence>
        {exportFormat !== null && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setExportFormat(null)}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              role="dialog"
              aria-modal="true"
              data-testid="pdf-export-dialog"
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md bg-card border border-border rounded-xl shadow-2xl z-50 flex flex-col max-h-[85vh]"
            >
              {/* Dialog header */}
              <div className="p-6 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-md bg-muted text-primary">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">
                      {exportFormat === "png"
                        ? "Exporter en PNG"
                        : "Exporter en PDF"}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Sélectionnez les couches à inclure
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setExportFormat(null)}
                  className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="pdf-dialog-close"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Optional caption / note (shared by PNG and PDF exports) */}
              <div className="px-6 pt-4">
                <label
                  htmlFor="pdf-caption"
                  className="block text-xs font-mono text-muted-foreground mb-1.5"
                >
                  Légende (optionnel)
                </label>
                <input
                  id="pdf-caption"
                  type="text"
                  value={pdfCaption}
                  onChange={(e) =>
                    setPdfCaption(e.target.value.slice(0, PDF_CAPTION_MAX))
                  }
                  maxLength={PDF_CAPTION_MAX}
                  placeholder="Nom du projet, du client, ou contexte…"
                  data-testid="pdf-caption-input"
                  className="w-full px-3 py-2 rounded-md text-sm bg-background border border-border text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary/60 transition-colors"
                />
                <span className="block text-right text-[10px] font-mono text-muted-foreground/70 mt-1">
                  {pdfCaption.length} / {PDF_CAPTION_MAX}
                </span>

                {/* Image quality / resolution multiplier (PNG only) */}
                {exportFormat === "png" && (
                  <>
                    <label className="block text-xs font-mono text-muted-foreground mt-3 mb-1.5">
                      Qualité de l'image
                    </label>
                    <div
                      role="radiogroup"
                      aria-label="Qualité de l'image PNG"
                      className="grid grid-cols-3 gap-2"
                    >
                      {([
                        { value: 1, label: "1x", hint: "Léger" },
                        { value: 2, label: "2x", hint: "Recommandé" },
                        { value: 3, label: "3x", hint: "Impression" },
                      ] as const).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={pngScale === opt.value}
                          onClick={() => setPngScale(opt.value)}
                          data-testid={`png-scale-${opt.value}`}
                          className={`flex flex-col items-start gap-0.5 p-3 rounded-lg border text-left transition-all ${
                            pngScale === opt.value
                              ? "border-primary/40 bg-primary/5"
                              : "border-border bg-background hover:border-muted-foreground/40"
                          }`}
                        >
                          <span className="text-sm font-medium">{opt.label}</span>
                          <span className="text-[10px] text-muted-foreground leading-tight">
                            {opt.hint}
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {/* Page layout: single tall page vs. one layer per page (PDF only) */}
                {exportFormat === "pdf" && (
                  <>
                    <label className="block text-xs font-mono text-muted-foreground mt-3 mb-1.5">
                      Mise en page
                    </label>
                    <div
                      role="radiogroup"
                      aria-label="Mise en page du PDF"
                      className="grid grid-cols-2 gap-2"
                    >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={pdfPageMode === "single"}
                      onClick={() => setPdfPageMode("single")}
                      data-testid="pdf-mode-single"
                      className={`flex flex-col items-start gap-0.5 p-3 rounded-lg border text-left transition-all ${
                        pdfPageMode === "single"
                          ? "border-primary/40 bg-primary/5"
                          : "border-border bg-background hover:border-muted-foreground/40"
                      }`}
                    >
                      <span className="text-sm font-medium">Page unique</span>
                      <span className="text-[10px] text-muted-foreground leading-tight">
                        Toutes les couches sur une page
                      </span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={pdfPageMode === "multi"}
                      onClick={() => setPdfPageMode("multi")}
                      data-testid="pdf-mode-multi"
                      className={`flex flex-col items-start gap-0.5 p-3 rounded-lg border text-left transition-all ${
                        pdfPageMode === "multi"
                          ? "border-primary/40 bg-primary/5"
                          : "border-border bg-background hover:border-muted-foreground/40"
                      }`}
                    >
                      <span className="text-sm font-medium">
                        Une couche par page
                      </span>
                      <span className="text-[10px] text-muted-foreground leading-tight">
                        Idéal pour un diaporama
                      </span>
                    </button>
                    </div>

                    {/* Cover page toggle — only relevant for slide-deck mode */}
                    {pdfPageMode === "multi" && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={pdfIncludeCover}
                        onClick={() => setPdfIncludeCover((v) => !v)}
                        data-testid="pdf-cover-toggle"
                        className="mt-2 w-full flex items-center justify-between gap-3 p-3 rounded-lg border border-border bg-background hover:border-muted-foreground/40 text-left transition-all"
                      >
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">
                            Page de garde
                          </span>
                          <span className="block text-[10px] text-muted-foreground leading-tight">
                            Titre, date et liste des couches
                          </span>
                        </span>
                        <span
                          className={`shrink-0 w-9 h-5 rounded-full p-0.5 transition-colors ${
                            pdfIncludeCover ? "bg-primary" : "bg-muted"
                          }`}
                        >
                          <span
                            className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                              pdfIncludeCover ? "translate-x-4" : "translate-x-0"
                            }`}
                          />
                        </span>
                      </button>
                    )}
                  </>
                )}
              </div>

              {/* Select all toggle */}
              <div className="px-6 pt-2">
                <button
                  onClick={toggleAllExportLayers}
                  data-testid="pdf-select-all"
                  className="text-xs font-mono text-muted-foreground hover:text-foreground transition-colors"
                >
                  {exportSelection.size === LAYERS.length
                    ? "Tout désélectionner"
                    : "Tout sélectionner"}
                </button>
              </div>

              {/* Layer checkboxes */}
              <ScrollArea className="flex-1 px-6 py-4">
                <div className="flex flex-col gap-2">
                  {(() => {
                    // Reordering only changes the output in slide-deck mode, so
                    // surface the controls there. The relative order of selected
                    // layers is what drives the page sequence.
                    const reorderable =
                      exportFormat === "pdf" && pdfPageMode === "multi";
                    const selectedOrdered = exportOrder.filter((id) =>
                      exportSelection.has(id),
                    );
                    return exportOrder.map((layerId) => {
                      const layer = LAYERS.find((l) => l.id === layerId);
                      if (!layer) return null;
                      const checked = exportSelection.has(layer.id);
                      const selIdx = selectedOrdered.indexOf(layer.id);
                      const showReorder = reorderable && checked;
                      const isFirstSelected = selIdx === 0;
                      const isLastSelected =
                        selIdx === selectedOrdered.length - 1;
                      return (
                        <div
                          key={layer.id}
                          className={`flex items-center gap-2 rounded-lg border transition-all ${
                            checked
                              ? "border-primary/40 bg-primary/5"
                              : "border-border bg-background hover:border-muted-foreground/40"
                          }`}
                        >
                          <button
                            onClick={() => toggleExportLayer(layer.id)}
                            data-testid={`pdf-layer-${layer.id}`}
                            aria-pressed={checked}
                            className="flex flex-1 min-w-0 items-center gap-3 p-3 text-left"
                          >
                            <span
                              className={`shrink-0 w-5 h-5 rounded flex items-center justify-center border transition-colors ${
                                checked
                                  ? "bg-primary border-primary text-primary-foreground"
                                  : "border-border bg-card"
                              }`}
                            >
                              {checked && <Check className="w-3.5 h-3.5" />}
                            </span>
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{
                                backgroundColor: `var(--color-layer-${layer.id})`,
                              }}
                            />
                            <span className="min-w-0">
                              <span
                                className="block font-mono text-[10px] uppercase tracking-wider"
                                style={{
                                  color: `var(--color-layer-${layer.id})`,
                                }}
                              >
                                Layer 0{layer.id}
                              </span>
                              <span className="block text-sm font-medium truncate">
                                {layer.name}
                              </span>
                            </span>
                          </button>
                          {showReorder && (
                            <div className="flex flex-col shrink-0 pr-2">
                              <button
                                type="button"
                                onClick={() => moveExportLayer(layer.id, -1)}
                                disabled={isFirstSelected}
                                data-testid={`pdf-layer-move-up-${layer.id}`}
                                aria-label={`Monter ${layer.name}`}
                                className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                              >
                                <ChevronUp className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveExportLayer(layer.id, 1)}
                                disabled={isLastSelected}
                                data-testid={`pdf-layer-move-down-${layer.id}`}
                                aria-label={`Descendre ${layer.name}`}
                                className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                              >
                                <ChevronDown className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
              </ScrollArea>

              {/* Dialog footer */}
              <div className="p-6 border-t border-border flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground font-mono">
                  {exportSelection.size} / {LAYERS.length} sélectionnée
                  {exportSelection.size > 1 ? "s" : ""}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setExportFormat(null)}
                    data-testid="pdf-dialog-cancel"
                    className="px-4 py-2 rounded-md text-sm font-mono border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={() => {
                      const layers = exportOrder.filter((id) =>
                        exportSelection.has(id),
                      );
                      const format = exportFormat;
                      const caption = pdfCaption;
                      const mode = pdfPageMode;
                      const includeCover = pdfIncludeCover;
                      const scale = pngScale;
                      setExportFormat(null);
                      if (format === "png") {
                        handleExportPng(layers, caption, scale);
                      } else {
                        handleExportPdf(layers, caption, mode, includeCover);
                      }
                    }}
                    disabled={exportSelection.size === 0}
                    data-testid="pdf-dialog-export"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-mono border border-primary bg-primary text-primary-foreground hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {exportFormat === "png" ? (
                      <Download className="w-4 h-4" />
                    ) : (
                      <FileDown className="w-4 h-4" />
                    )}
                    Exporter
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Detail Panel */}
      <AnimatePresence>
        {selectedTool && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedTool(null)}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full max-w-md bg-card border-l border-border shadow-2xl z-50 flex flex-col"
            >
              <div className="p-6 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-md bg-muted">
                    {selectedTool.icon && React.createElement(selectedTool.icon, { className: "w-6 h-6 text-primary" })}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{selectedTool.name}</h2>
                    <Badge variant="secondary" className="font-mono text-xs mt-1">
                      {selectedTool.categoryBadge}
                    </Badge>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedTool(null)}
                  className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="close-panel"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <ScrollArea className="flex-1 p-6">
                <div className="space-y-8">
                  <section>
                    <h3 className="text-sm font-mono text-muted-foreground mb-3 uppercase tracking-wider flex items-center gap-2">
                      <TerminalSquare className="w-4 h-4" /> Description
                    </h3>
                    <p className="text-foreground leading-relaxed">
                      {selectedTool.description}
                    </p>
                  </section>

                  {selectedTool.replaces && (
                    <section>
                      <h3 className="text-sm font-mono text-muted-foreground mb-3 uppercase tracking-wider flex items-center gap-2">
                        <Repeat className="w-4 h-4" /> Remplace
                      </h3>
                      <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive-foreground">
                        <span className="line-through opacity-70 mr-2">Propriétaire:</span>
                        <span className="font-semibold">{selectedTool.replaces}</span>
                      </div>
                    </section>
                  )}

                  <section>
                    <h3 className="text-sm font-mono text-muted-foreground mb-3 uppercase tracking-wider flex items-center gap-2">
                      <Network className="w-4 h-4" /> Rôle dans la Stack
                    </h3>
                    <div className="p-4 rounded-md bg-muted border border-border text-sm leading-relaxed">
                      {selectedTool.role}
                    </div>
                  </section>

                  {selectedTool.url && (
                    <section className="pt-4">
                      <a
                        href={selectedTool.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-3 px-4 rounded-md bg-primary text-primary-foreground font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                      >
                        <Code className="w-4 h-4" />
                        <span>→ Visiter le site officiel</span>
                      </a>
                    </section>
                  )}
                </div>
              </ScrollArea>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
