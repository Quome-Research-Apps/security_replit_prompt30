import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Link } from "wouter";
import { 
  CreditCard, 
  Download, 
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
} from "lucide-react";
import { PRICING_TIERS, type TierType } from "@shared/schema";
import { format } from "date-fns";

interface BillingData {
  subscription: {
    tier: TierType;
    status: string;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
  };
  invoices: Array<{
    id: string;
    amount: number;
    status: string;
    periodStart: string;
    periodEnd: string;
    paidAt: string | null;
    createdAt: string;
  }>;
}

export default function BillingPage() {
  const { data, isLoading } = useQuery<BillingData>({
    queryKey: ["/api/billing"],
  });

  const tier = data?.subscription?.tier || "free";
  const tierInfo = PRICING_TIERS[tier];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <Badge variant="default" className="bg-green-500"><CheckCircle2 className="h-3 w-3 mr-1" /> Paid</Badge>;
      case "pending":
        return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" /> Pending</Badge>;
      case "failed":
        return <Badge variant="destructive"><AlertCircle className="h-3 w-3 mr-1" /> Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-6 w-32 mb-4" />
              <Skeleton className="h-4 w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-6 w-32 mb-4" />
              <Skeleton className="h-4 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-billing-title">Billing & Subscription</h1>
        <p className="text-muted-foreground mt-1">
          Manage your subscription and view your billing history.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Current Plan
            </CardTitle>
            <CardDescription>Your active subscription</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold" data-testid="text-current-plan">{tierInfo.name}</h3>
                <p className="text-muted-foreground">
                  ${tierInfo.price}/month
                </p>
              </div>
              <Badge 
                variant={data?.subscription?.status === "active" ? "default" : "secondary"}
                data-testid="badge-subscription-status"
              >
                {data?.subscription?.status === "active" ? "Active" : data?.subscription?.status}
              </Badge>
            </div>

            <Separator />

            <div className="space-y-2 text-sm">
              {data?.subscription?.currentPeriodStart && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Current period started</span>
                  <span data-testid="text-period-start">
                    {format(new Date(data.subscription.currentPeriodStart), "MMM d, yyyy")}
                  </span>
                </div>
              )}
              {data?.subscription?.currentPeriodEnd && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Next billing date</span>
                  <span data-testid="text-next-billing">
                    {format(new Date(data.subscription.currentPeriodEnd), "MMM d, yyyy")}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-4">
              <Link href="/pricing">
                <Button className="w-full" data-testid="button-change-plan">
                  Change Plan
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Plan Details
            </CardTitle>
            <CardDescription>What's included in your plan</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {tierInfo.features.map((feature, index) => (
                <li key={index} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Billing History</CardTitle>
          <CardDescription>Your past invoices and payments</CardDescription>
        </CardHeader>
        <CardContent>
          {data?.invoices && data.invoices.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium text-sm">Date</th>
                    <th className="text-left py-3 px-4 font-medium text-sm">Period</th>
                    <th className="text-left py-3 px-4 font-medium text-sm">Amount</th>
                    <th className="text-left py-3 px-4 font-medium text-sm">Status</th>
                    <th className="text-right py-3 px-4 font-medium text-sm">Invoice</th>
                  </tr>
                </thead>
                <tbody>
                  {data.invoices.map((invoice) => (
                    <tr key={invoice.id} className="border-b last:border-0" data-testid={`invoice-row-${invoice.id}`}>
                      <td className="py-3 px-4 text-sm">
                        {format(new Date(invoice.createdAt), "MMM d, yyyy")}
                      </td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">
                        {format(new Date(invoice.periodStart), "MMM d")} - {format(new Date(invoice.periodEnd), "MMM d, yyyy")}
                      </td>
                      <td className="py-3 px-4 text-sm font-medium">
                        ${(invoice.amount / 100).toFixed(2)}
                      </td>
                      <td className="py-3 px-4">
                        {getStatusBadge(invoice.status)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button variant="ghost" size="sm" data-testid={`button-download-${invoice.id}`}>
                          <Download className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8">
              <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground" data-testid="text-no-invoices">No invoices yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Your billing history will appear here once you upgrade to a paid plan.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
