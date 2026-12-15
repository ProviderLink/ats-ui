import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';
import { PencilIcon } from 'lucide-react';
import type { MouseEvent } from 'react';

/**
 * Small icon-only button (edit by default) with a tooltip naming what it
 * does. Clicks never reach a clickable row or card underneath.
 */
export function IconActionButton({
  label,
  onClick,
  icon: Icon = PencilIcon,
  className,
}: {
  /** Tooltip and accessible name, e.g. "Edit hire date". */
  label: string;
  onClick: () => void;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={label}
          className={cn(
            'text-muted-foreground hover:text-foreground',
            className
          )}
          onClick={(e: MouseEvent) => {
            e.stopPropagation();
            onClick();
          }}
        >
          <Icon />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
