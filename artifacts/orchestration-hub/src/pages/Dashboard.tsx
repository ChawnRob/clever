import { useState } from "react";
import { UserButton } from "@clerk/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useGetMe,
  useGetPlan,
  useListConnections,
  useCreateConnection,
  useUpdateConnection,
  useDeleteConnection,
  useCreateCheckout,
  useCreateBillingPortal,
  checkConnectionHealth,
  runConnectionAction,
  getListConnectionsQueryKey,
  type Connection,
  type ConnectionHealth,
  type ActionResult,
} from "@workspace/api-client-react";
import {
  Server,
  Activity,
  Trash2,
  Plus,
  Loader2,
  CheckCircle2,
  XCircle,
  Play,
  CreditCard,
  ShieldCheck,
  Pencil,
  ExternalLink,
  X,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CONNECTABLE_TOOLS, getTool, KIND_ACTIONS } from "@/lib/catalog";

function DashboardHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Server className="h-4 w-4 text-white" />
          </div>
          <span className="font-mono text-lg font-bold uppercase tracking-tight text-foreground">
            Clever
          </span>
        </div>
        <UserButton />
      </div>
    </header>
  );
}

function Paywall() {
  const { data: plan } = useGetPlan();
  const { toast } = useToast();
  const checkout = useCreateCheckout();

  const amount =
    plan && plan.amount != null
      ? new Intl.NumberFormat("fr-FR", {
          style: "currency",
          currency: (plan.currency ?? "eur").toUpperCase(),
        }).format(plan.amount / 100)
      : null;

  const handleCheckout = () => {
    checkout.mutate(undefined, {
      onSuccess: (data) => {
        if (data.url) window.location.href = data.url;
      },
      onError: () => {
        toast({
          title: "Paiement indisponible",
          description:
            "La facturation n'est pas encore configurée. Réessayez plus tard.",
          variant: "destructive",
        });
      },
    });
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
        <ShieldCheck className="h-7 w-7 text-primary" />
      </div>
      <h1 className="mb-2 font-mono text-2xl font-bold text-foreground">
        Passez à Clever Pro
      </h1>
      <p className="mb-8 text-muted-foreground">
        Connectez et pilotez tous vos outils open-source auto-hébergés depuis un
        seul tableau de bord. Abonnement mensuel, résiliable à tout moment.
      </p>
      <div className="mb-8 w-full rounded-2xl border border-border bg-card p-6">
        <div className="mb-1 font-mono text-3xl font-bold text-foreground">
          {amount ?? "—"}
          {amount && (
            <span className="text-base font-normal text-muted-foreground">
              {" "}
              / mois
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {plan?.productName ?? "Clever Pro"}
        </p>
      </div>
      <Button
        size="lg"
        className="w-full"
        onClick={handleCheckout}
        disabled={checkout.isPending}
      >
        {checkout.isPending ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <CreditCard className="mr-2 h-4 w-4" />
        )}
        S'abonner maintenant
      </Button>
    </div>
  );
}

function HealthBadge({
  health,
  loading,
}: {
  health: ConnectionHealth | undefined;
  loading: boolean;
}) {
  if (loading && !health) {
    return (
      <Badge variant="secondary" className="gap-1">
        <Loader2 className="h-3 w-3 animate-spin" />
        Vérification…
      </Badge>
    );
  }
  if (!health) return null;
  if (health.reachable) {
    return (
      <Badge className="gap-1 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/15">
        <CheckCircle2 className="h-3 w-3" />
        En ligne{health.latencyMs != null ? ` · ${health.latencyMs} ms` : ""}
      </Badge>
    );
  }
  return (
    <Badge variant="destructive" className="gap-1">
      <XCircle className="h-3 w-3" />
      Hors ligne
    </Badge>
  );
}

function EditConnectionForm({
  connection,
  onDone,
}: {
  connection: Connection;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updateConn = useUpdateConnection();
  const [label, setLabel] = useState(connection.label);
  const [baseUrl, setBaseUrl] = useState(connection.baseUrl);
  const [apiKey, setApiKey] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !baseUrl.trim()) return;
    updateConn.mutate(
      {
        id: connection.id,
        data: {
          label: label.trim(),
          baseUrl: baseUrl.trim(),
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getListConnectionsQueryKey(),
          });
          toast({ title: "Connexion mise à jour" });
          onDone();
        },
        onError: () => {
          toast({
            title: "Mise à jour impossible",
            description: "Vérifiez vos informations et réessayez.",
            variant: "destructive",
          });
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Nom</Label>
          <Input value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>URL de base</Label>
          <Input
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Clé API (laisser vide pour conserver)</Label>
          <Input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={connection.hasCredentials ? "•••••••• (inchangée)" : "Aucune"}
          />
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={updateConn.isPending}>
          {updateConn.isPending ? (
            <Loader2 className="mr-2 h-3 w-3 animate-spin" />
          ) : (
            <Check className="mr-2 h-3 w-3" />
          )}
          Enregistrer
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          <X className="mr-2 h-3 w-3" />
          Annuler
        </Button>
      </div>
    </form>
  );
}

function ConnectionCard({ connection }: { connection: Connection }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const deleteConn = useDeleteConnection();
  const [editing, setEditing] = useState(false);
  const [action, setAction] = useState<string>(
    KIND_ACTIONS[connection.kind]?.[0]?.value ?? "",
  );
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ActionResult | undefined>();

  const tool = getTool(connection.kind);
  const Icon = tool?.icon ?? Server;
  const actions = KIND_ACTIONS[connection.kind] ?? [];

  const {
    data: health,
    isFetching: healthLoading,
    refetch: refetchHealth,
  } = useQuery<ConnectionHealth>({
    queryKey: ["connection-health", connection.id],
    queryFn: () => checkConnectionHealth(connection.id),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    retry: false,
  });

  const handleAction = async () => {
    if (!action) return;
    setRunning(true);
    setResult(undefined);
    try {
      const res = await runConnectionAction(connection.id, { action });
      setResult(res);
      if (!res.ok) {
        toast({
          title: "Action échouée",
          description: res.error ?? "Erreur inconnue",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Action échouée",
        description: "Impossible de joindre l'instance.",
        variant: "destructive",
      });
    } finally {
      setRunning(false);
    }
  };

  const handleDelete = () => {
    deleteConn.mutate(
      { id: connection.id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getListConnectionsQueryKey(),
          });
          toast({ title: "Connexion supprimée" });
        },
      },
    );
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <Icon className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate font-semibold text-foreground">
                {connection.label}
              </h3>
              <Badge variant="secondary" className="font-mono text-xs uppercase">
                {tool?.name ?? connection.kind}
              </Badge>
            </div>
            <p className="mt-1 truncate font-mono text-sm text-muted-foreground">
              {connection.baseUrl}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            asChild
            aria-label="Ouvrir l'instance"
          >
            <a
              href={connection.baseUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="h-4 w-4 text-muted-foreground" />
            </a>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setEditing((v) => !v)}
            aria-label="Modifier"
          >
            <Pencil className="h-4 w-4 text-muted-foreground" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDelete}
            disabled={deleteConn.isPending}
            aria-label="Supprimer"
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </div>

      {editing ? (
        <div className="mt-4 border-t border-border pt-4">
          <EditConnectionForm
            connection={connection}
            onDone={() => setEditing(false)}
          />
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <HealthBadge health={health} loading={healthLoading} />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => refetchHealth()}
              disabled={healthLoading}
            >
              {healthLoading ? (
                <Loader2 className="mr-2 h-3 w-3 animate-spin" />
              ) : (
                <Activity className="mr-2 h-3 w-3" />
              )}
              Actualiser
            </Button>
          </div>

          {actions.length > 0 && (
            <div className="mt-4 border-t border-border pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <Select value={action} onValueChange={setAction}>
                  <SelectTrigger className="h-9 w-[220px]">
                    <SelectValue placeholder="Choisir une action" />
                  </SelectTrigger>
                  <SelectContent>
                    {actions.map((a) => (
                      <SelectItem key={a.value} value={a.value}>
                        {a.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" onClick={handleAction} disabled={running}>
                  {running ? (
                    <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                  ) : (
                    <Play className="mr-2 h-3 w-3" />
                  )}
                  Exécuter
                </Button>
              </div>
              {result?.ok && (
                <pre className="mt-3 max-h-56 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs text-muted-foreground">
                  {JSON.stringify(result.data, null, 2)}
                </pre>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function AddConnectionForm() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createConn = useCreateConnection();
  const [kind, setKind] = useState("ollama");
  const [label, setLabel] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");

  const selected = getTool(kind);

  const handlePick = (toolKind: string) => {
    setKind(toolKind);
    const t = getTool(toolKind);
    if (t?.defaultBaseUrl && !baseUrl.trim()) setBaseUrl(t.defaultBaseUrl);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !baseUrl.trim()) return;
    createConn.mutate(
      {
        data: {
          kind,
          label: label.trim(),
          baseUrl: baseUrl.trim(),
          apiKey: apiKey.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getListConnectionsQueryKey(),
          });
          setLabel("");
          setBaseUrl("");
          setApiKey("");
          toast({ title: "Connexion ajoutée" });
        },
        onError: () => {
          toast({
            title: "Impossible d'ajouter la connexion",
            description: "Vérifiez vos informations et réessayez.",
            variant: "destructive",
          });
        },
      },
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-dashed border-border bg-card/50 p-5"
    >
      <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
        <Plus className="h-4 w-4 text-primary" />
        Ajouter une instance
      </h3>

      <Label className="mb-2 block">Choisir un outil</Label>
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CONNECTABLE_TOOLS.map((t) => {
          const Icon = t.icon;
          const active = t.kind === kind;
          return (
            <button
              type="button"
              key={t.kind}
              onClick={() => handlePick(t.kind)}
              className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-colors ${
                active
                  ? "border-primary bg-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${active ? "text-primary" : "text-muted-foreground"}`}
              />
              <span className="text-sm font-medium text-foreground">
                {t.name}
              </span>
              <span className="text-xs text-muted-foreground">
                {t.description}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Nom</Label>
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={`Mon serveur ${selected?.name ?? ""}`.trim()}
          />
        </div>
        <div className="space-y-1.5">
          <Label>URL de base</Label>
          <Input
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder={selected?.defaultBaseUrl ?? "https://instance.mondomaine.com"}
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>
            Clé API{selected?.needsApiKey ? "" : " (optionnel)"}
          </Label>
          <Input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="••••••••"
          />
        </div>
      </div>
      <Button type="submit" className="mt-4" disabled={createConn.isPending}>
        {createConn.isPending && (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        )}
        Ajouter la connexion
      </Button>
    </form>
  );
}

function ConnectionsView() {
  const { data: connections, isLoading } = useListConnections();
  const { toast } = useToast();
  const portal = useCreateBillingPortal();

  const handlePortal = () => {
    portal.mutate(undefined, {
      onSuccess: (data) => {
        if (data.url) window.location.href = data.url;
      },
      onError: () =>
        toast({
          title: "Portail indisponible",
          variant: "destructive",
        }),
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-mono text-2xl font-bold text-foreground">
            Vos instances
          </h1>
          <p className="text-sm text-muted-foreground">
            Connectez et pilotez vos outils open-source auto-hébergés.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handlePortal}
          disabled={portal.isPending}
        >
          <CreditCard className="mr-2 h-4 w-4" />
          Gérer l'abonnement
        </Button>
      </div>

      <div className="grid gap-4">
        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}
        {connections?.map((c) => (
          <ConnectionCard key={c.id} connection={c} />
        ))}
        <AddConnectionForm />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: account, isLoading } = useGetMe();

  return (
    <div className="min-h-[100dvh] bg-background">
      <DashboardHeader />
      {isLoading ? (
        <div className="flex justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : account?.subscriptionActive ? (
        <ConnectionsView />
      ) : (
        <Paywall />
      )}
    </div>
  );
}
