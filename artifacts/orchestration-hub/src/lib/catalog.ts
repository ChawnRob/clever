import {
  Bot,
  Workflow,
  BarChart3,
  CalendarClock,
  KeyRound,
  PenTool,
  AudioLines,
  Server,
  type LucideIcon,
} from "lucide-react";

export interface ConnectableTool {
  kind: string;
  name: string;
  category: string;
  description: string;
  icon: LucideIcon;
  defaultBaseUrl?: string;
  needsApiKey?: boolean;
}

/**
 * Catalog of self-hostable open-source tools that can be connected and piloted
 * from the dashboard. Mirrors the public landing catalog, scoped to instances
 * that expose an HTTP API. `kind` is what the backend stores and routes actions
 * on (starter actions currently exist for "ollama" and "n8n").
 */
export const CONNECTABLE_TOOLS: ConnectableTool[] = [
  {
    kind: "ollama",
    name: "Ollama",
    category: "IA & Outils Media",
    description: "Modèles LLM exécutés en local",
    icon: Bot,
    defaultBaseUrl: "http://localhost:11434",
  },
  {
    kind: "n8n",
    name: "n8n",
    category: "Automatisation & Intégration",
    description: "Automatisation de workflows",
    icon: Workflow,
    defaultBaseUrl: "http://localhost:5678",
    needsApiKey: true,
  },
  {
    kind: "plausible",
    name: "Plausible",
    category: "Productivité & Collaboration",
    description: "Analytics web respectueux de la vie privée",
    icon: BarChart3,
    needsApiKey: true,
  },
  {
    kind: "calcom",
    name: "Cal.com",
    category: "Productivité & Collaboration",
    description: "Planification de rendez-vous",
    icon: CalendarClock,
    needsApiKey: true,
  },
  {
    kind: "vaultwarden",
    name: "Vaultwarden / Bitwarden",
    category: "Productivité & Collaboration",
    description: "Gestionnaire de mots de passe",
    icon: KeyRound,
  },
  {
    kind: "penpot",
    name: "Penpot",
    category: "Productivité & Collaboration",
    description: "Design & prototypage open-source",
    icon: PenTool,
  },
  {
    kind: "whisper",
    name: "Whisper",
    category: "IA & Outils Media",
    description: "Transcription audio",
    icon: AudioLines,
  },
  {
    kind: "other",
    name: "Autre instance",
    category: "Générique",
    description: "Toute instance HTTP auto-hébergée",
    icon: Server,
  },
];

export function getTool(kind: string): ConnectableTool | undefined {
  return CONNECTABLE_TOOLS.find((t) => t.kind === kind);
}

/** Starter actions available per tool kind (run server-side via the proxy). */
export const KIND_ACTIONS: Record<string, { value: string; label: string }[]> =
  {
    ollama: [{ value: "list-models", label: "Lister les modèles" }],
    n8n: [
      { value: "list-workflows", label: "Lister les workflows" },
      { value: "list-executions", label: "Lister les exécutions" },
    ],
  };
