import { createContext, useContext, useState, ReactNode } from "react";

type Language = "es" | "en";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const translations = {
  es: {
    // Welcome screen
    "welcome.greeting": "¡Hola! Soy",
    "welcome.subtitle": "Tu asistente virtual de IASA",
    
    // Header
    "header.title": "IASA SA.",
    "header.subtitle": "INDUSTRIAS DE ACEITE",
    "header.available": "Asistente disponible",
    
    // Settings
    "settings.theme": "Tema",
    "settings.language": "Idioma",
    "settings.light": "Claro",
    "settings.dark": "Oscuro",
    "settings.spanish": "Español",
    "settings.english": "Inglés",
    "settings.actions": "Acciones registradas",
    
    // Authentication
    "auth.title": "Autenticación",
    "auth.nitLabel": "Ingresa tu NIT",
    "auth.nitPlaceholder": "Número de NIT",
    "auth.pinLabel": "Ingresa el PIN",
    "auth.pinSent": "Hemos enviado un PIN a tu correo",
    "auth.continue": "Continuar",
    "auth.verify": "Verificar",
    "auth.back": "Volver",
    "auth.resendPin": "Reenviar PIN",
    "auth.resendIn": "Reenviar en",
    
    // Chat
    "chat.welcome": "¡Hola {{name}}! Bienvenido a tu asistente virtual 👋",
    "chat.nit": "NIT: {{nit}}",
    "chat.readAnnouncements": "Lee estos comunicados importantes antes de continuar:",
    "chat.continueMessage": "Escribe cualquier mensaje para continuar al menú principal.",
    "chat.howCanIHelp": "¡Perfecto! Ahora puedo ayudarte con tus consultas. ¿En qué puedo asistirte?",
    "chat.invoicePrompt": "Por favor, ingresa el número de la factura que deseas consultar:",
    "chat.advancePrompt": "Para consultar anticipos, necesito el número de la factura:",
    "chat.createUserLink": "Puedes crear un nuevo usuario en el portal de proveedores IProvider.",
    "chat.wasResolved": "¿Tu duda fue resuelta?",
    "chat.canHelpWith": "Puedo ayudarte con: consultar facturas, verificar anticipos, crear usuarios o generar tickets de ayuda. ¿Qué necesitas?",
    "chat.invoiceFound": "✅ Factura encontrada",
    "chat.invoiceStatus": "El estado de tu factura es:",
    "chat.invoiceNotFound": "❌ No se encontró la factura \"{{number}}\". Por favor, verifica el número e intenta nuevamente.\n\nIntentos restantes: {{attempts}}",
    "chat.ticketGenerated": "❌ No se encontró la factura. Se ha generado un ticket de soporte para revisar tu caso.",
    "chat.restartQuestion": "¿Deseas volver a comenzar el chat?",
    "chat.advanceInfo": "💰 Información de anticipo",
    "chat.noAdvance": "ℹ️ La factura no tiene anticipos registrados",
    "chat.satisfied": "¡Perfecto! Ha sido un placer ayudarte. Si necesitas algo más, no dudes en contactarme.",
    "chat.farewell": "¡Excelente! Me alegra mucho haber podido ayudarte hoy. 😊 Fue un placer asistirte.",
    "chat.followUs": "Te invitamos a seguirnos en nuestras redes sociales para estar al tanto de todas las novedades de IASA.",
    "chat.thankYou": "¡Gracias por contactarnos! Que tengas un excelente día. ¡Hasta pronto! 👋",
    "chat.otherOptions": "Entiendo, veamos otras opciones que pueden ayudarte:",
    "chat.menuOptions": "Puedes seleccionar una de las siguientes opciones o generar un ticket de soporte.",
    "chat.understood": "Entendido. ¿En qué más puedo ayudarte?",
    "chat.didntUnderstand": "Lo siento, no entendí tu mensaje. ¿Puedes reformularlo?",
    "chat.activeTicket": "Ya tienes un ticket en espera. Por favor, aguarda a que nuestro equipo te contacte. Gracias por tu paciencia. 🎫",
    "chat.tutorialsRedirect": "Te he redirigido a nuestros videos tutoriales. ¡Espero que te sean útiles! 📺",
    "chat.linksRedirect": "Te he redirigido a nuestros enlaces útiles. 🔗",
    "chat.ticketCreated": "Se ha generado el ticket #{{number}} para: {{reason}}",
    "chat.writeMenu": "Escribe 'menú' para continuar",
    "chat.pleaseWriteMenu": "Por favor escribe 'menú' para continuar",
    "chat.typingStatus": "Escribiendo...",
    
    // Invoice
    "invoice.number": "Número de Factura",
    "invoice.nit": "NIT",
    "invoice.description": "Descripción",
    "invoice.amount": "Monto Total",
    "invoice.advance": "Anticipo Recibido",
    "invoice.pending": "Saldo Pendiente",
    "invoice.status": "Estado",
    "invoice.paymentProgress": "Progreso de Pago",
    "invoice.status.emitida": "Emitida",
    "invoice.status.aprobado_recepcion": "Aprobado Recepción",
    "invoice.status.contabilizada": "CONTABILIZADA",
    "invoice.status.rechazada": "Rechazada",
    "invoice.status.procesada": "Procesada",
    "invoice.status.pendiente": "Pendiente",
    
    // Quick Actions
    "quickActions.title": "¿En qué puedo ayudarte?",
    "quickActions.invoice": "Consultar Factura",
    "quickActions.invoiceDesc": "Ver estado de una factura",
    "quickActions.advance": "Consultar Anticipo",
    "quickActions.advanceDesc": "Verificar anticipos disponibles",
    "quickActions.createUser": "Creación de Usuario IProvider",
    "quickActions.createUserDesc": "Portal de proveedores",
    "quickActions.help": "Mesa de Ayuda",
    "quickActions.helpDesc": "Generar ticket de soporte",
    "quickActions.tutorials": "Videos Tutoriales",
    "quickActions.tutorialsDesc": "Sobre el portal de proveedores IProvider",
    "quickActions.links": "Redes Sociales IASA",
    "quickActions.linksDesc": "Recursos y links importantes",
    "quickActions.advancedSearch": "Búsqueda Avanzada",
    "quickActions.advancedSearchDesc": "Buscar facturas con filtros",
    
    // Social Links
    "socialLinks.title": "Síguenos en nuestras redes sociales",
    "socialLinks.email": "Correo",
    "socialLinks.web": "Web",
  },
  en: {
    // Welcome screen
    "welcome.greeting": "Hello! I'm",
    "welcome.subtitle": "Your IASA virtual assistant",
    
    // Header
    "header.title": "IASA SA.",
    "header.subtitle": "OIL INDUSTRIES",
    "header.available": "Assistant available",
    
    // Settings
    "settings.theme": "Theme",
    "settings.language": "Language",
    "settings.light": "Light",
    "settings.dark": "Dark",
    "settings.spanish": "Spanish",
    "settings.english": "English",
    "settings.actions": "Recorded actions",
    
    // Authentication
    "auth.title": "Authentication",
    "auth.nitLabel": "Enter your Tax ID",
    "auth.nitPlaceholder": "Tax ID Number",
    "auth.pinLabel": "Enter the PIN",
    "auth.pinSent": "We sent a PIN to your email",
    "auth.continue": "Continue",
    "auth.verify": "Verify",
    "auth.back": "Back",
    "auth.resendPin": "Resend PIN",
    "auth.resendIn": "Resend in",
    
    // Chat
    "chat.welcome": "Hello {{name}}! Welcome to your virtual assistant 👋",
    "chat.nit": "TAX ID: {{nit}}",
    "chat.readAnnouncements": "Read these important announcements before continuing:",
    "chat.continueMessage": "Type any message to continue to the main menu.",
    "chat.howCanIHelp": "Perfect! Now I can help you with your queries. How can I assist you?",
    "chat.invoicePrompt": "Please enter the invoice number you want to query:",
    "chat.advancePrompt": "To check advances, I need the invoice number:",
    "chat.createUserLink": "You can create a new user in the IProvider supplier portal.",
    "chat.wasResolved": "Was your question resolved?",
    "chat.canHelpWith": "I can help you with: checking invoices, verifying advances, creating users, or generating help tickets. What do you need?",
    "chat.invoiceFound": "✅ Invoice found",
    "chat.invoiceStatus": "Your invoice status is:",
    "chat.invoiceNotFound": "❌ Invoice \"{{number}}\" not found. Please verify the number and try again.\n\nAttempts remaining: {{attempts}}",
    "chat.ticketGenerated": "❌ Invoice not found. A support ticket has been generated to review your case.",
    "chat.restartQuestion": "Would you like to restart the chat?",
    "chat.advanceInfo": "💰 Advance information",
    "chat.noAdvance": "ℹ️ The invoice has no registered advances",
    "chat.satisfied": "Perfect! It has been a pleasure helping you. If you need anything else, don't hesitate to contact me.",
    "chat.farewell": "Excellent! I'm so glad I could help you today. 😊 It was a pleasure to assist you.",
    "chat.followUs": "We invite you to follow us on our social networks to stay up to date with all the news from IASA.",
    "chat.thankYou": "Thank you for contacting us! Have a great day. See you soon! 👋",
    "chat.otherOptions": "I understand, let's see other options that can help you:",
    "chat.menuOptions": "You can select one of the following options or generate a support ticket.",
    "chat.understood": "Understood. How else can I help you?",
    "chat.didntUnderstand": "Sorry, I didn't understand your message. Can you rephrase it?",
    "chat.activeTicket": "You already have a pending ticket. Please wait for our team to contact you. Thank you for your patience. 🎫",
    "chat.tutorialsRedirect": "I've redirected you to our tutorial videos. I hope they are useful! 📺",
    "chat.linksRedirect": "I've redirected you to our useful links. 🔗",
    "chat.ticketCreated": "Ticket #{{number}} has been generated for: {{reason}}",
    "chat.writeMenu": "Type 'menu' to continue",
    "chat.pleaseWriteMenu": "Please type 'menu' to continue",
    "chat.typingStatus": "Typing...",
    
    // Invoice
    "invoice.number": "Invoice Number",
    "invoice.nit": "TAX ID",
    "invoice.description": "Description",
    "invoice.amount": "Total Amount",
    "invoice.advance": "Advance Received",
    "invoice.pending": "Pending Balance",
    "invoice.status": "Status",
    "invoice.paymentProgress": "Payment Progress",
    "invoice.status.emitida": "Issued",
    "invoice.status.aprobado_recepcion": "Receipt Approved",
    "invoice.status.contabilizada": "ACCOUNTED",
    "invoice.status.rechazada": "Rejected",
    "invoice.status.procesada": "Processed",
    "invoice.status.pendiente": "Pending",
    
    // Quick Actions
    "quickActions.title": "How can I help you?",
    "quickActions.invoice": "Check Invoice",
    "quickActions.invoiceDesc": "View invoice status",
    "quickActions.advance": "Check Advance",
    "quickActions.advanceDesc": "Verify available advances",
    "quickActions.createUser": "IProvider User Creation",
    "quickActions.createUserDesc": "Supplier portal",
    "quickActions.help": "Help Desk",
    "quickActions.helpDesc": "Generate support ticket",
    "quickActions.tutorials": "Tutorial Videos",
    "quickActions.tutorialsDesc": "About the IProvider supplier portal",
    "quickActions.links": "IASA Social Networks",
    "quickActions.linksDesc": "Important resources and links",
    "quickActions.advancedSearch": "Advanced Search",
    "quickActions.advancedSearchDesc": "Search invoices with filters",
    
    // Social Links
    "socialLinks.title": "Follow us on social media",
    "socialLinks.email": "Email",
    "socialLinks.web": "Web",
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("es");

  const t = (key: string, params?: Record<string, string | number>): string => {
    let text = translations[language][key as keyof typeof translations.es] || key;
    
    if (params) {
      Object.keys(params).forEach((param) => {
        text = text.replace(`{{${param}}}`, String(params[param]));
      });
    }
    
    return text;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextType {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}
