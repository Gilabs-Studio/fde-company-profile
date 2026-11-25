import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface SettingsCategoryItem {
  id: string;
  label: string;
  sublabel: string;
}

export interface SettingsLayoutProps {
  activeCategory: string | null;
  onSelectCategory: (id: string | null) => void;
  categories: SettingsCategoryItem[];
  renderCategory: (categoryId: string) => React.ReactNode;
}

export function SettingsLayout({
  activeCategory,
  onSelectCategory,
  categories,
  renderCategory,
}: SettingsLayoutProps) {
  const currentCategory = categories.find((c) => c.id === activeCategory);

  return (
    <div className="w-full max-w-2xl mx-auto py-4 space-y-4">
      {/* Title outside card container (mirrors thread-management SettingsLayout) */}
      <div className="flex items-center min-h-9">
        {activeCategory && currentCategory ? (
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground hover:opacity-80 transition-opacity cursor-pointer select-none min-h-[44px]"
          >
            <ChevronLeft className="h-5 w-5 text-muted-foreground shrink-0" aria-hidden="true" />
            <span>{currentCategory.label}</span>
          </button>
        ) : (
          <h1 className="text-xl font-bold tracking-tight text-foreground select-none">
            Pengaturan
          </h1>
        )}
      </div>

      {/* Minimalist Threads-style container */}
      <div className="threads-container overflow-hidden">
        {!activeCategory ? (
          <div className="divide-y divide-border/40">
            {categories.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectCategory(item.id)}
                className="w-full flex items-center justify-between p-5 text-left hover:bg-surface-raised transition-colors cursor-pointer select-none group min-h-[44px]"
              >
                <div className="space-y-0.5 pr-4">
                  <div className="text-sm font-semibold text-foreground group-hover:text-link transition-colors">
                    {item.label}
                  </div>
                  <div className="text-xs text-muted-foreground">{item.sublabel}</div>
                </div>
                <ChevronRight
                  className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        ) : (
          <div>{renderCategory(activeCategory)}</div>
        )}
      </div>
    </div>
  );
}
