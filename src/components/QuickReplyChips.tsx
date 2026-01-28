import { cn } from "@/lib/utils";

interface QuickReplyChipsProps {
  options: string[];
  onSelect: (option: string) => void;
  className?: string;
}

export function QuickReplyChips({ options, onSelect, className }: QuickReplyChipsProps) {
  if (options.length === 0) return null;

  return (
    <div className={cn(
      "flex flex-wrap gap-2 py-2 animate-chips-in",
      className
    )}>
      {options.map((option, index) => (
        <button
          key={option}
          onClick={() => {
            // Haptic feedback
            if (navigator.vibrate) {
              navigator.vibrate(10);
            }
            onSelect(option);
          }}
          className={cn(
            "px-4 py-2 rounded-full text-sm font-medium",
            "bg-primary/10 text-primary border border-primary/30",
            "hover:bg-primary/20 active:bg-primary active:text-primary-foreground",
            "transition-all duration-200 ease-out",
            "touch-button animate-chip-bounce",
            "shadow-sm hover:shadow-md active:shadow-none"
          )}
          style={{
            animationDelay: `${index * 50}ms`,
          }}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
