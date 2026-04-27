import { useState, useEffect } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Settings, Save, Link, Mail, Eye, EyeOff } from "lucide-react";
import { mockSystemConfig } from "@/data/mockData";
import { api } from "@/services/api";
import { useApiQuery, useApiMutation } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminConfig() {
  const { t } = useLanguage();
  const [config, setConfig] = useState<any>(mockSystemConfig);
  const [synced, setSynced] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const { data: loadedConfig, isLoading } = useApiQuery(
    ["admin","config"], api.admin.getSystemConfig, mockSystemConfig as any
  );

  useEffect(() => {
    if (loadedConfig && !synced) {
      setConfig({ ...mockSystemConfig, ...loadedConfig });
      setSynced(true);
    }
  }, [loadedConfig, synced]);

  const saveMutation = useApiMutation(
    (data: any) => api.admin.updateSystemConfig(data),
    { successMessage: t("updateConfig") + " ✓", invalidateKeys:[["admin","config"]] }
  );

  const fld = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setConfig((c:any) => ({...c, [k]: e.target.value}));

  if (isLoading) return (
    <div className="space-y-6 animate-fade-in">
      <Skeleton className="h-8 w-48"/>
      <div className="grid md:grid-cols-2 gap-6"><Skeleton className="h-48"/><Skeleton className="h-48"/></div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("systemConfiguration")}</h1>
          {config.updated_at && (
            <p className="text-sm text-muted-foreground">{t("lastUpdated")}: {String(config.updated_at).slice(0,10)}</p>
          )}
        </div>
        <Button size="sm" className="gap-1" disabled={saveMutation.isPending}
          onClick={() => {
            // Auto-configure Gmail SMTP if user provided credentials
            const toSave = { ...config };
            if (toSave.smtp_user && toSave.smtp_user.includes('@gmail.com')) {
              toSave.smtp_host = 'smtp.gmail.com';
              toSave.smtp_port = 587;
              if (!toSave.smtp_from) toSave.smtp_from = toSave.smtp_user;
            }
            saveMutation.mutate(toSave);
          }}>
          <Save className="h-4 w-4"/> {saveMutation.isPending ? "..." : t("save")}
        </Button>
      </div>

      <div className="grid md:grid-cols-2 gap-6">

        {/* Minimum de mots */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Settings className="h-4 w-4"/> {t("minimumWordsPerReport")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input type="number" min={100}
              value={config.minimum_words_per_report || 3000}
              onChange={e => setConfig((c:any) => ({...c, minimum_words_per_report: parseInt(e.target.value)||0}))}
            />
            <p className="text-xs text-muted-foreground">{t("reportsAutoRejected")}</p>
          </CardContent>
        </Card>

        {/* Seuils de plagiat */}
        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">{t("thresholds")}</CardTitle></CardHeader>
          <CardContent className="space-y-6">
            {[
              { key:"lexical_threshold",    label:t("lexicalThreshold"),    color:"text-primary" },
              { key:"semantic_threshold",   label:t("semanticThreshold"),   color:"text-accent" },
              { key:"structural_threshold", label:t("structuralThreshold"), color:"text-yellow-500" },
            ].map(({key,label,color}) => (
              <div key={key}>
                <div className="flex justify-between mb-2">
                  <Label>{label}</Label>
                  <span className={`text-sm font-mono font-bold ${color}`}>{config[key] || 30}%</span>
                </div>
                <Slider
                  value={[config[key] || 30]}
                  onValueChange={([v]) => setConfig((c:any) => ({...c, [key]: v}))}
                  max={100} step={1}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Au-dessus de ce seuil, un segment suspect est signalé dans le rapport d'analyse.
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* URL du modèle (info seulement, l'enseignant la saisit à l'analyse) */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Link className="h-4 w-4 text-primary"/> URL du Modèle IA (localtunnel)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Dernière URL utilisée</Label>
              <Input
                value={config.model_api_url || ""}
                onChange={fld("model_api_url")}
                placeholder="https://xxxx.loca.lt"
                className="font-mono text-sm"
              />
            </div>
            <div className="rounded-lg bg-blue-500/10 border border-blue-500/20 p-3 text-xs text-blue-700 dark:text-blue-300 space-y-1">
              <p className="font-medium">Comment ça marche :</p>
              <p>1. Lance le notebook Colab — une URL du type <code>https://xxxx.loca.lt</code> est générée.</p>
              <p>2. <strong>Ouvre cette URL dans ton navigateur</strong> une fois pour confirmer (page localtunnel).</p>
              <p>3. L'enseignant colle l'URL dans la fenêtre d'analyse — elle est sauvegardée automatiquement ici.</p>
              <p>4. L'URL change à chaque nouvelle session Colab.</p>
            </div>
          </CardContent>
        </Card>

        {/* Configuration email */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Mail className="h-4 w-4 text-primary"/> Notifications Email automatiques
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
              Les étudiants reçoivent un email automatique quand l'enseignant valide ou refuse leur rapport.
              Configurez ci-dessous un compte Gmail pour l'envoi.
            </div>

            <div className="space-y-1.5">
              <Label>Adresse Gmail expéditeur</Label>
              <Input
                value={config.smtp_user || ""}
                onChange={fld("smtp_user")}
                placeholder="votre.adresse@gmail.com"
                type="email"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="flex items-center justify-between">
                Mot de passe d'application Gmail
                <button type="button" onClick={() => setShowPass(p => !p)}
                  className="text-muted-foreground hover:text-foreground">
                  {showPass ? <EyeOff className="h-3.5 w-3.5"/> : <Eye className="h-3.5 w-3.5"/>}
                </button>
              </Label>
              <Input
                value={config.smtp_pass || ""}
                onChange={fld("smtp_pass")}
                type={showPass ? "text" : "password"}
                placeholder="xxxx xxxx xxxx xxxx"
                className="font-mono"
              />
            </div>

            <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-700 dark:text-amber-300 space-y-1">
              <p className="font-medium">⚠️ Obtenir un mot de passe d'application Gmail :</p>
              <p>1. Compte Google → <strong>Sécurité</strong></p>
              <p>2. Activer <strong>Validation en 2 étapes</strong></p>
              <p>3. <strong>Mots de passe des applications</strong> → créer "PlagioDetect"</p>
              <p>4. Copier le code généré (16 caractères) ici</p>
            </div>

            {/* Champs SMTP cachés avec valeurs par défaut Gmail */}
            <input type="hidden" value="smtp.gmail.com" onChange={() => {}}/>
            {/* On force Gmail dans le config au save */}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
