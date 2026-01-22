import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, Sparkles, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { PRICING_TIERS, type TierType } from "@shared/schema";

interface SubscriptionData {
  tier: TierType;
  status: string;
}

const tierOrder: TierType[] = ["free", "pro", "enterprise"];

const featureComparison = [
  { name: "Projects", free: "3", pro: "25", enterprise: "Unlimited" },
  { name: "Team Members", free: "1", pro: "5", enterprise: "Unlimited" },
  { name: "API Calls/month", free: "1,000", pro: "50,000", enterprise: "Unlimited" },
  { name: "Storage", free: "1 GB", pro: "25 GB", enterprise: "500 GB" },
  { name: "Custom Domains", free: false, pro: true, enterprise: true },
  { name: "API Access", free: false, pro: true, enterprise: true },
  { name: "Priority Support", free: false, pro: true, enterprise: true },
  { name: "SSO Integration", free: false, pro: false, enterprise: true },
  { name: "Audit Logs", free: false, pro: false, enterprise: true },
  { name: "Custom SLA", free: false, pro: false, enterprise: true },
];

export default function PricingPage() {
  const { toast } = useToast();

  const { data: subscription, isLoading } = useQuery<SubscriptionData>({
    queryKey: ["/api/subscription"],
  });

  const changePlanMutation = useMutation({
    mutationFn: async (newTier: TierType) => {
      return apiRequest("POST", "/api/subscription/change", { tier: newTier });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subscription"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({
        title: "Plan Updated",
        description: "Your subscription has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to change plan. Please try again.",
        variant: "destructive",
      });
    },
  });

  const currentTier = subscription?.tier || "free";
  const currentTierIndex = tierOrder.indexOf(currentTier);

  const getButtonText = (tier: TierType) => {
    const tierIndex = tierOrder.indexOf(tier);
    if (tier === currentTier) return "Current Plan";
    if (tierIndex > currentTierIndex) return "Upgrade";
    return "Downgrade";
  };

  const getButtonVariant = (tier: TierType): "default" | "outline" | "secondary" => {
    const tierIndex = tierOrder.indexOf(tier);
    if (tier === currentTier) return "secondary";
    if (tierIndex > currentTierIndex) return "default";
    return "outline";
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-6 w-24 mb-4" />
                <Skeleton className="h-10 w-20 mb-4" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-pricing-title">Pricing Plans</h1>
        <p className="text-muted-foreground mt-1">
          Choose the perfect plan for your team. Upgrade or downgrade anytime.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {(Object.entries(PRICING_TIERS) as [TierType, typeof PRICING_TIERS[TierType]][]).map(([tier, info]) => (
          <Card 
            key={tier} 
            className={`relative ${tier === "pro" ? "border-primary shadow-lg" : ""} ${tier === currentTier ? "ring-2 ring-primary" : ""}`}
          >
            {tier === "pro" && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <Badge data-testid="badge-popular">Most Popular</Badge>
              </div>
            )}
            {tier === currentTier && (
              <div className="absolute top-4 right-4">
                <Badge variant="secondary" data-testid="badge-current">Current</Badge>
              </div>
            )}
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                <CardTitle data-testid={`text-tier-${tier}`}>{info.name}</CardTitle>
              </div>
              <CardDescription>
                {tier === "free" && "Great for getting started"}
                {tier === "pro" && "Perfect for growing teams"}
                {tier === "enterprise" && "For large organizations"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <span className="text-4xl font-bold" data-testid={`text-price-${tier}`}>${info.price}</span>
                {info.price > 0 && <span className="text-muted-foreground">/month</span>}
              </div>

              <ul className="space-y-3">
                {info.features.map((feature, index) => (
                  <li key={index} className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-primary flex-shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Button 
                className="w-full" 
                variant={getButtonVariant(tier)}
                disabled={tier === currentTier || changePlanMutation.isPending}
                onClick={() => changePlanMutation.mutate(tier)}
                data-testid={`button-select-${tier}`}
              >
                {changePlanMutation.isPending ? "Processing..." : getButtonText(tier)}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Feature Comparison</CardTitle>
          <CardDescription>See what's included in each plan</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-medium">Feature</th>
                  <th className="text-center py-3 px-4 font-medium">Free</th>
                  <th className="text-center py-3 px-4 font-medium">Pro</th>
                  <th className="text-center py-3 px-4 font-medium">Enterprise</th>
                </tr>
              </thead>
              <tbody>
                {featureComparison.map((feature, index) => (
                  <tr key={index} className="border-b last:border-0">
                    <td className="py-3 px-4 text-sm">{feature.name}</td>
                    <td className="py-3 px-4 text-center text-sm">
                      {typeof feature.free === "boolean" ? (
                        feature.free ? (
                          <Check className="h-4 w-4 text-primary mx-auto" />
                        ) : (
                          <X className="h-4 w-4 text-muted-foreground mx-auto" />
                        )
                      ) : (
                        feature.free
                      )}
                    </td>
                    <td className="py-3 px-4 text-center text-sm">
                      {typeof feature.pro === "boolean" ? (
                        feature.pro ? (
                          <Check className="h-4 w-4 text-primary mx-auto" />
                        ) : (
                          <X className="h-4 w-4 text-muted-foreground mx-auto" />
                        )
                      ) : (
                        feature.pro
                      )}
                    </td>
                    <td className="py-3 px-4 text-center text-sm">
                      {typeof feature.enterprise === "boolean" ? (
                        feature.enterprise ? (
                          <Check className="h-4 w-4 text-primary mx-auto" />
                        ) : (
                          <X className="h-4 w-4 text-muted-foreground mx-auto" />
                        )
                      ) : (
                        feature.enterprise
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
