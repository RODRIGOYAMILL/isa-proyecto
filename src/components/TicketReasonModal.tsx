import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileText, CreditCard, UserX, HelpCircle, AlertCircle, Settings } from "lucide-react";

interface TicketReasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectReason: (reason: string) => void;
}

export function TicketReasonModal({ isOpen, onClose, onSelectReason }: TicketReasonModalProps) {
  const reasons = [
    {
      id: "factura-problema",
      label: "Problema con Factura",
      icon: FileText,
      description: "No encuentro mi factura o tiene errores"
    },
    {
      id: "anticipo-problema",
      label: "Problema con Anticipo",
      icon: CreditCard,
      description: "Consultas sobre pagos adelantados"
    },
    {
      id: "acceso-cuenta",
      label: "Problema de Acceso",
      icon: UserX,
      description: "No puedo acceder a mi cuenta"
    },
    {
      id: "error-sistema",
      label: "Error del Sistema",
      icon: AlertCircle,
      description: "Fallo técnico o error en la plataforma"
    },
    {
      id: "configuracion",
      label: "Configuración",
      icon: Settings,
      description: "Necesito ayuda con ajustes"
    },
    {
      id: "otro",
      label: "Otro Motivo",
      icon: HelpCircle,
      description: "Consulta general o diferente"
    }
  ];

  const handleSelect = (reason: string) => {
    onSelectReason(reason);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Selecciona el Motivo</DialogTitle>
          <DialogDescription>
            Elige la razón de tu consulta para que podamos ayudarte mejor
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3 py-4">
          {reasons.map((reason) => {
            const Icon = reason.icon;
            return (
              <Button
                key={reason.id}
                variant="outline"
                className="h-auto p-4 flex flex-col items-start gap-2 hover:bg-primary/10 hover:border-primary transition-all"
                onClick={() => handleSelect(reason.label)}
              >
                <div className="p-2 rounded-lg bg-primary/10">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-semibold">{reason.label}</div>
                  <div className="text-xs text-muted-foreground mt-1">{reason.description}</div>
                </div>
              </Button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
