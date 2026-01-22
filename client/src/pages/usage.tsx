import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { UsageMeter } from "@/components/usage-meter";
import { UpgradePrompt } from "@/components/upgrade-prompt";
import { 
  BarChart3, 
  Zap, 
  HardDrive,
  FolderKanban,
  Users,
  TrendingUp,
  Calendar,
} from "lucide-react";
import { PRICING_TIERS, type TierType } from "@shared/schema";
import { format } from "date-fns";

interface UsageData {
  subscription: {
    tier: TierType;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
  };
  usage: {
    apiCalls: number;
    storageUsedMB: number;
    projectCount: number;
    teamMemberCount: number;
  };
  history: Array<{
    date: string;
    apiCalls: number;
    storageUsedMB: number;
  }>;
}

export default function UsagePage() {
  const { data, isLoading } = useQuery<UsageData>({
    queryKey: ["/api/usage"],
  });

  const tier = data?.subscription?.tier || "free";
  const limits = PRICING_TIERS[tier].limits;
  const usage = data?.usage || { apiCalls: 0, storageUsedMB: 0, projectCount: 0, teamMemberCount: 0 };

  const isNearingLimit = (current: number, limit: number) => {
    if (limit === -1) return false;
    return (current / limit) >= 0.8;
  };

  const needsUpgrade = 
    isNearingLimit(usage.apiCalls, limits.apiCalls) ||
    isNearingLimit(usage.storageUsedMB, limits.storageGB * 1024) ||
    isNearingLimit(usage.projectCount, limits.projects) ||
    isNearingLimit(usage.teamMemberCount, limits.teamMembers);

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-usage-title">Usage & Limits</h1>
          <p className="text-muted-foreground mt-1">
            Monitor your resource usage and plan limits.
          </p>
        </div>
        {data?.subscription?.currentPeriodStart && data?.subscription?.currentPeriodEnd && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>
              Current period: {format(new Date(data.subscription.currentPeriodStart), "MMM d")} - {format(new Date(data.subscription.currentPeriodEnd), "MMM d, yyyy")}
            </span>
          </div>
        )}
      </div>

      {needsUpgrade && tier !== "enterprise" && (
        <UpgradePrompt
          currentTier={tier}
          feature="Higher limits"
          requiredTier={tier === "free" ? "pro" : "enterprise"}
        />
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 rounded-lg bg-chart-3/10">
                <Zap className="h-5 w-5 text-chart-3" />
              </div>
              <Badge variant="secondary">
                {limits.apiCalls === -1 ? "Unlimited" : `${limits.apiCalls.toLocaleString()}/mo`}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-1">API Calls</p>
            <p className="text-2xl font-bold" data-testid="text-api-calls">{usage.apiCalls.toLocaleString()}</p>
            {limits.apiCalls !== -1 && (
              <p className="text-xs text-muted-foreground mt-1">
                {((usage.apiCalls / limits.apiCalls) * 100).toFixed(1)}% used
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 rounded-lg bg-chart-4/10">
                <HardDrive className="h-5 w-5 text-chart-4" />
              </div>
              <Badge variant="secondary">
                {limits.storageGB === -1 ? "Unlimited" : `${limits.storageGB} GB`}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-1">Storage</p>
            <p className="text-2xl font-bold" data-testid="text-storage">{(usage.storageUsedMB / 1024).toFixed(2)} GB</p>
            {limits.storageGB !== -1 && (
              <p className="text-xs text-muted-foreground mt-1">
                {((usage.storageUsedMB / (limits.storageGB * 1024)) * 100).toFixed(1)}% used
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 rounded-lg bg-primary/10">
                <FolderKanban className="h-5 w-5 text-primary" />
              </div>
              <Badge variant="secondary">
                {limits.projects === -1 ? "Unlimited" : `${limits.projects} max`}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-1">Projects</p>
            <p className="text-2xl font-bold" data-testid="text-projects">{usage.projectCount}</p>
            {limits.projects !== -1 && (
              <p className="text-xs text-muted-foreground mt-1">
                {((usage.projectCount / limits.projects) * 100).toFixed(1)}% used
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 rounded-lg bg-chart-2/10">
                <Users className="h-5 w-5 text-chart-2" />
              </div>
              <Badge variant="secondary">
                {limits.teamMembers === -1 ? "Unlimited" : `${limits.teamMembers} max`}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-1">Team Members</p>
            <p className="text-2xl font-bold" data-testid="text-team">{usage.teamMemberCount}</p>
            {limits.teamMembers !== -1 && (
              <p className="text-xs text-muted-foreground mt-1">
                {((usage.teamMemberCount / limits.teamMembers) * 100).toFixed(1)}% used
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Resource Usage
            </CardTitle>
            <CardDescription>Detailed breakdown of your resource consumption</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <UsageMeter 
              label="API Calls" 
              current={usage.apiCalls} 
              limit={limits.apiCalls}
            />
            <UsageMeter 
              label="Storage" 
              current={usage.storageUsedMB} 
              limit={limits.storageGB * 1024}
              unit=" MB"
            />
            <UsageMeter 
              label="Projects" 
              current={usage.projectCount} 
              limit={limits.projects}
            />
            <UsageMeter 
              label="Team Members" 
              current={usage.teamMemberCount} 
              limit={limits.teamMembers}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Usage Trends
            </CardTitle>
            <CardDescription>Your usage over the current billing period</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Usage charts coming soon</p>
                <p className="text-sm mt-1">Track your usage trends over time</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Plan Limits</CardTitle>
          <CardDescription>Your current plan includes these limits</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground mb-1">API Calls/month</p>
              <p className="text-xl font-semibold">
                {limits.apiCalls === -1 ? "Unlimited" : limits.apiCalls.toLocaleString()}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground mb-1">Storage</p>
              <p className="text-xl font-semibold">
                {limits.storageGB === -1 ? "Unlimited" : `${limits.storageGB} GB`}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground mb-1">Projects</p>
              <p className="text-xl font-semibold">
                {limits.projects === -1 ? "Unlimited" : limits.projects}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground mb-1">Team Members</p>
              <p className="text-xl font-semibold">
                {limits.teamMembers === -1 ? "Unlimited" : limits.teamMembers}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
