import { type User, type InsertUser, type PdfConversion, type InsertConversion } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // PDF Conversion methods
  createConversion(conversion: InsertConversion): Promise<PdfConversion>;
  getConversion(id: string): Promise<PdfConversion | undefined>;
  updateConversion(id: string, updates: Partial<PdfConversion>): Promise<PdfConversion | undefined>;
  getConversions(): Promise<PdfConversion[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private conversions: Map<string, PdfConversion>;

  constructor() {
    this.users = new Map();
    this.conversions = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createConversion(insertConversion: InsertConversion): Promise<PdfConversion> {
    const id = randomUUID();
    const conversion: PdfConversion = {
      ...insertConversion,
      id,
      status: "pending",
      convertedUrls: null,
      createdAt: new Date(),
      pages: insertConversion.pages || null,
    };
    this.conversions.set(id, conversion);
    return conversion;
  }

  async getConversion(id: string): Promise<PdfConversion | undefined> {
    return this.conversions.get(id);
  }

  async updateConversion(id: string, updates: Partial<PdfConversion>): Promise<PdfConversion | undefined> {
    const existing = this.conversions.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates };
    this.conversions.set(id, updated);
    return updated;
  }

  async getConversions(): Promise<PdfConversion[]> {
    return Array.from(this.conversions.values());
  }
}

export const storage = new MemStorage();
