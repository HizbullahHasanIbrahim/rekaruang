// src/lib/storage/adapter.ts
// Unified StorageAdapter that reads NEXT_PUBLIC_STORAGE_MODE:
//   "local"  — IndexedDB via Dexie (default, offline-first)
//   "hybrid" — Syncs to /api/projects (Drizzle MySQL) + local fallback

import type { ProjectExportSchema } from "@/schemas/project.schema";
import * as local from "./dexie";

export type StorageMode = "local" | "hybrid";

function getMode(): StorageMode {
  const mode = process.env.NEXT_PUBLIC_STORAGE_MODE;
  return mode === "hybrid" ? "hybrid" : "local";
}

// ── Project summary (for the hub list) ───────────────────────────────────────
export interface ProjectSummary {
  id: string;
  name: string;
  schemaVersion: string;
  thumbnailBlob: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Hybrid: API helpers ───────────────────────────────────────────────────────
async function apiFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T | null> {
  try {
    const res = await fetch(path, {
      headers: { "Content-Type": "application/json" },
      ...init,
    });
    if (!res.ok) return null;
    return res.json() as Promise<T>;
  } catch {
    return null;
  }
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function listProjects(): Promise<ProjectSummary[]> {
  if (getMode() === "hybrid") {
    const remote = await apiFetch<ProjectSummary[]>("/api/projects");
    if (remote) return remote;
    // Fallback to local
  }
  const projects = await local.listProjects();
  return projects.map((p) => ({
    id: p.id,
    name: p.name,
    schemaVersion: p.schemaVersion,
    thumbnailBlob: p.thumbnailBlob,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }));
}

export async function loadProject(
  id: string
): Promise<ProjectExportSchema | null> {
  if (getMode() === "hybrid") {
    const remote = await apiFetch<{ data: ProjectExportSchema }>(
      `/api/projects/${id}`
    );
    if (remote?.data) return remote.data;
  }
  const p = await local.getProject(id);
  return p?.data ?? null;
}

export async function saveProject(
  project: ProjectExportSchema,
  thumbnailBlob?: string | null
): Promise<void> {
  const now = new Date().toISOString();
  let resolvedThumb = thumbnailBlob;
  if (resolvedThumb === undefined) {
    const existing = await local.getProject(project.id);
    resolvedThumb = existing?.thumbnailBlob ?? null;
  }

  const record: local.LocalProject = {
    id: project.id,
    name: project.name,
    schemaVersion: project.schemaVersion,
    thumbnailBlob: resolvedThumb,
    data: project,
    createdAt: project.createdAt ?? now,
    updatedAt: now,
  };

  // Always save locally for offline resilience
  await local.saveProject(record);

  if (getMode() === "hybrid") {
    await apiFetch(`/api/projects/${project.id}`, {
      method: "PUT",
      body: JSON.stringify({ project, thumbnailBlob: resolvedThumb }),
    });
  }
}

export async function deleteProject(id: string): Promise<void> {
  await local.deleteProject(id);
  if (getMode() === "hybrid") {
    await apiFetch(`/api/projects/${id}`, { method: "DELETE" });
  }
}

export async function duplicateProject(
  id: string,
  newName: string
): Promise<ProjectExportSchema | null> {
  const clone = await local.duplicateProject(id, newName);
  if (!clone) return null;

  if (getMode() === "hybrid") {
    await apiFetch("/api/projects", {
      method: "POST",
      body: JSON.stringify({ project: clone.data }),
    });
  }

  return clone.data;
}

export async function deleteAllProjects(): Promise<void> {
  await local.deleteAllProjects();
  if (getMode() === "hybrid") {
    await apiFetch("/api/projects", { method: "DELETE" });
  }
}

export { isIndexedDbBlocked } from "./dexie";
