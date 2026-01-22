import { 
  subscriptions, teams, teamMembers, projects, usageRecords, invoices, teamInvites,
  type Subscription, type InsertSubscription,
  type Team, type InsertTeam,
  type TeamMember, type InsertTeamMember,
  type Project, type InsertProject,
  type UsageRecord, type InsertUsageRecord,
  type Invoice, type InsertInvoice,
  type TeamInvite, type InsertTeamInvite,
  type TierType,
} from "@shared/schema";
import { users, type User } from "@shared/models/auth";
import { db } from "./db";
import { eq, and, desc, gte, lte } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  getSubscription(userId: string): Promise<Subscription | undefined>;
  createSubscription(data: InsertSubscription): Promise<Subscription>;
  updateSubscription(userId: string, tier: TierType): Promise<Subscription | undefined>;
  
  getTeam(userId: string): Promise<Team | undefined>;
  createTeam(data: InsertTeam): Promise<Team>;
  
  getTeamMembers(teamId: string): Promise<(TeamMember & { user: User })[]>;
  addTeamMember(data: InsertTeamMember): Promise<TeamMember>;
  removeTeamMember(memberId: string): Promise<void>;
  getTeamMemberCount(userId: string): Promise<number>;
  
  getProjects(userId: string): Promise<Project[]>;
  createProject(data: InsertProject): Promise<Project>;
  deleteProject(projectId: string, userId: string): Promise<void>;
  getProjectCount(userId: string): Promise<number>;
  
  getUsage(userId: string, periodStart: Date, periodEnd: Date): Promise<UsageRecord | undefined>;
  createOrUpdateUsage(userId: string, data: Partial<InsertUsageRecord>): Promise<UsageRecord>;
  incrementApiCalls(userId: string, count?: number): Promise<void>;
  
  getInvoices(userId: string): Promise<Invoice[]>;
  createInvoice(data: InsertInvoice): Promise<Invoice>;
  
  getTeamInvites(teamId: string): Promise<TeamInvite[]>;
  createTeamInvite(data: InsertTeamInvite): Promise<TeamInvite>;
  deleteTeamInvite(inviteId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getSubscription(userId: string): Promise<Subscription | undefined> {
    const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
    return sub;
  }

  async createSubscription(data: InsertSubscription): Promise<Subscription> {
    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setMonth(periodEnd.getMonth() + 1);
    
    const [sub] = await db.insert(subscriptions).values({
      ...data,
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
    }).returning();
    return sub;
  }

  async updateSubscription(userId: string, tier: TierType): Promise<Subscription | undefined> {
    const [sub] = await db.update(subscriptions)
      .set({ tier, updatedAt: new Date() })
      .where(eq(subscriptions.userId, userId))
      .returning();
    return sub;
  }

  async getTeam(userId: string): Promise<Team | undefined> {
    const [team] = await db.select().from(teams).where(eq(teams.ownerId, userId));
    return team;
  }

  async createTeam(data: InsertTeam): Promise<Team> {
    const [team] = await db.insert(teams).values(data).returning();
    await db.insert(teamMembers).values({
      teamId: team.id,
      userId: data.ownerId,
      role: "owner",
      joinedAt: new Date(),
    });
    return team;
  }

  async getTeamMembers(teamId: string): Promise<(TeamMember & { user: User })[]> {
    const members = await db.select().from(teamMembers).where(eq(teamMembers.teamId, teamId));
    const results: (TeamMember & { user: User })[] = [];
    
    for (const member of members) {
      const [user] = await db.select().from(users).where(eq(users.id, member.userId));
      if (user) {
        results.push({ ...member, user });
      }
    }
    
    return results;
  }

  async addTeamMember(data: InsertTeamMember): Promise<TeamMember> {
    const [member] = await db.insert(teamMembers).values({
      ...data,
      joinedAt: new Date(),
    }).returning();
    return member;
  }

  async removeTeamMember(memberId: string): Promise<void> {
    await db.delete(teamMembers).where(eq(teamMembers.id, memberId));
  }

  async getTeamMemberCount(userId: string): Promise<number> {
    const team = await this.getTeam(userId);
    if (!team) return 1;
    const members = await db.select().from(teamMembers).where(eq(teamMembers.teamId, team.id));
    return members.length;
  }

  async getProjects(userId: string): Promise<Project[]> {
    return await db.select().from(projects).where(eq(projects.userId, userId)).orderBy(desc(projects.createdAt));
  }

  async createProject(data: InsertProject): Promise<Project> {
    const [project] = await db.insert(projects).values(data).returning();
    return project;
  }

  async deleteProject(projectId: string, userId: string): Promise<void> {
    await db.delete(projects).where(and(eq(projects.id, projectId), eq(projects.userId, userId)));
  }

  async getProjectCount(userId: string): Promise<number> {
    const projectList = await db.select().from(projects).where(eq(projects.userId, userId));
    return projectList.length;
  }

  async getUsage(userId: string, periodStart: Date, periodEnd: Date): Promise<UsageRecord | undefined> {
    const [usage] = await db.select().from(usageRecords)
      .where(and(
        eq(usageRecords.userId, userId),
        gte(usageRecords.periodStart, periodStart),
        lte(usageRecords.periodEnd, periodEnd)
      ));
    return usage;
  }

  async createOrUpdateUsage(userId: string, data: Partial<InsertUsageRecord>): Promise<UsageRecord> {
    const now = new Date();
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    const existing = await this.getUsage(userId, periodStart, periodEnd);
    
    if (existing) {
      const [updated] = await db.update(usageRecords)
        .set({
          apiCalls: data.apiCalls ?? existing.apiCalls,
          storageUsedMB: data.storageUsedMB ?? existing.storageUsedMB,
        })
        .where(eq(usageRecords.id, existing.id))
        .returning();
      return updated;
    }
    
    const [usage] = await db.insert(usageRecords).values({
      userId,
      apiCalls: data.apiCalls ?? 0,
      storageUsedMB: data.storageUsedMB ?? 0,
      periodStart,
      periodEnd,
    }).returning();
    return usage;
  }

  async incrementApiCalls(userId: string, count: number = 1): Promise<void> {
    const now = new Date();
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    const existing = await this.getUsage(userId, periodStart, periodEnd);
    
    if (existing) {
      await db.update(usageRecords)
        .set({ apiCalls: existing.apiCalls + count })
        .where(eq(usageRecords.id, existing.id));
    } else {
      await db.insert(usageRecords).values({
        userId,
        apiCalls: count,
        storageUsedMB: 0,
        periodStart,
        periodEnd,
      });
    }
  }

  async getInvoices(userId: string): Promise<Invoice[]> {
    return await db.select().from(invoices).where(eq(invoices.userId, userId)).orderBy(desc(invoices.createdAt));
  }

  async createInvoice(data: InsertInvoice): Promise<Invoice> {
    const [invoice] = await db.insert(invoices).values(data).returning();
    return invoice;
  }

  async getTeamInvites(teamId: string): Promise<TeamInvite[]> {
    return await db.select().from(teamInvites).where(eq(teamInvites.teamId, teamId));
  }

  async createTeamInvite(data: InsertTeamInvite): Promise<TeamInvite> {
    const [invite] = await db.insert(teamInvites).values(data).returning();
    return invite;
  }

  async deleteTeamInvite(inviteId: string): Promise<void> {
    await db.delete(teamInvites).where(eq(teamInvites.id, inviteId));
  }
}

export const storage = new DatabaseStorage();
