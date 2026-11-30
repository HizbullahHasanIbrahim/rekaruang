// src/lib/storage/dexie.ts
// Local-first IndexedDB storage using Dexie.js v4
// Falls back to in-memory storage if IndexedDB is blocked.

import Dexie, { type Table } from "dexie";
import type { ProjectExportSchema } from "@/schemas/project.schema";

// ── Types stored in IndexedDB ─────────────────────────────────────────────────
export interface LocalProject {
  id: string;
  name: string;
  schemaVersion: string;
  thumbnailBlob: string | null; // base64 data URL
  data: ProjectExportSchema;    // full project JSON
  createdAt: string;
  updatedAt: string;
}

// ── Dexie database class ───────────────────────────────────────────────────────
class RekaRuangDB extends Dexie {
  projects!: Table<LocalProject, string>;

  constructor() {
    super("RekaRuangDB");
    this.version(1).stores({
      projects: "id, name, createdAt, updatedAt",
    });
  }
}

// ── In-memory fallback store ──────────────────────────────────────────────────
const memStore = new Map<string, LocalProject>();

// ── IndexedDB availability check ──────────────────────────────────────────────
let _dbInstance: RekaRuangDB | null = null;
let _indexedDbBlocked = false;

export function isIndexedDbBlocked(): boolean {
  return _indexedDbBlocked;
}

async function getDatabase(): Promise<RekaRuangDB | null> {
  if (_indexedDbBlocked) return null;
  if (_dbInstance) return _dbInstance;

  try {
    // Check if IndexedDB is available
    if (typeof window === "undefined" || !window.indexedDB) {
      _indexedDbBlocked = true;
      return null;
    }
    _dbInstance = new RekaRuangDB();
    // Test connection
    await _dbInstance.open();
    return _dbInstance;
  } catch {
    _indexedDbBlocked = true;
    _dbInstance = null;
    return null;
  }
}

// ── CRUD API ──────────────────────────────────────────────────────────────────

export async function listProjects(): Promise<LocalProject[]> {
  const db = await getDatabase();
  if (!db) {
    return Array.from(memStore.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }
  return db.projects.orderBy("updatedAt").reverse().toArray();
}

export async function getProject(id: string): Promise<LocalProject | undefined> {
  const db = await getDatabase();
  if (!db) return memStore.get(id);
  return db.projects.get(id);
}

export async function saveProject(project: LocalProject): Promise<void> {
  const db = await getDatabase();
  if (!db) {
    memStore.set(project.id, project);
    return;
  }
  await db.projects.put(project);
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDatabase();
  if (!db) {
    memStore.delete(id);
    return;
  }
  await db.projects.delete(id);
}

export async function deleteAllProjects(): Promise<void> {
  const db = await getDatabase();
  if (!db) {
    memStore.clear();
    return;
  }
  await db.projects.clear();
}

export async function duplicateProject(
  id: string,
  newName: string
): Promise<LocalProject | null> {
  const existing = await getProject(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const newId = crypto.randomUUID();
  const clone: LocalProject = {
    ...existing,
    id: newId,
    name: newName,
    data: {
      ...existing.data,
      id: newId,
      name: newName,
      createdAt: now,
      updatedAt: now,
    },
    createdAt: now,
    updatedAt: now,
  };

  await saveProject(clone);
  return clone;
}
