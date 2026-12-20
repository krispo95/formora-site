import { sanitize, type EventName, type EventProperties } from './events';

/**
 * The single way the tool pages report anything.
 *
 * There is no analytics provider on the site today — the landing page was
 * left without one on purpose, and adding one needs a consent decision and
 * a privacy-policy change first. Until a sink is registered, `track` checks
 * the event against the allowlist and drops it. When a provider is added,
 * it is added here, behind consent, and every call site stays as it is.
 */

type Sink = (name: EventName, properties: EventProperties) => void;

let sink: Sink | null = null;
let consented = false;

export function registerSink(next: Sink): void {
  sink = next;
}

export function setConsent(value: boolean): void {
  consented = value;
}

export function track(name: EventName, properties: EventProperties = {}): void {
  const event = sanitize(name, properties as Record<string, unknown>);
  if (!event || !sink || !consented) return;
  try {
    sink(event.name, event.properties);
  } catch {
    // Analytics never gets to break a tool.
  }
}

/** Fires `web_tool_started` once per page view, on the first real action. */
export function trackStartedOnce(toolId: string): void {
  const key = `started:${toolId}`;
  if (startedOnce.has(key)) return;
  startedOnce.add(key);
  track('web_tool_started', { tool_id: toolId, page_type: 'tool' });
}
const startedOnce = new Set<string>();
