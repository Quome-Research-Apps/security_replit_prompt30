import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { UsageMeter } from "@/components/usage-meter";
import { UpgradePrompt } from "@/components/upgrade-prompt";
import { Link } from "wouter";
import { 
  FolderKanban, 
  Users, 
  Zap, 
  HardDrive,
  ArrowRight,
  Plus,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { PRICING_TIERS, type TierType } from "@shared/schema";

interface DashboardData {
  subscription: {
    tier: TierType;
    status: string;
    currentPeriodEnd: string | null;
  };
  usage: {
    apiCalls: number;
    storageUsedMB: number;
    projectCount: number;
    teamMemberCount: number;
  };
  recentProjects: Array<{
    id: string;
    name: string;
    description: string | null;
    createdAt: string;
  }>;
}

export default function DashboardPage() {
  const { user } = useAuth();
  
  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["/api/dashboard"],
  });

  const tier = data?.subscription?.tier || "free";
  const limits = PRICING_TIERS[tier].limits;
  const usage = data?.usage || { apiCalls: 0, storageUsedMB: 0, projectCount: 0, teamMemberCount: 0 };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-48" />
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
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-6 w-32 mb-4" />
            <div className="space-y-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-greeting">
            {getGreeting()}, {user?.firstName || "there"}
          </h1>
          <p className="text-muted-foreground">
            Here's what's happening with your projects today.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/projects">
            <Button data-testid="button-new-project">
              <Plus className="h-4 w-4 mr-2" />
              New Project
            </Button>
          </Link>
        </div>
      </div>

      {tier === "free" && (
        <UpgradePrompt
          currentTier="free"
          feature="Advanced analytics and priority support"
          requiredTier="pro"
        />
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-primary/10">
                <FolderKanban className="h-5 w-5 text-primary" />
              </div>
              <Badge variant="secondary" data-testid="badge-projects-limit">
                {limits.projects === -1 ? "Unlimited" : `${usage.projectCount}/${limits.projects}`}
              </Badge>
            </div>
            <div className="mt-4">
              <p className="text-sm text-muted-foreground">Projects</p>
              <p className="text-2xl font-bold" data-testid="text-project-count">{usage.projectCount}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-chart-2/10">
                <Users className="h-5 w-5 text-chart-2" />
              </div>
              <Badge variant="secondary" data-testid="badge-team-limit">
                {limits.teamMembers === -1 ? "Unlimited" : `${usage.teamMemberCount}/${limits.teamMembers}`}
              </Badge>
            </div>
            <div className="mt-4">
              <p className="text-sm text-muted-foreground">Team Members</p>
              <p className="text-2xl font-bold" data-testid="text-team-count">{usage.teamMemberCount}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-chart-3/10">
                <Zap className="h-5 w-5 text-chart-3" />
              </div>
              <Badge variant="secondary" data-testid="badge-api-limit">
                {limits.apiCalls === -1 ? "Unlimited" : `${(usage.apiCalls / 1000).toFixed(1)}k/${limits.apiCalls / 1000}k`}
              </Badge>
            </div>
            <div className="mt-4">
              <p className="text-sm text-muted-foreground">API Calls</p>
              <p className="text-2xl font-bold" data-testid="text-api-count">{usage.apiCalls.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-chart-4/10">
                <HardDrive className="h-5 w-5 text-chart-4" />
              </div>
              <Badge variant="secondary" data-testid="badge-storage-limit">
                {limits.storageGB === -1 ? "Unlimited" : `${(usage.storageUsedMB / 1024).toFixed(1)}/${limits.storageGB}GB`}
              </Badge>
            </div>
            <div className="mt-4">
              <p className="text-sm text-muted-foreground">Storage Used</p>
              <p className="text-2xl font-bold" data-testid="text-storage-used">{(usage.storageUsedMB / 1024).toFixed(2)} GB</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-2">
            <div>
              <CardTitle>Usage Overview</CardTitle>
              <CardDescription>Your current usage this billing period</CardDescription>
            </div>
            <Link href="/usage">
              <Button variant="ghost" size="sm" data-testid="link-view-usage">
                View Details <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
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
          <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-2">
            <div>
              <CardTitle>Recent Projects</CardTitle>
              <CardDescription>Your most recently updated projects</CardDescription>
            </div>
            <Link href="/projects">
              <Button variant="ghost" size="sm" data-testid="link-view-projects">
                View All <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {data?.recentProjects && data.recentProjects.length > 0 ? (
              <div className="space-y-4">
                {data.recentProjects.slice(0, 4).map((project) => (
                  <div 
                    key={project.id} 
                    className="flex items-center justify-between p-3 rounded-lg hover-elevate"
                    data-testid={`project-item-${project.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <FolderKanban className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{project.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {project.description || "No description"}
                        </p>
                      </div>
                    </div>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <FolderKanban className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">No projects yet</p>
                <Link href="/projects">
                  <Button data-testid="button-create-first-project">
                    <Plus className="h-4 w-4 mr-2" />
                    Create your first project
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
