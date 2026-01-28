import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface PullToRefreshIndicatorProps {
  pullDistance: number;
  isRefreshing: boolean;
  progress: number;
  shouldTrigger: boolean;
}

export function PullToRefreshIndicator({
  pullDistance,
  isRefreshing,
  progress,
  shouldTrigger,
}: PullToRefreshIndicatorProps) {
  if (pullDistance === 0 && !isRefreshing) return null;

  return (
    <div
      className="absolute left-0 right-0 flex items-center justify-center z-20 pointer-events-none"
      style={{
        top: 0,
        height: `${pullDistance}px`,
        transition: isRefreshing ? "none" : "height 0.2s ease-out",
      }}
    >
      <div
        className={cn(
          "flex items-center justify-center w-10 h-10 rounded-full bg-card border border-border shadow-lg transition-all duration-200",
          shouldTrigger && "bg-primary border-primary",
          isRefreshing && "bg-primary border-primary"
        )}
        style={{
          transform: `scale(${0.5 + progress * 0.5}) rotate(${progress * 180}deg)`,
          opacity: Math.min(progress * 1.5, 1),
        }}
      >
        <RefreshCw
          className={cn(
            "w-5 h-5 transition-colors",
            shouldTrigger || isRefreshing ? "text-primary-foreground" : "text-muted-foreground",
            isRefreshing && "animate-spin"
          )}
        />
      </div>
    </div>
  );
}
