import { useState, useCallback, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { api } from "@/lib/api";
import { useChatHistory } from "@/hooks/useChatHistory";

export interface ChatMessage {
  id: string;
  message: string;
  isBot: boolean;
  timestamp: string;
  status?: "sent" | "delivered" | "read";
  type?: "normal" | "error" | "announcement";
  invoiceData?: InvoiceData;
}

export interface InvoiceData {
  number: string;
  status: "emitida" | "aprobado recepcion" | "contabilizada" | "rechazada";
  nit: string;
  description: string;
  amount?: number;
  advance?: number;
  pendingBalance?: number;
  currency?: "BOB" | "PEN";
}

export const useChatBot = () => {
  const { t } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentStep, setCurrentStep] = useState<string>("auth");
  const [invoiceNumber, setInvoiceNumber] = useState<string>("");
  const [invoiceAttempts, setInvoiceAttempts] = useState(0);
  const [advanceAttempts, setAdvanceAttempts] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userNit, setUserNit] = useState<string>("");
  const [userRamo, setUserRamo] = useState<string>("");
  const [userRamoCodigo, setUserRamoCodigo] = useState<string>("");
  const [isTyping, setIsTyping] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [showTicketReasonModal, setShowTicketReasonModal] = useState(false);
  const [ticketData, setTicketData] = useState<{number: string, reason: string}>({number: "", reason: ""});
  const [hasActiveTicket, setHasActiveTicket] = useState(false);
  const [actionCount, setActionCount] = useState(0);
  const [showHelpButton, setShowHelpButton] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const { toast } = useToast();
  
  // Chat history persistence
  const { saveMessage, loadChatHistory, clearChatHistory } = useChatHistory(userNit);

  const trackAction = useCallback(() => {
    setActionCount(prev => prev + 1);
  }, []);

  const addMessage = useCallback((message: string, isBot: boolean = false, type: "normal" | "error" | "announcement" = "normal", invoiceData?: InvoiceData, skipPersist: boolean = false) => {
    const newMessage: ChatMessage = {
      id: Date.now().toString(),
      message,
      isBot,
      type,
      invoiceData,
      timestamp: new Date().toLocaleTimeString("es-ES", { 
        hour: "2-digit", 
        minute: "2-digit" 
      }),
      status: isBot ? undefined : "read"
    };
    
    setMessages(prev => [...prev, newMessage]);
    
    // Persist to Supabase (only if authenticated and not skipping)
    if (!skipPersist && userNit) {
      // SQL Server CHECK constraint: message_type must be text|image|file
      saveMessage(message, isBot, "text");
    }
    
    return newMessage;
  }, [userNit, saveMessage]);

  const simulateInvoiceQuery = useCallback((invoiceNum: string): InvoiceData | null => {
    // Simulación de datos de facturas
    const mockInvoices: Record<string, InvoiceData> = {
      "12345": {
        number: "12345",
        nit: "123456789",
        description: "Servicios de consultoría técnica - Marzo 2025",
        status: "contabilizada",
        amount: 150000,
        advance: 50000,
        pendingBalance: 100000,
        currency: "BOB"
      },
      "67890": {
        number: "67890",
        nit: "987654321",
        description: "Suministro de materiales de construcción",
        status: "aprobado recepcion",
        amount: 200000,
        currency: "PEN"
      },
      "11111": {
        number: "11111",
        nit: "111222333",
        description: "Mantenimiento de equipos industriales",
        status: "rechazada",
        amount: 75000,
        currency: "BOB"
      },
      "22222": {
        number: "22222",
        nit: "444555666",
        description: "Factura de servicios profesionales",
        status: "emitida",
        amount: 95000,
        currency: "BOB"
      }
    };

    return mockInvoices[invoiceNum] || null;
  }, []);

  const getProviderName = useCallback((nit: string): string => {
    // Simulación de nombres de proveedores por NIT
    const mockProviders: Record<string, string> = {
      "123456789": "Juan Carlos Pérez",
      "987654321": "María Isabel González", 
      "111222333": "Carlos Alberto Rodríguez",
      "444555666": "Ana Patricia López"
    };
    
    return mockProviders[nit] || "Proveedor";
  }, []);

  const getProviderType = useCallback((nit: string): "transporte" | "compra" | "servicio" => {
    // Simulación de tipos de proveedores por NIT
    const mockProviderTypes: Record<string, "transporte" | "compra" | "servicio"> = {
      "123456789": "compra",
      "987654321": "transporte", 
      "111222333": "servicio",
      "444555666": "compra"
    };
    
    return mockProviderTypes[nit] || "compra";
  }, []);

  const generateTicket = useCallback((reason: string = "Consulta general") => {
    if (hasActiveTicket) {
      return null; // No generar ticket si ya hay uno activo
    }
    const ticketNumber = `TK-${Date.now().toString().slice(-6)}`;
    setTicketData({ number: ticketNumber, reason });
    setShowTicketModal(true);
    setHasActiveTicket(true);
    return ticketNumber;
  }, [hasActiveTicket]);

  const handleAuthSuccess = useCallback(async (nit: string) => {
    setUserNit(nit);
    // Consultar datos del proveedor desde el backend (SQL Server)
    try {
      const prov = await api.getProveedorSummary(nit);
      if (prov?.codigo_ramo) {
        setUserRamoCodigo(prov.codigo_ramo);
        // En tu esquema SQL actual no existe tabla "ramos"; mostramos el código como referencia.
        setUserRamo(`Ramo ${prov.codigo_ramo}`);
      }
    } catch {
      // Silent fail - ramo data is not critical
    }
    
    // Establecer autenticación DESPUÉS de consultar el ramo
    setIsAuthenticated(true);
    setCurrentStep("announcements");
  }, []);

  const handleAuthTicket = useCallback(() => {
    generateTicket("Exceso de intentos de autenticación");
    addMessage("Se ha generado un ticket de soporte por exceso de intentos de autenticación. Nuestro equipo te contactará pronto.", true, "error");
  }, [generateTicket, addMessage]);

  const restartChat = useCallback(async () => {
    // Clear chat history in Supabase
    if (userNit) {
      await clearChatHistory();
    }
    
    setMessages([]);
    setCurrentStep("auth");
    setIsAuthenticated(false);
    setUserNit("");
    setUserRamo("");
    setUserRamoCodigo("");
    setInvoiceAttempts(0);
    setAdvanceAttempts(0);
    setInvoiceNumber("");
    setHasActiveTicket(false);
    setHistoryLoaded(false);
  }, [userNit, clearChatHistory]);

  const goBack = useCallback(() => {
    // Map of current step to previous step
    const stepHistory: Record<string, string> = {
      "menu": "announcements",
      "invoice-query": "menu",
      "advance-query": "menu",
      "satisfaction": "menu",
      "help-desk": "menu",
    };
    
    const previousStep = stepHistory[currentStep];
    
    if (previousStep) {
      // Remove the last bot and user message pair
      setMessages(prev => {
        if (prev.length >= 2) {
          return prev.slice(0, -2);
        }
        return prev.length > 0 ? prev.slice(0, -1) : prev;
      });
      
      setCurrentStep(previousStep);
      
      // Reset attempts when going back
      if (currentStep === "invoice-query") {
        setInvoiceAttempts(0);
      }
      if (currentStep === "advance-query") {
        setAdvanceAttempts(0);
      }
      
      return true;
    }
    return false;
  }, [currentStep]);

  const handleSubMenuQuery = useCallback((message: string): boolean => {
    const lowerMessage = message.toLowerCase();
    
    // Cronograma de pagos
    if (lowerMessage.includes("cronograma de pagos") || lowerMessage.includes("cronograma")) {
      addMessage("📅 **Cronograma de Pagos de Facturas**\n\n• **Jueves**: Procesamiento semanal de cancelaciones\n• Las facturas contabilizadas antes del miércoles se procesan el jueves\n• Los pagos se realizan mediante transferencia bancaria\n• El tiempo de acreditación depende de tu entidad bancaria (24-48 hrs)\n\n¿Tu duda fue resuelta?", true);
      setCurrentStep("satisfaction");
      return true;
    }
    
    // Estado de factura (redirigir a consulta)
    if (lowerMessage.includes("estado de mi factura") || lowerMessage.includes("estado de factura")) {
      addMessage(t("chat.invoicePrompt"), true);
      setCurrentStep("invoice-query");
      setInvoiceAttempts(0);
      return true;
    }
    
    // Requisitos de facturación
    if (lowerMessage.includes("requisitos de facturación") || lowerMessage.includes("requisitos")) {
      addMessage("📋 **Requisitos de Facturación**\n\n1. **NIT correcto**: Verificar que el NIT de la empresa sea correcto\n2. **Razón social**: Debe coincidir exactamente con los registros\n3. **Fecha**: Dentro del período fiscal vigente\n4. **Descripción detallada**: Especificar los bienes o servicios\n5. **Montos**: Sin tachones ni enmendaduras\n6. **Código de control**: Válido y legible\n\n¿Tu duda fue resuelta?", true);
      setCurrentStep("satisfaction");
      return true;
    }
    
    // Documentos requeridos
    if (lowerMessage.includes("documentos") && lowerMessage.includes("requieren")) {
      addMessage("📄 **Documentos Requeridos para Entrega de Facturas**\n\n• Factura original y copia\n• Orden de compra o contrato vigente\n• Nota de entrega firmada (si aplica)\n• Certificado de conformidad del servicio\n• Documentos de identidad del proveedor\n\n**Importante**: Todos los documentos deben estar sin alteraciones.\n\n¿Tu duda fue resuelta?", true);
      setCurrentStep("satisfaction");
      return true;
    }
    
    // Formato de factura
    if (lowerMessage.includes("formato") && lowerMessage.includes("factura")) {
      addMessage("📝 **Formato Correcto de Factura**\n\n• **Tipo**: Factura electrónica o manual autorizada\n• **Datos del emisor**: NIT, razón social, dirección\n• **Datos del receptor**: NIT y razón social de la empresa\n• **Detalle**: Descripción clara de productos/servicios\n• **Montos**: Subtotal, impuestos y total\n• **Código de control**: Obligatorio y visible\n• **Fecha de emisión**: Dentro del período válido\n\n¿Tu duda fue resuelta?", true);
      setCurrentStep("satisfaction");
      return true;
    }
    
    // Dónde entregar facturas
    if (lowerMessage.includes("dónde") && lowerMessage.includes("entregar")) {
      addMessage("📍 **Puntos de Entrega de Facturas**\n\n**Oficina Principal:**\n• Dirección: Av. Principal #1234\n• Horario: Lunes a Viernes, 8:00 AM - 5:00 PM\n\n**Recepción límite**: Hasta el día 25 de cada mes\n\n**También puedes:**\n• Enviar por correo certificado\n• Coordinar entrega con tu contacto asignado\n\n¿Tu duda fue resuelta?", true);
      setCurrentStep("satisfaction");
      return true;
    }
    
    // Solicitar anticipo
    if (lowerMessage.includes("solicitar") && lowerMessage.includes("anticipo")) {
      addMessage("💵 **Solicitud de Anticipo**\n\n**Proceso:**\n1. Tener una factura aprobada y contabilizada\n2. Enviar solicitud formal por correo\n3. Indicar monto requerido (máx. 50% del total)\n4. Adjuntar documentación de respaldo\n\n**Días de pago**: Lunes y Miércoles\n\n**Contacto**: anticipos@iasa-sa.com\n\n¿Tu duda fue resuelta?", true);
      setCurrentStep("satisfaction");
      return true;
    }
    
    // Ver anticipos pendientes
    if (lowerMessage.includes("anticipos pendientes") || (lowerMessage.includes("ver") && lowerMessage.includes("anticipo"))) {
      addMessage(t("chat.advancePrompt"), true);
      setCurrentStep("advance-query");
      setAdvanceAttempts(0);
      return true;
    }
    
    // Política de anticipos
    if (lowerMessage.includes("política de anticipo") || lowerMessage.includes("politica de anticipo")) {
      addMessage("📜 **Política de Anticipos**\n\n• **Elegibilidad**: Proveedores con facturas contabilizadas\n• **Monto máximo**: 50% del valor de la factura\n• **Días de pago**: Lunes y Miércoles\n• **Documentación**: Solicitud formal + factura de respaldo\n• **Tiempo de proceso**: 2-3 días hábiles\n• **Descuento**: El anticipo se descuenta del pago final\n\n**Nota**: Los anticipos están sujetos a disponibilidad de fondos.\n\n¿Tu duda fue resuelta?", true);
      setCurrentStep("satisfaction");
      return true;
    }
    
    return false;
  }, [addMessage, setCurrentStep, setInvoiceAttempts, setAdvanceAttempts, t]);

  const processMessage = useCallback((userMessage: string) => {
    addMessage(userMessage, false);
    setIsTyping(true);
    trackAction();

    setTimeout(() => {
      setIsTyping(false);
      switch (currentStep) {
        case "announcements":
          // Solo aceptar "menú" para continuar
          if (userMessage.toLowerCase().includes("menú") || userMessage.toLowerCase().includes("menu")) {
            addMessage(t("chat.howCanIHelp"), true);
            setCurrentStep("menu");
          } else if (handleSubMenuQuery(userMessage)) {
            // Si es una consulta de submenú, ya fue manejada
          } else {
            addMessage("Por favor escribe 'menú' para continuar", true);
          }
          break;

        case "menu":
          if (handleSubMenuQuery(userMessage)) {
            // Si es una consulta de submenú, ya fue manejada
          } else if (userMessage.toLowerCase().includes("factura") || userMessage.toLowerCase().includes("invoice")) {
            addMessage(t("chat.invoicePrompt"), true);
            setCurrentStep("invoice-query");
            setInvoiceAttempts(0);
          } else if (userMessage.toLowerCase().includes("anticipo") || userMessage.toLowerCase().includes("advance")) {
            addMessage(t("chat.advancePrompt"), true);
            setCurrentStep("advance-query");
            setAdvanceAttempts(0);
          } else if (userMessage.toLowerCase().includes("usuario") || userMessage.toLowerCase().includes("user")) {
            addMessage(t("chat.createUserLink"), true);
            addMessage(t("chat.wasResolved"), true);
            setCurrentStep("satisfaction");
          } else {
            addMessage(t("chat.canHelpWith"), true);
          }
          break;

        case "invoice-query":
          setInvoiceNumber(userMessage);
          const invoice = simulateInvoiceQuery(userMessage);
          if (invoice) {
            // Only show status - simplified invoice info
            const invoiceInfo = {
              number: invoice.number,
              status: invoice.status,
              nit: invoice.nit,
              description: invoice.description,
              currency: invoice.currency
              // Removed amount, advance, pendingBalance for status-only view
            };
            addMessage(t("chat.invoiceStatus"), true, "normal", invoiceInfo);
            addMessage(t("chat.wasResolved"), true);
            setCurrentStep("satisfaction");
          } else {
            const newAttempts = invoiceAttempts + 1;
            setInvoiceAttempts(newAttempts);
            
            if (newAttempts >= 3) {
              generateTicket("No se encontró la factura después de 3 intentos");
              addMessage(t("chat.ticketGenerated"), true, "error");
              addMessage(t("chat.restartQuestion"), true);
              setCurrentStep("restart-option");
            } else {
              addMessage(t("chat.invoiceNotFound", { number: userMessage, attempts: String(3 - newAttempts) }), true, "error");
            }
          }
          break;

        case "advance-query":
          const advanceInvoice = simulateInvoiceQuery(userMessage);
          if (advanceInvoice && advanceInvoice.advance) {
            addMessage(t("chat.advanceInfo"), true, "normal", advanceInvoice);
            addMessage(t("chat.wasResolved"), true);
            setCurrentStep("satisfaction");
          } else if (advanceInvoice) {
            addMessage(t("chat.noAdvance"), true, "normal", advanceInvoice);
            addMessage(t("chat.wasResolved"), true);
            setCurrentStep("satisfaction");
          } else {
            const newAttempts = advanceAttempts + 1;
            setAdvanceAttempts(newAttempts);
            
            if (newAttempts >= 3) {
              generateTicket("No se encontró la factura para consulta de anticipo después de 3 intentos");
              addMessage(t("chat.ticketGenerated"), true, "error");
              addMessage(t("chat.restartQuestion"), true);
              setCurrentStep("restart-option");
            } else {
              addMessage(t("chat.invoiceNotFound", { number: userMessage, attempts: String(3 - newAttempts) }), true, "error");
            }
          }
          break;

        case "satisfaction":
          if (userMessage.toLowerCase().includes("si") || userMessage.toLowerCase().includes("sí") || userMessage.toLowerCase().includes("yes")) {
            addMessage(t("chat.farewell"), true);
            setTimeout(() => {
              addMessage(t("chat.followUs"), true);
            }, 1000);
            setCurrentStep("farewell");
          } else {
            // Show menu options + help button when user says "No"
            setShowHelpButton(true);
            addMessage(t("chat.otherOptions"), true);
            setTimeout(() => {
              addMessage(t("chat.menuOptions"), true);
              setCurrentStep("menu");
            }, 500);
          }
          break;
        
        case "farewell":
          addMessage(t("chat.thankYou"), true);
          setTimeout(() => {
            addMessage(t("chat.howCanIHelp"), true);
            setCurrentStep("menu");
          }, 1500);
          break;

        case "restart-option":
          if (userMessage.toLowerCase().includes("si") || userMessage.toLowerCase().includes("sí") || userMessage.toLowerCase().includes("volver") || userMessage.toLowerCase().includes("yes") || userMessage.toLowerCase().includes("restart")) {
            restartChat();
          } else {
            addMessage(t("chat.understood"), true);
            setCurrentStep("menu");
          }
          break;

        default:
          addMessage(t("chat.didntUnderstand"), true);
      }
    }, 2500);
  }, [currentStep, addMessage, simulateInvoiceQuery, generateTicket, invoiceAttempts, advanceAttempts, handleSubMenuQuery, t]);

  const handleQuickAction = useCallback((action: string) => {
    trackAction();
    switch (action) {
      case "consultar-factura":
        processMessage("Quiero consultar una factura");
        break;
      case "consultar-anticipo":
        processMessage("Quiero consultar anticipos");
        break;
      case "crear-usuario":
        processMessage("Quiero crear un usuario");
        break;
      case "ayuda":
        if (hasActiveTicket) {
          addMessage(t("chat.activeTicket"), true);
        } else {
          setShowTicketReasonModal(true);
        }
        break;
      case "videos-tutoriales":
        window.open("https://www.youtube.com/channel/UCExampleChannel", "_blank");
        addMessage(t("chat.tutorialsRedirect"), true);
        break;
      case "linktree":
        window.open("https://linktr.ee/iprovider", "_blank");
        addMessage(t("chat.linksRedirect"), true);
        break;
    }
  }, [processMessage, generateTicket, hasActiveTicket, addMessage]);

  const initializeChat = useCallback(async () => {
    if (!isAuthenticated) {
      return; // No inicializar hasta estar autenticado
    }

    // Load previous chat history if not already loaded
    if (!historyLoaded && userNit) {
      const history = await loadChatHistory(50);
      
      if (history.length > 0) {
        // Restore messages from history
        const restoredMessages: ChatMessage[] = history.map((h: any, index: number) => ({
          id: `history-${index}-${Date.now()}`,
          message: h.content,
          isBot: h.role === 'assistant',
          type: 'normal',
          timestamp: new Date(h.created_at).toLocaleTimeString("es-ES", { 
            hour: "2-digit", 
            minute: "2-digit" 
          }),
          status: h.role === 'assistant' ? undefined : 'read',
        }));
        
        setMessages(restoredMessages);
        setHistoryLoaded(true);
        setCurrentStep("menu");
        return;
      }
      
      setHistoryLoaded(true);
    }

    const providerName = getProviderName(userNit);
    const welcomeMessages = [
      t("chat.welcome", { name: providerName }),
      t("chat.nit", { nit: userNit }),
    ];

    welcomeMessages.forEach((msg, index) => {
      setTimeout(() => {
        addMessage(msg, true, index >= 1 ? "announcement" : "normal");
      }, (index + 1) * 500);
    });

    setTimeout(() => {
      addMessage("Escribe 'menú' para continuar", true);
    }, 2000);
  }, [addMessage, isAuthenticated, userNit, userRamo, userRamoCodigo, getProviderName, t, historyLoaded, loadChatHistory]);

  const handleTicketReasonSelect = useCallback((reason: string) => {
    const ticket = generateTicket(reason);
    if (ticket) {
      addMessage(t("chat.ticketCreated", { number: ticket, reason }), true);
    }
  }, [generateTicket, addMessage, t]);

  return {
    messages,
    processMessage,
    handleQuickAction,
    initializeChat,
    currentStep,
    isAuthenticated,
    handleAuthSuccess,
    handleAuthTicket,
    restartChat,
    goBack,
    isTyping,
    getProviderName,
    getProviderType,
    userNit,
    showTicketModal,
    setShowTicketModal,
    ticketData,
    hasActiveTicket,
    setHasActiveTicket,
    showTicketReasonModal,
    setShowTicketReasonModal,
    handleTicketReasonSelect,
    actionCount,
    showHelpButton
  };
};