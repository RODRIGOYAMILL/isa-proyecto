import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FileText, AlertCircle, CheckCircle, Clock, DollarSign, TrendingUp } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { useLanguage } from "@/contexts/LanguageContext";

interface InvoiceCardProps {
  invoiceNumber: string;
  status: "emitida" | "aprobado recepcion" | "contabilizada" | "rechazada";
  nit: string;
  description: string;
  amount?: number;
  advance?: number;
  pendingBalance?: number;
  currency?: "BOB" | "PEN";
}

export function InvoiceCard({
  invoiceNumber,
  status,
  nit,
  description,
  amount,
  advance,
  pendingBalance,
  currency = "BOB"
}: InvoiceCardProps) {
  const { t } = useLanguage();
  
  const getCurrencySymbol = (curr: string) => {
    return curr === "PEN" ? "S/" : "Bs";
  };
  
  const getStatusConfig = (status: string) => {
    switch (status) {
      case "emitida":
        return {
          color: "bg-blue-500/10 text-blue-500 border-blue-500/20",
          icon: FileText,
          label: "Emitida",
          bgGradient: "from-blue-500/5 to-blue-500/0"
        };
      case "aprobado recepcion":
        return {
          color: "bg-warning/10 text-warning border-warning/20",
          icon: Clock,
          label: "Aprobado Recepción",
          bgGradient: "from-warning/5 to-warning/0"
        };
      case "contabilizada":
        return {
          color: "bg-success/20 text-success border-success/30 text-lg font-bold",
          icon: CheckCircle,
          label: "CONTABILIZADA",
          bgGradient: "from-success/10 to-success/5"
        };
      case "rechazada":
        return {
          color: "bg-error/10 text-error border-error/20",
          icon: AlertCircle,
          label: "Rechazada",
          bgGradient: "from-error/5 to-error/0"
        };
      default:
        return {
          color: "bg-muted text-muted-foreground border-border",
          icon: FileText,
          label: "Desconocido",
          bgGradient: "from-muted/5 to-muted/0"
        };
    }
  };

  const statusConfig = getStatusConfig(status);
  const StatusIcon = statusConfig.icon;

  // If only status is needed (no amount), show simplified card
  const isStatusOnly = !amount;

  if (isStatusOnly) {
    return (
      <Card className="w-full max-w-md mx-auto shadow-lg border-2 overflow-hidden bg-gradient-to-br from-card to-card/90">
        <div className={`h-2 bg-gradient-to-r ${statusConfig.bgGradient}`} />
        <CardContent className="p-6 flex flex-col items-center gap-4">
          <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
            <FileText className="w-8 h-8 text-primary" />
          </div>
          <div className="text-center">
            <p className="text-sm text-muted-foreground font-medium">{t("invoice.number")}</p>
            <p className="text-2xl font-bold text-foreground">#{invoiceNumber}</p>
          </div>
          <Badge className={`${statusConfig.color} px-4 py-2 gap-2 text-base font-bold`}>
            <StatusIcon className="w-4 h-4" />
            {statusConfig.label}
          </Badge>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto shadow-lg border-2 overflow-hidden bg-gradient-to-br from-card to-card/90">
      <div className={`h-1 bg-gradient-to-r ${statusConfig.bgGradient}`} />
      
      <CardHeader className="pb-4 space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20">
              <FileText className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">{t("invoice.number")}</p>
              <p className="text-2xl font-bold text-foreground">#{invoiceNumber}</p>
            </div>
          </div>
          
          <Badge className={`${statusConfig.color} px-3 py-1.5 gap-1.5 font-semibold`}>
            <StatusIcon className="w-3.5 h-3.5" />
            {statusConfig.label}
          </Badge>
        </div>
        
        <div className="space-y-2 pt-2">
          <div className="flex flex-col gap-1">
            <p className="text-xs text-muted-foreground font-medium">{t("invoice.nit")}</p>
            <p className="text-base font-semibold text-foreground">{nit}</p>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs text-muted-foreground font-medium">{t("invoice.description")}</p>
            <p className="text-sm text-foreground leading-relaxed">{description}</p>
          </div>
        </div>
      </CardHeader>

      <Separator className="mx-6" />
      
      <CardContent className="pt-5 pb-6 space-y-4">
        {amount && (
          <>
            <div className="p-4 rounded-xl bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <DollarSign className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm font-medium text-muted-foreground">{t("invoice.amount")}</span>
                </div>
                <span className="text-2xl font-bold text-foreground">{getCurrencySymbol(currency)} {amount.toLocaleString()}</span>
              </div>
            </div>
            
            {advance && (
              <div className="p-4 rounded-xl bg-gradient-to-br from-success/5 to-success/10 border border-success/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-success/10">
                      <TrendingUp className="w-4 h-4 text-success" />
                    </div>
                    <span className="text-sm font-medium text-muted-foreground">{t("invoice.advance")}</span>
                  </div>
                  <span className="text-xl font-bold text-success">{getCurrencySymbol(currency)} {advance.toLocaleString()}</span>
                </div>
              </div>
            )}
            
            {pendingBalance && (
              <div className="p-4 rounded-xl bg-gradient-to-br from-error/5 to-error/10 border border-error/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-error/10">
                      <Clock className="w-4 h-4 text-error" />
                    </div>
                    <span className="text-sm font-medium text-muted-foreground">{t("invoice.pending")}</span>
                  </div>
                  <span className="text-xl font-bold text-error">{getCurrencySymbol(currency)} {pendingBalance.toLocaleString()}</span>
                </div>
              </div>
            )}

            {advance && amount && (
              <div className="mt-4 p-3 rounded-lg bg-muted/50">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Progreso de Pago</span>
                  <span className="font-semibold">{Math.round((advance / amount) * 100)}%</span>
                </div>
                <div className="mt-2 h-2 bg-background rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-primary to-success transition-all duration-500"
                    style={{ width: `${(advance / amount) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}