import { useEffect, useState, useRef, useCallback } from "react";
import { ChatHeader } from "@/components/ChatHeader";
import { ChatBubble } from "@/components/ChatBubble";
import { ChatInput } from "@/components/ChatInput";
import { QuickActions } from "@/components/QuickActions";
import { QuickReplyChips } from "@/components/QuickReplyChips";
import { SocialLinks } from "@/components/SocialLinks";
import { AnnouncementCard } from "@/components/AnnouncementCard";
import { AuthenticationModal } from "@/components/AuthenticationModal";
import { TypingIndicator } from "@/components/TypingIndicator";
import { TicketModal } from "@/components/TicketModal";
import { TicketReasonModal } from "@/components/TicketReasonModal";
import { InvoiceCard } from "@/components/InvoiceCard";
import { InvoiceSearchModal } from "@/components/InvoiceSearchModal";
import { PullToRefreshIndicator } from "@/components/PullToRefresh";
import { ConnectionIndicator } from "@/components/ConnectionIndicator";
import { WelcomeScreen } from "@/components/WelcomeScreen";
import { useChatBot } from "@/hooks/useChatBot";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useSwipeGesture } from "@/hooks/useSwipeGesture";
import { useSessionTimeout } from "@/hooks/useSessionTimeout";
import { toast } from "@/hooks/use-toast";
import authBg from "@/assets/auth-bg.jpg";
import fondo1 from "@/assets/fondo1.png";

// Subtle refresh sound using Web Audio API
const playRefreshSound = () => {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(1200, audioContext.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.15);
  } catch (e) {
    // Audio not supported, fail silently
  }
};

