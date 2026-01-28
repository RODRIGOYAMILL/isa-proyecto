import { RefreshCw, Settings, Sun, Moon, Languages, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "next-themes";
import { useLanguage } from "@/contexts/LanguageContext";
import logoLight from "@/assets/logo-light.jpg";
import logoDark from "@/assets/logo-dark.png";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

interface ChatHeaderProps {
  onRestart?: () => void;
  actionCount?: number;
}

export function ChatHeader({ onRestart, actionCount = 0 }: ChatHeaderProps) {
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Always use logoLight regardless of theme
  const currentLogo = logoLight;
  
  return (
    <div className="app-header p-3 sm:p-4 shadow-lg">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-xl flex items-center justify-center shadow-md p-1.5 flex-shrink-0">
            <img 
              src={currentLogo} 
              alt="IASA Logo" 
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-semibold text-base sm:text-lg text-primary-foreground truncate">{t("header.title")}</h1>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse flex-shrink-0"></div>
              <p className="text-xs text-primary-foreground/80 truncate">{t("header.available")}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-0.5">
          {onRestart && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onRestart}
              className="touch-button w-10 h-10 text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10 rounded-full"
            >
              <RefreshCw className="w-5 h-5" />
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="touch-button w-10 h-10 text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10 rounded-full"
              >
                <Settings className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 rounded-xl">
              <DropdownMenuLabel>{t("settings.theme")}</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setTheme("light")} className="py-3">
                <Sun className="w-4 h-4 mr-2" />
                {t("settings.light")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("dark")} className="py-3">
                <Moon className="w-4 h-4 mr-2" />
                {t("settings.dark")}
              </DropdownMenuItem>
              
              <DropdownMenuSeparator />
              
              <DropdownMenuLabel>{t("settings.language")}</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setLanguage("es")} className="py-3">
                <Languages className="w-4 h-4 mr-2" />
                {t("settings.spanish")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setLanguage("en")} className="py-3">
                <Languages className="w-4 h-4 mr-2" />
                {t("settings.english")}
              </DropdownMenuItem>
              
              <DropdownMenuSeparator />
              
              <DropdownMenuItem onClick={() => navigate("/admin")} className="py-3">
                <LayoutDashboard className="w-4 h-4 mr-2" />
                Panel de Administración
              </DropdownMenuItem>
              
              <DropdownMenuSeparator />
              
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>{t("settings.actions")}</span>
                <span className="text-primary font-bold">{actionCount}</span>
              </DropdownMenuLabel>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}