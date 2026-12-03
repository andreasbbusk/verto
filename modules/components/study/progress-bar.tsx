'use client';

import { cn } from '@/modules/lib/utils';

interface ProgressBarProps {
  current: number;
  total: number;
  onProgressClick?: (index: number) => void;
  className?: string;
  showNumbers?: boolean;
}

export function ProgressBar({ 
  current, 
  total, 
  onProgressClick, 
  className,
  showNumbers = true 
}: ProgressBarProps) {
  const percentage = total > 0 ? ((current + 1) / total) * 100 : 0;
  const maxDots = 10;
  const dotsToRender = total > maxDots ? maxDots : total;
  const dotIndices = Array.from({ length: dotsToRender }, (_, index) => {
    if (dotsToRender === 1) {
      return 0;
    }

    const progress = index / (dotsToRender - 1);
    return Math.round(progress * (total - 1));
  });
  const activeDotPosition = dotIndices.reduce((closestIndex, value, index) => {
    const closestDistance = Math.abs(dotIndices[closestIndex] - current);
    const valueDistance = Math.abs(value - current);
    return valueDistance < closestDistance ? index : closestIndex;
  }, 0);

  return (
    <div className={cn("space-y-3", className)}>
      {/* Progress bar */}
      <div className="relative">
        <div className="w-full bg-muted border rounded-full h-2">
          <div
            className="h-2 w-full origin-left rounded-full bg-primary transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
            style={{ transform: `scaleX(${percentage / 100})` }}
          />
        </div>

        {/* Progress text */}
        {showNumbers && (
          <div className="mt-1 flex justify-between text-xs text-muted-foreground tabular-nums">
            <span>Card {current + 1}</span>
            <span>{Math.round(percentage)}%</span>
            <span>of {total}</span>
          </div>
        )}
      </div>

      {/* Clickable dots for direct navigation */}
      {total > 1 && onProgressClick && (
        <div className="flex justify-center">
          <div
            className={cn(
              "flex items-center gap-2"
            )}
          >
            {dotIndices.map((index, dotPosition) => (
              <button
                key={index}
                onClick={() => onProgressClick(index)}
                className="flex size-8 items-center justify-center"
                title={`Go to card ${index + 1}`}
              >
                <span
                  className={cn(
                    "size-2.5 rounded-full",
                    dotPosition === activeDotPosition
                      ? "bg-primary shadow-sm ring-2 ring-primary/20"
                      : index < current
                        ? "bg-primary/60"
                        : "bg-muted border",
                  )}
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
