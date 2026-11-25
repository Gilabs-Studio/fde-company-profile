import * as React from 'react';
import { Sun, Moon, Laptop } from 'lucide-react';
import { useTheme } from '@/shared/lib/theme';
import { DropdownMenu, DropdownMenuItem } from '@/shared/ui/dropdown-menu';
import { IconButton } from '@/shared/ui/icon-button';

export const ThemeToggle: React.FC = () => {
  const { theme, setTheme } = useTheme();

  const themeIcon = {
    light: <Sun className="w-4 h-4 text-warning" />,
    dark: <Moon className="w-4 h-4 text-primary" />,
    system: <Laptop className="w-4 h-4 text-text-muted" />,
  }[theme];

  return (
    <DropdownMenu
      align="right"
      trigger={
        <IconButton
          variant="ghost"
          size="sm"
          aria-label={`Ganti tema tampilan (saat ini: ${theme})`}
        >
          {themeIcon}
        </IconButton>
      }
    >
      <DropdownMenuItem
        icon={<Sun className="w-4 h-4 text-warning" />}
        onClick={() => setTheme('light')}
      >
        <span>Mode Terang</span>
      </DropdownMenuItem>
      <DropdownMenuItem
        icon={<Moon className="w-4 h-4 text-primary" />}
        onClick={() => setTheme('dark')}
      >
        <span>Mode Gelap</span>
      </DropdownMenuItem>
      <DropdownMenuItem
        icon={<Laptop className="w-4 h-4 text-text-muted" />}
        onClick={() => setTheme('system')}
      >
        <span>Mengikuti Sistem</span>
      </DropdownMenuItem>
    </DropdownMenu>
  );
};
