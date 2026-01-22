import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { PRICING_TIERS, type TierType, insertProjectSchema, insertTeamInviteSchema } from "@shared/schema";
import { z } from "zod";
import { randomUUID } from "crypto";

const changePlanSchema = z.object({
  tier: z.enum(["free", "pro", "enterprise"]),
});

const createProjectSchema = z.object({
  name: z.string().min(1, "Project name is required").max(100),
  description: z.string().max(500).optional().nullable(),
});

const inviteSchema = z.object({
  email: z.string().email("Valid email is required"),
  role: z.enum(["member", "admin"]).default("member"),
});

async function checkFeatureAccess(userId: string, feature: "api" | "storage" | "projects" | "team"): Promise<{ allowed: boolean; limit: number; current: number }> {
  const subscription = await storage.getSubscription(userId);
  const tier = (subscription?.tier || "free") as TierType;
  const limits = PRICING_TIERS[tier].limits;
  
  const now = new Date();
  const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  
  switch (feature) {
    case "api": {
      const usage = await storage.getUsage(userId, periodStart, periodEnd);
      const current = usage?.apiCalls || 0;
      const limit = limits.apiCalls;
      return { allowed: limit === -1 || current < limit, limit, current };
    }
    case "storage": {
      const usage = await storage.getUsage(userId, periodStart, periodEnd);
      const currentMB = usage?.storageUsedMB || 0;
      const limit = limits.storageGB * 1024;
      return { allowed: limit === -1 || currentMB < limit, limit, current: currentMB };
    }
    case "projects": {
      const current = await storage.getProjectCount(userId);
      const limit = limits.projects;
      return { allowed: limit === -1 || current < limit, limit, current };
    }
    case "team": {
      const current = await storage.getTeamMemberCount(userId);
      const limit = limits.teamMembers;
      return { allowed: limit === -1 || current < limit, limit, current };
    }
    default:
      return { allowed: true, limit: -1, current: 0 };
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  app.use("/api", async (req: any, res, next) => {
    if (req.path === "/login" || req.path === "/logout" || req.path === "/callback" || req.path === "/auth/user") {
      return next();
    }
    
    if (req.user?.claims?.sub) {
      await storage.incrementApiCalls(req.user.claims.sub);
    }
    next();
  });

  app.get("/api/subscription", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let subscription = await storage.getSubscription(userId);
      
      if (!subscription) {
        subscription = await storage.createSubscription({
          userId,
          tier: "free",
          status: "active",
        });
      }
      
      res.json(subscription);
    } catch (error) {
      console.error("Error fetching subscription:", error);
      res.status(500).json({ message: "Failed to fetch subscription" });
    }
  });

  app.post("/api/subscription/change", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const result = changePlanSchema.safeParse(req.body);
      
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }
      
      const { tier } = result.data;
      let subscription = await storage.getSubscription(userId);
      
      if (!subscription) {
        subscription = await storage.createSubscription({
          userId,
          tier,
          status: "active",
        });
      } else {
        subscription = await storage.updateSubscription(userId, tier as TierType);
      }
      
      if (tier !== "free") {
        const tierInfo = PRICING_TIERS[tier as TierType];
        await storage.createInvoice({
          userId,
          subscriptionId: subscription!.id,
          amount: tierInfo.price * 100,
          status: "paid",
          periodStart: new Date(),
          periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          paidAt: new Date(),
        });
      }
      
      res.json(subscription);
    } catch (error) {
      console.error("Error changing subscription:", error);
      res.status(500).json({ message: "Failed to change subscription" });
    }
  });

  app.get("/api/features/check/:feature", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const feature = req.params.feature as "api" | "storage" | "projects" | "team";
      
      if (!["api", "storage", "projects", "team"].includes(feature)) {
        return res.status(400).json({ message: "Invalid feature type" });
      }
      
      const access = await checkFeatureAccess(userId, feature);
      res.json(access);
    } catch (error) {
      console.error("Error checking feature access:", error);
      res.status(500).json({ message: "Failed to check feature access" });
    }
  });

  app.get("/api/dashboard", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      let subscription = await storage.getSubscription(userId);
      if (!subscription) {
        subscription = await storage.createSubscription({
          userId,
          tier: "free",
          status: "active",
        });
      }
      
      const now = new Date();
      const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      
      let usage = await storage.getUsage(userId, periodStart, periodEnd);
      if (!usage) {
        usage = await storage.createOrUpdateUsage(userId, {
          apiCalls: Math.floor(Math.random() * 200) + 10,
          storageUsedMB: Math.floor(Math.random() * 50) + 5,
        });
      }
      
      const projectCount = await storage.getProjectCount(userId);
      const teamMemberCount = await storage.getTeamMemberCount(userId);
      const recentProjects = await storage.getProjects(userId);
      
      res.json({
        subscription: {
          tier: subscription.tier,
          status: subscription.status,
          currentPeriodEnd: subscription.currentPeriodEnd,
        },
        usage: {
          apiCalls: usage.apiCalls,
          storageUsedMB: usage.storageUsedMB,
          projectCount,
          teamMemberCount,
        },
        recentProjects: recentProjects.slice(0, 5),
      });
    } catch (error) {
      console.error("Error fetching dashboard:", error);
      res.status(500).json({ message: "Failed to fetch dashboard data" });
    }
  });

  app.get("/api/billing", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      let subscription = await storage.getSubscription(userId);
      if (!subscription) {
        subscription = await storage.createSubscription({
          userId,
          tier: "free",
          status: "active",
        });
      }
      
      const invoices = await storage.getInvoices(userId);
      
      res.json({
        subscription: {
          tier: subscription.tier,
          status: subscription.status,
          currentPeriodStart: subscription.currentPeriodStart,
          currentPeriodEnd: subscription.currentPeriodEnd,
        },
        invoices,
      });
    } catch (error) {
      console.error("Error fetching billing:", error);
      res.status(500).json({ message: "Failed to fetch billing data" });
    }
  });

  app.get("/api/projects", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      let subscription = await storage.getSubscription(userId);
      if (!subscription) {
        subscription = await storage.createSubscription({
          userId,
          tier: "free",
          status: "active",
        });
      }
      
      const projectList = await storage.getProjects(userId);
      
      res.json({
        subscription: { tier: subscription.tier },
        projects: projectList,
      });
    } catch (error) {
      console.error("Error fetching projects:", error);
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  app.post("/api/projects", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const result = createProjectSchema.safeParse(req.body);
      
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }
      
      const { name, description } = result.data;
      const access = await checkFeatureAccess(userId, "projects");
      
      if (!access.allowed) {
        return res.status(403).json({ 
          message: `Project limit reached (${access.current}/${access.limit}). Please upgrade your plan.`,
          upgradeRequired: true 
        });
      }
      
      const project = await storage.createProject({
        name,
        description: description || null,
        userId,
      });
      
      res.json(project);
    } catch (error) {
      console.error("Error creating project:", error);
      res.status(500).json({ message: "Failed to create project" });
    }
  });

  app.delete("/api/projects/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const projectId = req.params.id;
      
      await storage.deleteProject(projectId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting project:", error);
      res.status(500).json({ message: "Failed to delete project" });
    }
  });

  app.get("/api/team", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      let subscription = await storage.getSubscription(userId);
      if (!subscription) {
        subscription = await storage.createSubscription({
          userId,
          tier: "free",
          status: "active",
        });
      }
      
      let team = await storage.getTeam(userId);
      if (!team) {
        team = await storage.createTeam({
          name: "My Team",
          ownerId: userId,
        });
      }
      
      const members = await storage.getTeamMembers(team.id);
      const pendingInvites = await storage.getTeamInvites(team.id);
      
      res.json({
        subscription: { tier: subscription.tier },
        team,
        members,
        pendingInvites,
        currentUserId: userId,
      });
    } catch (error) {
      console.error("Error fetching team:", error);
      res.status(500).json({ message: "Failed to fetch team data" });
    }
  });

  app.post("/api/team/invite", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const result = inviteSchema.safeParse(req.body);
      
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }
      
      const { email, role } = result.data;
      const access = await checkFeatureAccess(userId, "team");
      
      if (!access.allowed) {
        return res.status(403).json({ 
          message: `Team member limit reached (${access.current}/${access.limit}). Please upgrade your plan.`,
          upgradeRequired: true 
        });
      }
      
      let team = await storage.getTeam(userId);
      if (!team) {
        team = await storage.createTeam({
          name: "My Team",
          ownerId: userId,
        });
      }
      
      const invite = await storage.createTeamInvite({
        teamId: team.id,
        email,
        role: role || "member",
        invitedById: userId,
        token: randomUUID(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });
      
      res.json(invite);
    } catch (error) {
      console.error("Error creating invite:", error);
      res.status(500).json({ message: "Failed to create invite" });
    }
  });

  app.delete("/api/team/members/:id", isAuthenticated, async (req: any, res) => {
    try {
      const memberId = req.params.id;
      await storage.removeTeamMember(memberId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing member:", error);
      res.status(500).json({ message: "Failed to remove team member" });
    }
  });

  app.get("/api/usage", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      let subscription = await storage.getSubscription(userId);
      if (!subscription) {
        subscription = await storage.createSubscription({
          userId,
          tier: "free",
          status: "active",
        });
      }
      
      const now = new Date();
      const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      
      let usage = await storage.getUsage(userId, periodStart, periodEnd);
      if (!usage) {
        usage = await storage.createOrUpdateUsage(userId, {
          apiCalls: Math.floor(Math.random() * 200) + 10,
          storageUsedMB: Math.floor(Math.random() * 50) + 5,
        });
      }
      
      const projectCount = await storage.getProjectCount(userId);
      const teamMemberCount = await storage.getTeamMemberCount(userId);
      
      const history = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        history.push({
          date: date.toISOString().split('T')[0],
          apiCalls: Math.floor(Math.random() * 100) + 10,
          storageUsedMB: Math.floor(Math.random() * 10) + 1,
        });
      }
      
      res.json({
        subscription: {
          tier: subscription.tier,
          currentPeriodStart: subscription.currentPeriodStart,
          currentPeriodEnd: subscription.currentPeriodEnd,
        },
        usage: {
          apiCalls: usage.apiCalls,
          storageUsedMB: usage.storageUsedMB,
          projectCount,
          teamMemberCount,
        },
        history,
      });
    } catch (error) {
      console.error("Error fetching usage:", error);
      res.status(500).json({ message: "Failed to fetch usage data" });
    }
  });

  app.post("/api/usage/track", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { type, amount } = req.body;
      
      if (type === "api") {
        await storage.incrementApiCalls(userId, amount || 1);
      } else if (type === "storage") {
        const now = new Date();
        const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        const usage = await storage.getUsage(userId, periodStart, periodEnd);
        await storage.createOrUpdateUsage(userId, {
          storageUsedMB: (usage?.storageUsedMB || 0) + (amount || 0),
        });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error tracking usage:", error);
      res.status(500).json({ message: "Failed to track usage" });
    }
  });

  app.get("/api/limits", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const subscription = await storage.getSubscription(userId);
      const tier = (subscription?.tier || "free") as TierType;
      const limits = PRICING_TIERS[tier].limits;
      const features = PRICING_TIERS[tier].features;
      
      res.json({
        tier,
        limits,
        features,
      });
    } catch (error) {
      console.error("Error fetching limits:", error);
      res.status(500).json({ message: "Failed to fetch limits" });
    }
  });

  return httpServer;
}
