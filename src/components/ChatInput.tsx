import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  disabled?: boolean;
}

export function ChatInput({ onSendMessage, disabled = false }: ChatInputProps) {
  const [message, setMessage] = useState("");

  const handleSend = () => {
    if (message.trim() && !disabled) {
      onSendMessage(message.trim());
      setMessage("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="input-bar px-3 py-2 sm:px-4 sm:py-3">
      <div className="flex items-center gap-2 max-w-2xl mx-auto">
        <div className="flex-1 relative">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Escribe tu mensaje..."
            disabled={disabled}
            className="h-11 sm:h-12 rounded-full border-border bg-background pl-4 pr-14 text-base"
          />
          <Button
            onClick={handleSend}
            size="icon"
            className={`touch-button absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full w-8 h-8 sm:w-9 sm:h-9 transition-all duration-200 ${
              message.trim() 
                ? 'bg-primary text-primary-foreground scale-100 opacity-100' 
                : 'bg-muted text-muted-foreground scale-90 opacity-50'
            }`}
            disabled={disabled || !message.trim()}
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}