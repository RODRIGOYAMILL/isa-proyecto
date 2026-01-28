import { useRef, useCallback, useEffect, useState } from 'react';

interface UseSwipeGestureOptions {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  threshold?: number;
  disabled?: boolean;
}

interface SwipeState {
  deltaX: number;
  progress: number;
  direction: 'left' | 'right' | null;
  isSwiping: boolean;
}

export const useSwipeGesture = ({
  onSwipeLeft,
  onSwipeRight,
  threshold = 80,
  disabled = false,
}: UseSwipeGestureOptions) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const isHorizontalSwipe = useRef<boolean | null>(null);
  
  const [swipeState, setSwipeState] = useState<SwipeState>({
    deltaX: 0,
    progress: 0,
    direction: null,
    isSwiping: false,
  });

  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (disabled) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    isHorizontalSwipe.current = null;
    setSwipeState({
      deltaX: 0,
      progress: 0,
      direction: null,
      isSwiping: true,
    });
  }, [disabled]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (disabled) return;
    
    const currentX = e.touches[0].clientX;
    const currentY = e.touches[0].clientY;
    const deltaX = currentX - touchStartX.current;
    const deltaY = currentY - touchStartY.current;
    
    // Determine if this is a horizontal swipe on first significant movement
    if (isHorizontalSwipe.current === null && (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10)) {
      isHorizontalSwipe.current = Math.abs(deltaX) > Math.abs(deltaY);
    }
    
    // Only track horizontal swipes
    if (isHorizontalSwipe.current) {
      const progress = Math.min(Math.abs(deltaX) / threshold, 1);
      const direction = deltaX > 0 ? 'right' : 'left';
      
      setSwipeState({
        deltaX,
        progress,
        direction,
        isSwiping: true,
      });
    }
  }, [disabled, threshold]);

  const handleTouchEnd = useCallback(() => {
    if (disabled) return;
    
    const { deltaX, progress } = swipeState;
    
    if (isHorizontalSwipe.current && progress >= 1) {
      // Haptic feedback
      if (navigator.vibrate) {
        navigator.vibrate(30);
      }
      
      if (deltaX > 0 && onSwipeRight) {
        onSwipeRight();
      } else if (deltaX < 0 && onSwipeLeft) {
        onSwipeLeft();
      }
    }
    
    // Reset state with animation
    setSwipeState({
      deltaX: 0,
      progress: 0,
      direction: null,
      isSwiping: false,
    });
    
    isHorizontalSwipe.current = null;
    touchStartX.current = 0;
    touchStartY.current = 0;
  }, [disabled, swipeState, onSwipeLeft, onSwipeRight]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: true });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd]);

  return { containerRef, swipeState };
};
