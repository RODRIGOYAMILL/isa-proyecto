import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketNumber: string;
  reason: string;
}

export function TicketModal({ isOpen, onClose, ticketNumber, reason }: TicketModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto">
        <DialogHeader className="text-center">
          <div className="mx-auto mb-4 w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
            <Ticket className="w-6 h-6 text-primary" />
          </div>
          <DialogTitle className="text-xl font-semibold text-center">
            Ticket Generado
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="bg-accent/50 rounded-lg p-4 text-center">
            <p className="font-medium text-lg text-primary">#{ticketNumber}</p>
            <p className="text-sm text-muted-foreground mt-1">Número de ticket</p>
          </div>
          
          <div className="space-y-2">
            <p className="text-sm font-medium">Motivo:</p>
            <p className="text-sm text-muted-foreground bg-muted/50 rounded p-3">
              {reason}
            </p>
          </div>
          
          <div className="flex items-center gap-2 text-sm text-muted-foreground bg-green-50 border border-green-200 rounded-lg p-3">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span>Nuestro equipo se contactará contigo pronto</span>
          </div>
        </div>
        
        <div className="flex justify-center pt-4">
          <Button onClick={onClose} className="w-full">
            Entendido
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}