const Index = () => {
  const { 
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
    getProviderType,
    userNit,
    showTicketModal,
    setShowTicketModal,
    ticketData,
    setHasActiveTicket,
    showTicketReasonModal,
    setShowTicketReasonModal,
    handleTicketReasonSelect,
    actionCount,
    showHelpButton
  } = useChatBot();
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [isFading, setIsFading] = useState(false);
  const [showBackHint, setShowBackHint] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);

  // Session timeout - auto logout after 15 minutes of inactivity
  const handleSessionTimeout = useCallback(() => {
    restartChat();
    toast({
      title: "Sesión expirada",
      description: "Tu sesión ha expirado por inactividad. Por favor, autentícate de nuevo.",
      variant: "destructive",
    });
  }, [restartChat]);

  useSessionTimeout({
    timeoutMinutes: 15,
    onTimeout: handleSessionTimeout,
    enabled: isAuthenticated,
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const handleSwipeRight = useCallback(() => {
    const didGoBack = goBack();
    if (didGoBack) {
      // Play subtle sound
      playRefreshSound();
      toast({
        title: "Volver",
        description: "Regresando al menú anterior",
      });
    } else if (currentStep === "announcements") {
      // Show hint that they can't go back further
      setShowBackHint(true);
      setTimeout(() => setShowBackHint(false), 2000);
    }
  }, [goBack, currentStep]);

  const handleRefresh = useCallback(async () => {
    // Trigger haptic feedback if available
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
    
    // Start fade out animation
    setIsFading(true);
    
    // Wait for fade out
    await new Promise(resolve => setTimeout(resolve, 300));
    
    // Reset chat
    restartChat();
    
    // Play subtle sound
    playRefreshSound();
    
    // Wait a bit then fade back in
    await new Promise(resolve => setTimeout(resolve, 200));
    setIsFading(false);
    
    toast({
      title: "Chat reiniciado",
      description: "La conversación ha sido reiniciada exitosamente",
    });
  }, [restartChat]);

  const {
    containerRef: pullRef,
    isRefreshing,
    pullDistance,
    progress,
    shouldTrigger,
  } = usePullToRefresh({
    onRefresh: handleRefresh,
    threshold: 80,
    disabled: !isAuthenticated,
  });

  const { containerRef: swipeRef, swipeState } = useSwipeGesture({
    onSwipeRight: handleSwipeRight,
    threshold: 80,
    disabled: !isAuthenticated || currentStep === "announcements",
  });

  // Track step changes for transitions
  const [isTransitioning, setIsTransitioning] = useState(false);
  const prevStep = useRef(currentStep);

  useEffect(() => {
    if (prevStep.current !== currentStep) {
      setIsTransitioning(true);
      const timer = setTimeout(() => setIsTransitioning(false), 300);
      prevStep.current = currentStep;
      return () => clearTimeout(timer);
    }
  }, [currentStep]);

  // Combine refs
  const containerRef = useCallback((node: HTMLDivElement | null) => {
    (pullRef as any).current = node;
    (swipeRef as any).current = node;
  }, [pullRef, swipeRef]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isAuthenticated) {
      initializeChat();
    }
  }, [initializeChat, isAuthenticated]);

  useEffect(() => {
    if (messages.length > 2 && currentStep === "menu") {
      setShowQuickActions(true);
    } else {
      setShowQuickActions(false);
    }
  }, [messages, currentStep]);

  const showSocialLinks = currentStep === "farewell";

  // Get quick reply options based on current step - MUST be before any conditional return!
  const getQuickReplies = useCallback(() => {
    if (currentStep === "satisfaction") {
      return ["Sí, gracias", "No, necesito más ayuda"];
    }
    if (currentStep === "announcements") {
      return ["menú"];
    }
    return [];
  }, [currentStep]);

  const quickReplies = getQuickReplies();

  useEffect(() => {
    // Auto-scroll al final cuando hay nuevos mensajes
    scrollToBottom();
  }, [messages, isTyping]);

  if (!isAuthenticated) {
    return (
      <div className="app-container bg-chat-bg relative">
        {/* Welcome screen with ISA animation */}
        {showWelcome && (
          <WelcomeScreen onComplete={() => setShowWelcome(false)} />
        )}
        
        <div 
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: `url(${authBg})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <ChatHeader actionCount={actionCount} />
        <div className="flex-1 flex items-center justify-center p-4 relative z-10">
          <AuthenticationModal 
            onAuthSuccess={handleAuthSuccess}
            onGenerateTicket={handleAuthTicket}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="app-container bg-chat-bg relative">
      <ConnectionIndicator />
      
      <div 
        className="absolute inset-0 z-0 dark:opacity-0"
        style={{
          backgroundImage: `url(${fondo1})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div className="absolute inset-0 z-0 bg-black/40 dark:opacity-0" />
      
      <ChatHeader onRestart={restartChat} actionCount={actionCount} />
      
      <div 
        ref={containerRef}
        className={`chat-container chat-scroll p-3 sm:p-4 space-y-3 relative z-10 transition-all duration-300 ${isFading ? 'opacity-0' : 'opacity-100'} ${isTransitioning ? 'scale-[0.98]' : 'scale-100'}`}
        style={{
          transform: pullDistance > 0 
            ? `translateY(${pullDistance}px)` 
            : swipeState.isSwiping && swipeState.direction === 'right'
              ? `translateX(${Math.min(swipeState.deltaX * 0.3, 30)}px)`
              : undefined,
          transition: isRefreshing || swipeState.isSwiping ? 'none' : 'transform 0.2s ease-out, opacity 0.3s ease-out, scale 0.3s ease-out',
        }}
      >
        <PullToRefreshIndicator
          pullDistance={pullDistance}
          isRefreshing={isRefreshing}
          progress={progress}
          shouldTrigger={shouldTrigger}
        />
        
        {/* Swipe progress indicator */}
        {swipeState.isSwiping && swipeState.direction === 'right' && currentStep !== "announcements" && (
          <div 
            className="fixed left-0 top-1/2 -translate-y-1/2 z-50 flex items-center gap-2 pl-2 transition-all duration-100"
            style={{ 
              opacity: swipeState.progress,
              transform: `translateX(${swipeState.progress * 20}px) translateY(-50%)`,
            }}
          >
            <div 
              className="w-10 h-10 rounded-full bg-primary/90 flex items-center justify-center shadow-lg"
              style={{
                transform: `scale(${0.5 + swipeState.progress * 0.5})`,
              }}
            >
              <svg 
                className="w-5 h-5 text-primary-foreground" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor"
                style={{
                  transform: `translateX(${swipeState.progress >= 1 ? -2 : 0}px)`,
                }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </div>
            {swipeState.progress >= 1 && (
              <span className="text-xs font-medium text-primary bg-background/80 px-2 py-1 rounded animate-fade-in">
                Soltar para volver
              </span>
            )}
          </div>
        )}
        
        {/* Swipe back hint */}
        {showBackHint && (
          <div className="fixed left-4 top-1/2 -translate-y-1/2 bg-primary/90 text-primary-foreground px-3 py-2 rounded-lg text-sm animate-fade-in z-50">
            Ya estás al inicio
          </div>
        )}
        
        {/* Visual hint for swipe back capability */}
        {currentStep !== "announcements" && !swipeState.isSwiping && (
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-16 bg-primary/20 rounded-r-full opacity-50" />
        )}
        
        {currentStep === "announcements" && (
          <div className={`slide-up ${isTransitioning ? 'animate-fade-in' : ''}`}>
            <AnnouncementCard onSendToChat={processMessage} />
          </div>
        )}

        {messages.map((message, index) => (
          <div 
            key={message.id} 
            className={`slide-up ${isTransitioning ? 'transition-transform duration-300' : ''}`} 
            style={{ animationDelay: `${Math.min(index * 30, 150)}ms` }}
          >
            <ChatBubble
              message={message.message}
              isBot={message.isBot}
              timestamp={message.timestamp}
              status={message.status}
              type={message.type}
            />
            {message.invoiceData && (
              <div className="mt-2 mb-3">
                <InvoiceCard
                  invoiceNumber={message.invoiceData.number}
                  status={message.invoiceData.status}
                  nit={message.invoiceData.nit}
                  description={message.invoiceData.description}
                  amount={message.invoiceData.amount}
                  advance={message.invoiceData.advance}
                  pendingBalance={message.invoiceData.pendingBalance}
                  currency={message.invoiceData.currency}
                />
              </div>
            )}
          </div>
        ))}

        {isTyping && <TypingIndicator />}
        
        {/* Quick reply chips for quick responses */}
        {!isTyping && quickReplies.length > 0 && (
          <QuickReplyChips 
            options={quickReplies} 
            onSelect={processMessage}
          />
        )}
        
        {showQuickActions && (
          <div className="py-2">
            <QuickActions 
              onActionSelect={handleQuickAction}
              providerType={getProviderType(userNit)}
              showHelpButton={showHelpButton}
              onOpenSearch={() => setShowSearchModal(true)}
            />
          </div>
        )}
        
        {showSocialLinks && (
          <div className="py-2 slide-up">
            <SocialLinks />
          </div>
        )}
        
        <div ref={messagesEndRef} className="h-2" />
      </div>

      <ChatInput 
        onSendMessage={processMessage} 
        disabled={!isAuthenticated || currentStep === "auth" || isTyping}
      />
      
      <TicketReasonModal
        isOpen={showTicketReasonModal}
        onClose={() => setShowTicketReasonModal(false)}
        onSelectReason={handleTicketReasonSelect}
      />
      
      <TicketModal 
        isOpen={showTicketModal}
        onClose={() => setShowTicketModal(false)}
        ticketNumber={ticketData.number}
        reason={ticketData.reason}
      />
      
      <InvoiceSearchModal
        isOpen={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        userNit={userNit}
        onSelectInvoice={(invoice) => {
          setShowSearchModal(false);
          processMessage(`Ver factura #${invoice.numero_factura || invoice.numero_documento}`);
        }}
      />
    </div>
  );
};

export default Index;
