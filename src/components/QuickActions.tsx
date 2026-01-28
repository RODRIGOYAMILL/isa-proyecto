import { FileText, CreditCard, UserPlus, HelpCircle, Play, Link2, Search } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

interface QuickActionsProps {
  onActionSelect: (action: string) => void;
  providerType?: "transporte" | "compra" | "servicio";
  showHelpButton?: boolean;
  onOpenSearch?: () => void;
}

export function QuickActions({ onActionSelect, providerType = "compra", showHelpButton = false, onOpenSearch }: QuickActionsProps) {
  const { t } = useLanguage();
  
  // Hide advance button for service providers
  const showAdvanceButton = providerType !== "servicio";
  
  const actions = [
    {
      id: "busqueda-avanzada",
      label: "Búsqueda Avanzada",
      icon: Search,
      description: "Buscar facturas con filtros",
      isSearch: true
    },
    {
      id: "consultar-factura",
      label: t("quickActions.invoice"),
      icon: FileText,
      description: t("quickActions.invoiceDesc")
    },
    ...(showAdvanceButton ? [{
      id: "consultar-anticipo",
      label: t("quickActions.advance"),
      icon: CreditCard,
      description: t("quickActions.advanceDesc")
    }] : []),
    {
      id: "crear-usuario",
      label: t("quickActions.createUser"),
      icon: UserPlus,
      description: t("quickActions.createUserDesc")
    },
    ...(showHelpButton ? [{
      id: "ayuda",
      label: t("quickActions.help"),
      icon: HelpCircle,
      description: t("quickActions.helpDesc")
    }] : []),
    {
      id: "videos-tutoriales",
      label: t("quickActions.tutorials"),
      icon: Play,
      description: t("quickActions.tutorialsDesc")
    },
    {
      id: "linktree",
      label: t("quickActions.links"),
      icon: Link2,
      description: t("quickActions.linksDesc")
    }
  ];

  const handleActionClick = (actionId: string, isSearchAction: boolean) => {
    if (isSearchAction && onOpenSearch) {
      onOpenSearch();
    } else if (actionId === "crear-usuario") {
      // Open iProvider login page directly
      window.open("https://iasa-sa.iprovider.la/login.zul", "_blank");
    } else {
      onActionSelect(actionId);
    }
  };

  return (
    <div className="w-full slide-up">
      <h3 className="font-semibold text-sm mb-3 text-center text-primary">{t("quickActions.title")}</h3>
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        {actions.map((action, index) => {
          const Icon = action.icon;
          const isSearchAction = 'isSearch' in action && action.isSearch;
          return (
            <button
              key={action.id}
              className={`press-card group flex flex-col items-center gap-2 p-3 sm:p-4 rounded-2xl bg-card border shadow-sm hover:shadow-md text-center ${
                isSearchAction 
                  ? "border-primary/30 bg-primary/5 hover:border-primary col-span-2" 
                  : "border-border hover:border-primary/50"
              }`}
              onClick={() => handleActionClick(action.id, isSearchAction)}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className={`flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-xl group-active:scale-95 transition-all duration-150 ${
                isSearchAction ? "bg-primary group-active:bg-primary/80" : "bg-primary/10 group-active:bg-primary"
              }`}>
                <Icon className={`w-5 h-5 sm:w-6 sm:h-6 transition-colors duration-150 ${
                  isSearchAction ? "text-primary-foreground" : "text-primary group-active:text-primary-foreground"
                }`} />
              </div>
              <div className="text-xs sm:text-sm font-medium text-foreground leading-tight">{action.label}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}