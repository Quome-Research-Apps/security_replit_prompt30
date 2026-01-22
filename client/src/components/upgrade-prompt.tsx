import { Zap, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "wouter";
import { PRICING_TIERS, type TierType } from "@shared/schema";

interface UpgradePromptProps {
  currentTier: TierType;
  feature: string;
  requiredTier: TierType;
  compact?: boolean;
}

export function UpgradePrompt({ currentTier, feature, requiredTier, compact = false }: UpgradePromptProps) {
  const tierInfo = PRICING_TIERS[requiredTier];

  if (compact) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Zap className="h-4 w-4 text-primary" />
        <span>Upgrade to {tierInfo.name} to unlock {feature}</span>
        <Link href="/pricing">
          <Button variant="link" size="sm" className="h-auto p-0" data-testid="link-upgrade-compact">
            Upgrade <ArrowUpRight className="h-3 w-3 ml-1" />
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          <div className="p-2 rounded-lg bg-primary/10">
            <Zap className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-lg" data-testid="text-upgrade-title">Upgrade to {tierInfo.name}</h3>
            <p className="text-muted-foreground mt-1" data-testid="text-upgrade-description">
              {feature} is available on the {tierInfo.name} plan. Upgrade now to unlock this feature and more.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <Link href="/pricing">
                <Button data-testid="button-upgrade-now">
                  Upgrade to {tierInfo.name} - ${tierInfo.price}/mo
                </Button>
              </Link>
              <Link href="/pricing">
                <Button variant="ghost" data-testid="link-compare-plans">
                  Compare plans
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
