import { useState, useEffect } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { isApiOffline, onApiStatusChange } from "@/hooks/useApiQuery";
import { AlertTriangle, X } from "lucide-react";

export default function ApiStatusBanner() {
  const { language } = useLanguage();
  const [offline, setOffline] = useState(isApiOffline());
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    return onApiStatusChange(() => {
      setOffline(isApiOffline());
      if (!isApiOffline()) setDismissed(false);
    });
  }, []);

  if (!offline || dismissed) return null;

  const message =
    language === "fr"
      ? "Backend non connecté – affichage des données de démo"
      : "Backend not connected – displaying demo data";

  return (
    <div className="bg-warning/15 border-b border-warning/30 px-4 py-2 flex items-center justify-between gap-2 text-sm">
      <div className="flex items-center gap-2 text-warning">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      <button onClick={() => setDismissed(true)} className="text-muted-foreground hover:text-foreground">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
