import React from 'react';
import { useAppMode } from '../../contexts/AppModeContext';
import { useLanguage, LANGUAGES } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';
import { Globe, Volume2, VolumeX, Moon, Sun } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '../ui/dropdown-menu';

const FloatingControls: React.FC = () => {
  const { isMuted, toggleMute } = useAppMode();
  const { language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      {/* Bottom Left Controls (Theme & Sound) */}
      <div className="fixed bottom-6 left-6 z-[60] flex items-center gap-2 bg-card/80 backdrop-blur-xl border border-border p-2 rounded-full shadow-lg">
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-full transition-colors flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted dark:hover:bg-white/10"
          title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </button>
        <div className="w-px h-5 bg-border mx-1" />
        <button
          onClick={toggleMute}
          className={`p-2.5 rounded-full transition-colors flex items-center justify-center ${
            isMuted
              ? 'text-red-500 hover:bg-red-500/10'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted dark:hover:bg-white/10'
          }`}
          title={isMuted ? "Unmute Voice Announcements" : "Mute Voice Announcements"}
        >
          {isMuted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
        </button>
      </div>

      {/* Bottom Right Controls (Language) */}
      <div className="fixed bottom-6 right-6 z-[60]">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 bg-card/80 backdrop-blur-xl border border-border px-5 py-3 rounded-full shadow-lg text-sm font-semibold transition-colors cursor-pointer outline-none text-muted-foreground hover:text-foreground hover:bg-muted dark:hover:bg-white/10">
            <Globe className="h-[18px] w-[18px]" />
            <span className="uppercase">{language}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-[200px] mb-2 max-h-[300px] overflow-y-auto">
            <DropdownMenuLabel>Platform Language</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {LANGUAGES.map((lang) => (
              <DropdownMenuItem
                key={lang.code}
                onClick={() => setLanguage(lang.code)}
                className="flex items-center justify-between cursor-pointer"
              >
                <span>{lang.name}</span>
                <span className="text-xs text-muted-foreground uppercase opacity-60">{lang.code}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
};

export default FloatingControls;
