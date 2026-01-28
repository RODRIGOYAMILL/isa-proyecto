import { cn } from "@/lib/utils";
import { CheckCheck, Clock, User } from "lucide-react";
import isaAvatar from "@/assets/isa-avatar.png";

interface ChatBubbleProps {
  message: string;
  isBot?: boolean;
  timestamp?: string;
  status?: "sent" | "delivered" | "read";
  type?: "normal" | "error" | "announcement";
  className?: string;
}

// Parse message for rich formatting
const parseMessage = (message: string) => {
  // Split by newlines first
  const lines = message.split('\n');
  
  return lines.map((line, lineIndex) => {
    // Check if it's a bullet point
    const isBullet = line.trim().startsWith('•') || line.trim().startsWith('-') || line.trim().startsWith('*');
    const isNumbered = /^\d+[\.\)]\s/.test(line.trim());
    
    // Parse bold text (**text** or __text__)
    const parts = line.split(/(\*\*[^*]+\*\*|__[^_]+__)/g);
    
    const formattedParts = parts.map((part, partIndex) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={partIndex} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('__') && part.endsWith('__')) {
        return <strong key={partIndex} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
      }
      return part;
    });

    if (isBullet || isNumbered) {
      return (
        <li key={lineIndex} className="ml-4 list-none flex items-start gap-2">
          <span className="text-primary mt-1">•</span>
          <span>{formattedParts}</span>
        </li>
      );
    }

    return (
      <span key={lineIndex} className="block">
        {formattedParts}
        {lineIndex < lines.length - 1 && <br />}
      </span>
    );
  });
};

export function ChatBubble({ 
  message, 
  isBot = false, 
  timestamp, 
  status = "read",
  type = "normal",
  className 
}: ChatBubbleProps) {
  const getBubbleStyles = () => {
    if (type === "error") {
      return "bg-error/10 border-2 border-error/20 text-error";
    }
    if (type === "announcement") {
      return "bg-gradient-to-br from-chat-announcement to-chat-announcement/80 border border-chat-announcement-border text-foreground";
    }
    return isBot 
      ? "bg-gradient-to-br from-card to-accent/50 text-card-foreground shadow-md border border-border/50" 
      : "bg-gradient-to-br from-primary to-primary/90 text-primary-foreground shadow-lg";
  };

  return (
    <div className={cn(
      "flex w-full mb-4 gap-2",
      isBot ? "justify-start" : "justify-end",
      isBot ? "animate-message-in" : "animate-message-out",
      className
    )}>
      {/* ISA Avatar */}
      {isBot && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full overflow-hidden border border-primary/20">
          <img src={isaAvatar} alt="ISA" className="w-full h-full object-cover" />
        </div>
      )}
      
      <div className={cn(
        "max-w-[80%] rounded-2xl px-4 py-3 transition-all duration-200",
        getBubbleStyles(),
        isBot 
          ? "rounded-tl-md" 
          : "rounded-tr-md",
        type === "announcement" ? "border-l-4 border-l-primary" : ""
      )}>
        <div className="text-sm leading-relaxed space-y-1">
          {parseMessage(message)}
        </div>
        
        <div className={cn(
          "flex items-center gap-1.5 mt-2 pt-1 border-t border-current/10",
          isBot ? "justify-start" : "justify-end"
        )}>
          {timestamp && (
            <span className="text-[10px] opacity-60">
              {timestamp}
            </span>
          )}
          {!isBot && (
            <>
              {status === "sent" && <Clock className="w-3 h-3 opacity-60" />}
              {(status === "delivered" || status === "read") && (
                <CheckCheck className={cn(
                  "w-3 h-3",
                  status === "read" ? "text-primary-foreground" : "opacity-60"
                )} />
              )}
            </>
          )}
        </div>
      </div>

      {/* User Avatar */}
      {!isBot && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
          <User className="w-4 h-4 text-primary-foreground" />
        </div>
      )}
    </div>
  );
}