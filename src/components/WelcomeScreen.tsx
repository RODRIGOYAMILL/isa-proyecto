import { useEffect, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import isaAvatar from "@/assets/isa-avatar.png";

interface WelcomeScreenProps {
  onComplete: () => void;
}

export function WelcomeScreen({ onComplete }: WelcomeScreenProps) {
  const { t } = useLanguage();
  const [stage, setStage] = useState(0);

  useEffect(() => {
    // Stage 0: Initial fade in (0-500ms)
    // Stage 1: ISA waves (500-2000ms)
    // Stage 2: Text appears (2000-3500ms)
    // Stage 3: Fade out (3500-4500ms)
    const timers = [
      setTimeout(() => setStage(1), 500),
      setTimeout(() => setStage(2), 2000),
      setTimeout(() => setStage(3), 3500),
      setTimeout(() => onComplete(), 4500),
    ];

    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  return (
    <div 
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-primary/10 via-background to-primary/5 transition-opacity duration-500 ${
        stage === 3 ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Animated background circles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-primary/10 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '0.5s' }} />
      </div>

      {/* ISA Avatar */}
      <div 
        className={`relative transition-all duration-700 ease-out ${
          stage >= 1 ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
        }`}
      >
        <div 
          className={`w-40 h-40 sm:w-52 sm:h-52 rounded-full overflow-hidden border-4 border-primary/30 shadow-2xl ${
            stage >= 1 ? 'animate-bounce-gentle' : ''
          }`}
        >
          <img 
            src={isaAvatar} 
            alt="ISA - Asistente Virtual"
            className="w-full h-full object-cover"
          />
        </div>
        
        {/* Waving hand animation */}
        {stage >= 1 && (
          <div className="absolute -right-2 -top-2 text-4xl animate-wave">
            👋
          </div>
        )}
        
        {/* Glow effect */}
        <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl -z-10 animate-pulse" />
      </div>

      {/* Welcome text */}
      <div 
        className={`mt-8 text-center transition-all duration-700 ease-out ${
          stage >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        }`}
      >
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
          {t("welcome.greeting")}
        </h1>
        <p className="text-xl text-primary font-semibold mb-1">
          ISA
        </p>
        <p className="text-muted-foreground text-sm sm:text-base">
          {t("welcome.subtitle")}
        </p>
      </div>

      {/* Loading dots */}
      <div 
        className={`mt-8 flex gap-2 transition-all duration-500 ${
          stage >= 2 ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  );
}
