import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import isaAvatar from "@/assets/isa-avatar.png";

interface TypingIndicatorProps {
  className?: string;
}

export function TypingIndicator({ className }: TypingIndicatorProps) {
  const { t } = useLanguage();
  
  return (
    <div className={cn(
      "flex w-full mb-3 justify-start gap-2 animate-message-in",
      className
    )}>
      {/* ISA Avatar */}
      <div className="flex-shrink-0 w-8 h-8 rounded-full overflow-hidden border border-primary/20">
        <img src={isaAvatar} alt="ISA" className="w-full h-full object-cover" />
      </div>
      
      <div className="max-w-[85%] rounded-2xl rounded-tl-md px-4 py-3 bg-gradient-to-br from-card to-accent/50 shadow-md border border-border/50">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="w-2 h-2 bg-primary rounded-full typing-dot"></div>
            <div className="w-2 h-2 bg-primary rounded-full typing-dot"></div>
            <div className="w-2 h-2 bg-primary rounded-full typing-dot"></div>
          </div>
          <span className="text-xs text-muted-foreground ml-1">{t("chat.typingStatus")}</span>
        </div>
      </div>
    </div>
  );
}