import { useState } from "react";
import { Calendar, Clock, DollarSign, ChevronDown, FileText, HelpCircle, Wheat } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SubMenuItem {
  label: string;
  chatMessage: string;
}

interface Announcement {
  type: string;
  icon: React.ElementType;
  title: string;
  message: string;
  priority: string;
  subMenu?: SubMenuItem[];
}

interface AnnouncementCardProps {
  onSendToChat?: (message: string) => void;
}

export function AnnouncementCard({ onSendToChat }: AnnouncementCardProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const announcements: Announcement[] = [
    {
      type: "payment",
      icon: Calendar,
      title: "Cancelación de facturas",
      message: "Son procesados de forma semanal los días jueves al finalizar el día.",
      priority: "high",
      subMenu: [
        { label: "Ver cronograma de pagos", chatMessage: "Quiero ver el cronograma de pagos de facturas" },
        { label: "Consultar estado de factura", chatMessage: "Quiero consultar el estado de mi factura" },
        { label: "Requisitos de facturación", chatMessage: "Cuáles son los requisitos de facturación" }
      ]
    },
    {
      type: "deadline",
      icon: FileText,
      title: "Entrega de Facturas",
      message: "La recepción de facturas es hasta el 25 de cada mes.",
      priority: "urgent",
      subMenu: [
        { label: "Documentos requeridos", chatMessage: "Qué documentos se requieren para entregar facturas" },
        { label: "Formato de factura", chatMessage: "Cuál es el formato correcto de factura" },
        { label: "Dónde entregar", chatMessage: "Dónde debo entregar mis facturas" }
      ]
    },
    {
      type: "advance",
      icon: DollarSign,
      title: "Pago de anticipos",
      message: "Los anticipos se pagan los días Lunes y Miércoles.",
      priority: "high",
      subMenu: [
        { label: "Solicitar anticipo", chatMessage: "Quiero solicitar un anticipo" },
        { label: "Ver anticipos pendientes", chatMessage: "Quiero ver mis anticipos pendientes" },
        { label: "Política de anticipos", chatMessage: "Cuál es la política de anticipos" }
      ]
    },
    {
      type: "soya",
      icon: Wheat,
      title: "Venta de Soya",
      message: "Información sobre venta de soya disponible.",
      priority: "normal"
    },
    {
      type: "schedule",
      icon: Clock,
      title: "Horario de Atención",
      message: "Lunes a Viernes: 8:00 AM - 5:00 PM",
      priority: "normal"
    }
  ];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-destructive text-destructive-foreground";
      case "high":
        return "bg-accent text-accent-foreground";
      default:
        return "bg-primary text-primary-foreground";
    }
  };

  const toggleExpand = (index: number) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  const handleSubMenuClick = (chatMessage: string) => {
    if (onSendToChat) {
      onSendToChat(chatMessage);
    }
  };

  return (
    <div className="space-y-3">
      {announcements.map((announcement, index) => {
        const Icon = announcement.icon;
        const isExpanded = expandedIndex === index;
        const hasSubMenu = announcement.subMenu && announcement.subMenu.length > 0;

        return (
          <Card 
            key={index} 
            className={cn(
              "border-2 border-chat-announcement-border bg-chat-announcement transition-all duration-300",
              hasSubMenu && "cursor-pointer hover:border-primary/50"
            )}
            onClick={() => hasSubMenu && toggleExpand(index)}
          >
            <CardContent className="p-3">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-full bg-primary/10">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-sm">{announcement.title}</h4>
                    <Badge className={`text-xs ${getPriorityColor(announcement.priority)}`}>
                      {announcement.priority === "urgent" ? "Urgente" : 
                       announcement.priority === "high" ? "Importante" : "Info"}
                    </Badge>
                    {hasSubMenu && (
                      <ChevronDown 
                        className={cn(
                          "w-4 h-4 text-muted-foreground ml-auto transition-transform duration-300",
                          isExpanded && "rotate-180"
                        )} 
                      />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground whitespace-pre-line">
                    {announcement.message}
                  </p>
                </div>
              </div>
              
              {/* Submenu */}
              {hasSubMenu && (
                <div 
                  className={cn(
                    "overflow-hidden transition-all duration-300 ease-in-out",
                    isExpanded ? "max-h-48 mt-3 pt-3 border-t border-border/50" : "max-h-0"
                  )}
                >
                  <div className="flex flex-col gap-2">
                    {announcement.subMenu?.map((item, subIndex) => (
                      <Button
                        key={subIndex}
                        variant="ghost"
                        size="sm"
                        className="justify-start text-xs h-8 hover:bg-primary/10 hover:text-primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSubMenuClick(item.chatMessage);
                        }}
                      >
                        <HelpCircle className="w-3 h-3 mr-2" />
                        {item.label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
