import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const pdfConversions = pgTable("pdf_conversions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  originalFileName: text("original_file_name").notNull(),
  uploadedUrl: text("uploaded_url").notNull(),
  format: text("format").notNull(),
  pages: text("pages"),
  convertedUrls: json("converted_urls").$type<string[]>(),
  status: text("status").notNull().default("pending"), // pending, converting, completed, failed
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertConversionSchema = createInsertSchema(pdfConversions).pick({
  originalFileName: true,
  uploadedUrl: true,
  format: true,
  pages: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type PdfConversion = typeof pdfConversions.$inferSelect;
export type InsertConversion = z.infer<typeof insertConversionSchema>;
