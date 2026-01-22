import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface UsageMeterProps {
  label: string;
  current: number;
  limit: number;
  unit?: string;
  showPercentage?: boolean;
}

export function UsageMeter({ label, current, limit, unit = "", showPercentage = true }: UsageMeterProps) {
  const isUnlimited = limit === -1;
  const percentage = isUnlimited ? 0 : Math.min((current / limit) * 100, 100);
  const isNearLimit = percentage >= 80;
  const isOverLimit = percentage >= 100;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium" data-testid={`text-usage-label-${label.toLowerCase().replace(/\s+/g, '-')}`}>{label}</span>
        <span className={cn(
          "text-muted-foreground",
          isNearLimit && "text-yellow-600 dark:text-yellow-500",
          isOverLimit && "text-destructive"
        )} data-testid={`text-usage-value-${label.toLowerCase().replace(/\s+/g, '-')}`}>
          {current.toLocaleString()}{unit} / {isUnlimited ? "Unlimited" : `${limit.toLocaleString()}${unit}`}
        </span>
      </div>
      {!isUnlimited && (
        <Progress 
          value={percentage} 
          className={cn(
            "h-2",
            isOverLimit && "[&>div]:bg-destructive",
            isNearLimit && !isOverLimit && "[&>div]:bg-yellow-500"
          )}
        />
      )}
      {showPercentage && !isUnlimited && (
        <p className={cn(
          "text-xs text-muted-foreground",
          isNearLimit && "text-yellow-600 dark:text-yellow-500",
          isOverLimit && "text-destructive"
        )}>
          {percentage.toFixed(0)}% used
          {isNearLimit && !isOverLimit && " - approaching limit"}
          {isOverLimit && " - limit reached"}
        </p>
      )}
    </div>
  );
}
