export type Tone = "success" | "warning" | "danger" | "info" | "neutral";

export type FieldType =
  | "hidden"
  | "staff_phone"
  | "text" | "textarea" | "number" | "money" | "boolean" | "enum" | "belongsTo"
  | "date" | "datetime" | "time_minutes" | "json" | "locale_json" | "image"
  | "file" | "password" | "html" | "color";

export interface EnumOption {
  value: string | number | boolean;
  label: string;
  tone?: Tone;
}

export interface Field {
  column: string;
  type: FieldType;
  label: string;
  readonly?: boolean;
  auto?: boolean;
  required?: boolean;
  sortable?: boolean;
  hidden_on_form?: boolean;
  help?: string;
  options?: EnumOption[];
  resource?: string;
  default?: unknown;
  collection?: string;
  locales?: string[];
}

export interface RelationTab {
  resource: string;
  foreign_key: string;
  local_key: string;
  label: string;
}

export interface ActionMeta {
  key: string;
  label: string;
  confirm: string | null;
  tone: "primary" | "danger" | "success";
  icon: string;
  fields: Field[];
}

export interface ResourceMeta {
  key: string;
  label: string;
  singular: string;
  group: string;
  icon: string;
  available: boolean;
  primary_key: string;
  fields: Field[];
  list: string[];
  filters: string[];
  relations: RelationTab[];
  /** Record tabs that are screens of their own (e.g. a staff member's hours). */
  panels?: { key: string; label: string }[];
  actions: ActionMeta[];
  soft_deletes: boolean;
  date_column: string | null;
  can: { create: boolean; update: boolean; delete: boolean };
  /** A "new" form that goes through a domain service — its own fields, not the table's. */
  create?: { intro: string | null; fields: Field[] } | null;
  default_sort: [string, "asc" | "desc"];
  missing: string[];
}

export interface Ref {
  resource: string;
  id: string | number;
  title: string;
  subtitle: string | null;
}

export type Row = Record<string, unknown> & {
  __key: string | number;
  __title: string;
  __refs: Record<string, Ref>;
  __media: Record<string, string>;
  __actions: string[];
  __counts?: Record<string, number | null>;
};

export interface Paged<T> {
  data: T[];
  meta: { current_page: number; per_page: number; total: number; last_page: number; has_more: boolean };
}

export interface MenuItem {
  key: string;
  label: string;
  singular: string;
  group: string;
  icon: string;
  available: boolean;
  badge: number | null;
  badge_tone: "warning" | "danger";
}

export interface MenuGroup {
  key: string;
  label: string;
  icon: string;
  items: MenuItem[];
}

export interface MenuArea {
  key: string;
  label: string;
  badge: number | null;
  groups: MenuGroup[];
}

export interface AdminUser {
  id: number;
  username: string;
  name: string;
  photo_url: string | null;
}

export interface Option {
  id: string | number;
  title: string;
  subtitle: string | null;
}
