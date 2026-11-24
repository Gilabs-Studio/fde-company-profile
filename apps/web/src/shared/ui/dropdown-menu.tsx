import * as React from 'react';
import { cn } from '@/shared/lib/cn';

export interface DropdownMenuItemProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'danger';
  icon?: React.ReactNode;
}

export const DropdownMenuItem = React.forwardRef<HTMLButtonElement, DropdownMenuItemProps>(
  ({ className, variant = 'default', icon, children, onClick, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        role="menuitem"
        onClick={onClick}
        className={cn(
          'flex items-center w-full px-3 py-2 text-sm rounded-md transition-colors text-left cursor-pointer select-none focus:outline-none focus:bg-surface-raised',
          variant === 'default' && 'text-text hover:bg-surface-raised',
          variant === 'danger' && 'text-danger hover:bg-danger-subtle focus:bg-danger-subtle',
          className
        )}
        {...props}
      >
        {icon && <span className="mr-2.5 shrink-0 text-current">{icon}</span>}
        <span className="truncate">{children}</span>
      </button>
    );
  }
);

DropdownMenuItem.displayName = 'DropdownMenuItem';

export const DropdownMenuDivider: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => (
  <div
    role="separator"
    className={cn('h-px my-1 bg-border-subtle -mx-1', className)}
    {...props}
  />
);

DropdownMenuDivider.displayName = 'DropdownMenuDivider';

export interface DropdownMenuProps {
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: 'left' | 'right';
  className?: string;
}

export const DropdownMenu: React.FC<DropdownMenuProps> = ({
  trigger,
  children,
  align = 'left',
  className,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLDivElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  const toggleOpen = () => setIsOpen((prev) => !prev);
  const close = React.useCallback(() => {
    setIsOpen(false);
    const triggerBtn = triggerRef.current?.querySelector('button');
    triggerBtn?.focus?.();
  }, []);

  // Handle click outside
  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        close();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen, close]);

  // Keyboard navigation inside menu (ArrowDown, ArrowUp, Home, End, Escape)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }

    const items = menuRef.current?.querySelectorAll<HTMLButtonElement>(
      '[role="menuitem"]:not([disabled])'
    );
    if (!items || items.length === 0) return;

    const currentIndex = Array.from(items).indexOf(document.activeElement as HTMLButtonElement);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
      items[nextIndex].focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
      items[prevIndex].focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0].focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1].focus();
    }
  };

  // Focus first menu item on open
  React.useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        const firstItem = menuRef.current?.querySelector<HTMLButtonElement>(
          '[role="menuitem"]:not([disabled])'
        );
        firstItem?.focus();
      }, 30);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className="relative inline-block text-left"
    >
      <div ref={triggerRef} onClick={toggleOpen} className="inline-flex cursor-pointer">
        {trigger}
      </div>

      {isOpen && (
        <div
          ref={menuRef}
          role="menu"
          aria-orientation="vertical"
          className={cn(
            'absolute mt-2 w-56 rounded-md border border-border bg-surface-overlay text-text p-1 shadow-lg z-dropdown focus:outline-none',
            align === 'right' ? 'right-0' : 'left-0',
            className
          )}
        >
          {React.Children.map(children, (child) => {
            if (React.isValidElement(child)) {
              const childType = child.type as { displayName?: string };
              if (childType.displayName === 'DropdownMenuItem') {
                const itemChild = child as React.ReactElement<{ onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void }>;
                return React.cloneElement(itemChild, {
                  onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
                    itemChild.props.onClick?.(e);
                    close();
                  },
                });
              }
            }
            return child;
          })}
        </div>
      )}
    </div>
  );
};

DropdownMenu.displayName = 'DropdownMenu';
