import { describe, expect, it } from 'vitest';
import { sanitize } from '../../src/lib/analytics/events';

describe('analytics allowlist', () => {
  it('drops unknown events', () => {
    expect(sanitize('custom_event', {})).toBeNull();
  });

  it('keeps only allowlisted properties with valid values', () => {
    const out = sanitize('web_tool_exported', {
      tool_id: 'T01',
      export_format: 'png',
      file_name: 'IMG_0042.HEIC',
      value: 72.5,
      note: 'waist 80',
      error_code: 'something made up',
    });
    expect(out).toEqual({ name: 'web_tool_exported', properties: { tool_id: 'T01', export_format: 'png' } });
  });

  it('rejects free text dressed up as an allowed field', () => {
    const out = sanitize('web_tool_error', { tool_id: 'my waist is 80', action_type: 'Waist 80cm', locale: 'english' });
    expect(out?.properties).toEqual({});
  });

  it('sends nothing at all for the health-revealing tools', () => {
    expect(sanitize('web_tool_view', { tool_id: 'T09' })).toBeNull();
    expect(sanitize('web_tool_view', { tool_id: 'T10' })).toBeNull();
  });
});
