// src/db/schema.ts
// Drizzle ORM schema for MySQL 8.0 — RekaRuang

import {
  mysqlTable,
  varchar,
  int,
  float,
  boolean,
  json,
  mediumtext,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

// ── 1. projects ───────────────────────────────────────────────────────────────
export const projects = mysqlTable("projects", {
  id:              varchar("id", { length: 36 }).primaryKey(),
  schemaVersion:   varchar("schema_version", { length: 16 }).notNull().default("1.0.0"),
  name:            varchar("name", { length: 120 }).notNull(),
  thumbnailBlob:   mediumtext("thumbnail_blob"),   // base64 data URL ≤ 30 KB
  cameraState:     json("camera_state").$type<{ position: [number,number,number]; target: [number,number,number] }>(),
  createdAt:       timestamp("created_at").notNull().defaultNow(),
  updatedAt:       timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
});

// ── 2. rooms ──────────────────────────────────────────────────────────────────
export const rooms = mysqlTable("rooms", {
  id:              varchar("id", { length: 36 }).primaryKey(),
  projectId:       varchar("project_id", { length: 36 }).notNull().references(() => projects.id, { onDelete: "cascade" }),
  presetType:      varchar("preset_type", { length: 16 }).notNull().default("rectangle"), // 'rectangle' | 'l_shape'
  dimensions:      json("dimensions").notNull(),
  wallHeightCm:    int("wall_height_cm").notNull().default(280),
  wallMaterialId:  varchar("wall_material_id", { length: 64 }).notNull().default("wall_white"),
  floorMaterialId: varchar("floor_material_id", { length: 64 }).notNull().default("floor_oak"),
}, (t) => [
  uniqueIndex("rooms_project_id_unique").on(t.projectId),
]);

// ── 3. room_openings ──────────────────────────────────────────────────────────
export const roomOpenings = mysqlTable("room_openings", {
  id:               varchar("id", { length: 36 }).primaryKey(),
  roomId:           varchar("room_id", { length: 36 }).notNull().references(() => rooms.id, { onDelete: "cascade" }),
  type:             varchar("type", { length: 10 }).notNull().default("window"), // 'door' | 'window'
  wallIndex:        int("wall_index").notNull().default(0),
  offsetCm:         int("offset_cm").notNull().default(60),
  elevationCm:      int("elevation_cm").notNull().default(90),
  widthCm:          int("width_cm").notNull().default(90),
  heightCm:         int("height_cm").notNull().default(120),
  frameMaterialId:  varchar("frame_material_id", { length: 64 }).notNull().default("frame_white"),
}, (t) => [
  index("room_openings_room_id_idx").on(t.roomId),
]);

// ── 4. lighting_configs ───────────────────────────────────────────────────────
export const lightingConfigs = mysqlTable("lighting_configs", {
  id:               varchar("id", { length: 36 }).primaryKey(),
  projectId:        varchar("project_id", { length: 36 }).notNull().references(() => projects.id, { onDelete: "cascade" }),
  mode:             varchar("mode", { length: 10 }).notNull().default("day"), // 'day' | 'night'
  sunAzimuthDeg:    int("sun_azimuth_deg").notNull().default(180),
  sunElevationDeg:  int("sun_elevation_deg").notNull().default(45),
  ambientIntensity: int("ambient_intensity").notNull().default(40), // stored as 0–200 (multiply by 0.01)
  ambientColorHex:  varchar("ambient_color_hex", { length: 7 }).notNull().default("#B8D4F0"),
}, (t) => [
  uniqueIndex("lighting_configs_project_id_unique").on(t.projectId),
]);

// ── 5. asset_catalog (seed data) ──────────────────────────────────────────────
export const assetCatalog = mysqlTable("asset_catalog", {
  id:                varchar("id", { length: 64 }).primaryKey(),
  name:              varchar("name", { length: 120 }).notNull(),
  category:          varchar("category", { length: 20 }).notNull(), // 'desk'|'chair'|'tech'|'storage'|'lighting'
  generatorKey:      varchar("generator_key", { length: 64 }).notNull(),
  placementSurface:  varchar("placement_surface", { length: 20 }).notNull(), // 'floor'|'wall'|'tabletop'
  paramSchema:       json("param_schema").notNull(),
  supportsLightSource: boolean("supports_light_source").notNull().default(false),
});

// ── 6. materials (seed data) ──────────────────────────────────────────────────
export const materials = mysqlTable("materials", {
  id:         varchar("id", { length: 64 }).primaryKey(),
  name:       varchar("name", { length: 120 }).notNull(),
  category:   varchar("category", { length: 20 }).notNull(), // 'wood'|'solid'|'metal'|'fabric'|'floor'|'wall'
  colorHex:   varchar("color_hex", { length: 7 }).notNull(),
  roughness:  int("roughness").notNull().default(80), // stored as 0–100 (multiply by 0.01)
  textureKey: varchar("texture_key", { length: 64 }),
});

// ── 7. scene_objects ──────────────────────────────────────────────────────────
export const sceneObjects = mysqlTable("scene_objects", {
  id:              varchar("id", { length: 128 }).primaryKey(),
  projectId:       varchar("project_id", { length: 36 }).notNull().references(() => projects.id, { onDelete: "cascade" }),
  catalogAssetId:  varchar("catalog_asset_id", { length: 64 }).notNull(),
  parentObjectId:  varchar("parent_object_id", { length: 128 }),  // nullable self-FK
  positionX:       float("position_x").notNull().default(0),  // cm
  positionY:       float("position_y").notNull().default(0),  // cm
  positionZ:       float("position_z").notNull().default(0),  // cm
  rotationYDeg:    float("rotation_y_deg").notNull().default(0),
  customParams:    json("custom_params").notNull(),
  materialOverrides: json("material_overrides").notNull(),
  lightState:      json("light_state"),
}, (t) => [
  index("scene_objects_project_id_idx").on(t.projectId),
  index("scene_objects_parent_idx").on(t.parentObjectId),
]);

// ── Relations ─────────────────────────────────────────────────────────────────
export const projectsRelations = relations(projects, ({ one, many }) => ({
  room: one(rooms, { fields: [projects.id], references: [rooms.projectId] }),
  lighting: one(lightingConfigs, { fields: [projects.id], references: [lightingConfigs.projectId] }),
  sceneObjects: many(sceneObjects),
}));

export const roomsRelations = relations(rooms, ({ one, many }) => ({
  project: one(projects, { fields: [rooms.projectId], references: [projects.id] }),
  openings: many(roomOpenings),
}));

export const roomOpeningsRelations = relations(roomOpenings, ({ one }) => ({
  room: one(rooms, { fields: [roomOpenings.roomId], references: [rooms.id] }),
}));

export const lightingConfigsRelations = relations(lightingConfigs, ({ one }) => ({
  project: one(projects, { fields: [lightingConfigs.projectId], references: [projects.id] }),
}));

export const sceneObjectsRelations = relations(sceneObjects, ({ one, many }) => ({
  project: one(projects, { fields: [sceneObjects.projectId], references: [projects.id] }),
  parent: one(sceneObjects, { fields: [sceneObjects.parentObjectId], references: [sceneObjects.id], relationName: "parent_child" }),
  children: many(sceneObjects, { relationName: "parent_child" }),
}));
