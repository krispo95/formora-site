/**
 * The only analytics the tools may send, and the only properties those
 * events may carry. Everything here is a fixed label chosen by the page —
 * never a value, a date, a file name or anything else a person typed or
 * picked. `sanitize` drops whatever is not on the list, so a careless call
 * site cannot leak by passing an extra field.
 */

export const EVENTS = [
  'web_tool_view',
  'web_tool_started',
  'web_tool_completed',
  'web_tool_exported',
  'web_tool_error',
  'web_appstore_clicked',
  'web_guide_view',
] as const;
export type EventName = (typeof EVENTS)[number];

export const ERROR_CODES = [
  'file_type_unsupported',
  'file_too_large',
  'image_decode_failed',
  'export_failed',
  'share_failed',
  'invalid_input',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const EXPORT_FORMATS = ['png', 'jpeg', 'csv', 'pdf'] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const PLACEMENTS = ['after_result', 'page_footer', 'header'] as const;

export interface EventProperties {
  tool_id?: string;
  page_type?: 'tool' | 'guide' | 'hub' | 'compare';
  locale?: string;
  placement?: (typeof PLACEMENTS)[number];
  action_type?: string;
  export_format?: ExportFormat;
  error_code?: ErrorCode;
  version?: string;
}

const ALLOWED: Record<keyof EventProperties, (value: unknown) => boolean> = {
  tool_id: (v) => typeof v === 'string' && /^T\d{2}$/.test(v),
  page_type: (v) => v === 'tool' || v === 'guide' || v === 'hub' || v === 'compare',
  locale: (v) => typeof v === 'string' && /^[a-z]{2}$/.test(v),
  placement: (v) => (PLACEMENTS as readonly unknown[]).includes(v),
  action_type: (v) => typeof v === 'string' && /^[a-z_]{1,32}$/.test(v),
  export_format: (v) => (EXPORT_FORMATS as readonly unknown[]).includes(v),
  error_code: (v) => (ERROR_CODES as readonly unknown[]).includes(v),
  version: (v) => typeof v === 'string' && /^\d+(\.\d+){0,2}$/.test(v),
};

/**
 * Tools whose very name says something about a person's health: a view of
 * the injection log is itself sensitive. They send nothing until consent
 * and the policy for it are settled.
 */
export const SILENT_TOOLS: ReadonlySet<string> = new Set(['T09', 'T10']);

export function sanitize(name: string, properties: Record<string, unknown>): { name: EventName; properties: EventProperties } | null {
  if (!(EVENTS as readonly string[]).includes(name)) return null;
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) {
    const check = ALLOWED[key as keyof EventProperties];
    if (check && check(value)) clean[key] = value;
  }
  if (typeof clean.tool_id === 'string' && SILENT_TOOLS.has(clean.tool_id)) return null;
  return { name: name as EventName, properties: clean as EventProperties };
}
