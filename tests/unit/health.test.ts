import { describe, expect, it } from 'vitest';
import { readHealth, sniff } from '../../src/lib/health/read';
import { readBodyFat, recordDay, workoutName } from '../../src/lib/health/collect';
import { XmlScanner, attr } from '../../src/lib/health/xml-scan';
import { zipBytes } from '../fixtures/zip';
import { HEAD, SAMPLE } from '../fixtures/health';

const zip = (files: Parameters<typeof zipBytes>[0]) => new Blob([zipBytes(files)]);

describe('Apple Health export', () => {
  it('reads export.xml inside export.zip and keeps only the allowed kinds', async () => {
    const file = zip([
      { name: 'apple_health_export/export_cda.xml', data: '<ClinicalDocument/>' },
      { name: 'apple_health_export/workout-routes/route.gpx', data: '<gpx/>' },
      { name: 'apple_health_export/export.xml', data: SAMPLE },
    ]);
    expect(await sniff(file)).toBe('zip');
    const r = await readHealth(file, 'zip');
    expect(r.weight.map((s) => s.value)).toEqual([70.2, 154.3 * 0.45359237]);
    expect(r.summary.weight.skipped).toMatchObject({ duplicate: 1, bad_value: 1, bad_date: 1 });
    expect(r.summary.weight.units).toEqual({ kg: 1, lb: 1 });
    expect(r.waist[0]!.value).toBeCloseTo(80.01, 2);
    expect(r.bodyFat[0]!.value).toBeCloseTo(24.3, 6);
    expect(r.workouts).toEqual([{ date: '2026-11-01', type: 'Traditional strength training', minutes: 45.5, source: 'Apple Watch' }]);
    expect(r.otherRecords).toBe(1);
    expect(JSON.stringify(r)).not.toMatch(/1990-05-17|HeartRate|route|61/);
  });

  it('keeps step sources apart instead of adding overlapping counts', async () => {
    const r = await readHealth(new Blob([SAMPLE]), 'xml');
    const bySource = Object.fromEntries(r.steps.map((s) => [s.source, Object.fromEntries(s.days)]));
    expect(bySource).toEqual({ iPhone: { '2026-11-01': 1500 }, 'Apple Watch': { '2026-11-01': 900 } });
    expect(r.summary.steps.skipped.duplicate).toBe(1);
  });

  it('puts a record on the calendar day written in it, in its own time zone', () => {
    expect(recordDay('2026-11-01 23:30:00 -0800')).toBe('2026-11-01');
    expect(recordDay('2026-11-02 07:30:00 +0900')).toBe('2026-11-02');
    expect(recordDay('2026-02-30 07:00:00 +0000')).toBeNull();
    expect(recordDay('yesterday')).toBeNull();
  });

  it('reads body fat as a fraction or a percentage, never a mix', () => {
    const s = (value: number) => ({ date: '2026-11-01' as never, value, source: 'x' });
    expect(readBodyFat([s(0.25), s(0.24)]).samples.map((x) => x.value)).toEqual([25, 24]);
    expect(readBodyFat([s(25), s(24)]).samples.map((x) => x.value)).toEqual([25, 24]);
    const mixed = readBodyFat([s(0.25), s(24)]);
    expect(mixed.samples).toEqual([]);
    expect(mixed.note).toMatch(/left out/);
  });

  it('refuses entity declarations (XXE) without resolving anything', async () => {
    const evil = `<?xml version="1.0"?><!DOCTYPE HealthData [<!ENTITY x SYSTEM "file:///etc/passwd">]><HealthData><Record type="HKQuantityTypeIdentifierBodyMass" value="&x;" unit="kg" startDate="2026-01-01 00:00:00 +0000"/></HealthData>`;
    await expect(readHealth(new Blob([evil]), 'xml')).rejects.toMatchObject({ code: 'entity' });
  });

  it('stops on malformed or truncated XML', async () => {
    await expect(readHealth(new Blob([HEAD + ' <Record type="x" value="1"></Workout>']), 'xml')).rejects.toMatchObject({ code: 'malformed' });
    await expect(readHealth(new Blob([SAMPLE.slice(0, SAMPLE.length - 40)]), 'xml')).rejects.toMatchObject({ code: 'truncated' });
    await expect(readHealth(new Blob(['<HealthData>' + '<a>'.repeat(40) + '</a>'.repeat(40) + '</HealthData>']), 'xml')).rejects.toMatchObject({ code: 'too_deep' });
  });

  it('opens nothing from a ZIP without export.xml, and ignores look-alike paths', async () => {
    await expect(readHealth(zip([{ name: 'notes.txt', data: 'hi' }]), 'zip')).rejects.toMatchObject({ code: 'no_export' });
    await expect(readHealth(zip([{ name: '../export.xml', data: SAMPLE }]), 'zip')).rejects.toMatchObject({ code: 'no_export' });
    await expect(readHealth(zip([{ name: 'a/b/c/export.xml', data: SAMPLE }]), 'zip')).rejects.toMatchObject({ code: 'no_export' });
    await expect(readHealth(zip([{ name: 'apple_health_export/export_cda.xml', data: SAMPLE }]), 'zip')).rejects.toMatchObject({ code: 'no_export' });
  });

  it('finds the export whatever the phone language named it, and checks it is Health data', async () => {
    const r = await readHealth(zip([{ name: 'apple_health_export/exportar_cda.xml', data: '<ClinicalDocument/>' }, { name: 'apple_health_export/exportar.xml', data: SAMPLE }]), 'zip');
    expect(r.weight).toHaveLength(2);
    await expect(readHealth(new Blob(['<?xml version="1.0"?><rss><channel/></rss>']), 'xml')).rejects.toMatchObject({ code: 'not_health' });
  });

  it('stops a zip bomb at the limit, whatever the archive claims', async () => {
    const big = '<HealthData>' + ' '.repeat(3_000_000) + '</HealthData>';
    // Declared honestly: refused before opening.
    await expect(readHealth(zip([{ name: 'export.xml', data: big }]), 'zip', { maxXmlBytes: 1_000_000 })).rejects.toMatchObject({ code: 'too_large' });
    // Under the limit, but packed tighter than any real export: refused for its ratio.
    await expect(readHealth(zip([{ name: 'export.xml', data: big, claimSize: 900_000 }]), 'zip', { maxXmlBytes: 1_000_000 })).rejects.toMatchObject({ code: 'suspicious' });
    // Declared tiny: cut off by the bytes actually produced.
    await expect(readHealth(zip([{ name: 'export.xml', data: big, claimSize: 1000 }]), 'zip', { maxXmlBytes: 1_000_000 })).rejects.toMatchObject({ code: 'too_large' });
  });

  it('refuses encrypted archives and files that are too large', async () => {
    await expect(readHealth(zip([{ name: 'export.xml', data: SAMPLE, encrypted: true }]), 'zip')).rejects.toMatchObject({ code: 'encrypted' });
    await expect(readHealth(new Blob([SAMPLE]), 'xml', { maxXmlBytes: 100 })).rejects.toMatchObject({ code: 'too_large' });
  });

  it('tells file kinds apart by content', async () => {
    expect(await sniff(new Blob([SAMPLE]))).toBe('xml');
    expect(await sniff(new Blob(['date,weight_kg\n2026-01-01,70\n']))).toBe('csv');
    expect(await sniff(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0])]))).toBeNull();
  });

  it('reports progress up to the end', async () => {
    const seen: number[] = [];
    await readHealth(new Blob([SAMPLE]), 'xml', { onProgress: (f) => seen.push(f) });
    expect(seen[seen.length - 1]).toBe(1);
  });

  it('reads attributes exactly, and only the five predefined entities', () => {
    const tag = '<Workout workoutActivityType="HKWorkoutActivityTypeRunning" type="a&amp;b &lt;c&gt; &#65; &foo;"/>';
    expect(attr(tag, 'type')).toBe('a&b <c> A &foo;');
    expect(attr(tag, 'Type')).toBeNull();
    const names: string[] = [];
    const s = new XmlScanner((t) => names.push(t.name()));
    s.push('<a x=">"><b/>');
    s.push('<!-- <c/> --></a>');
    s.end();
    expect(names).toEqual(['a', 'b']);
  });

  it('names workouts readably', () => {
    expect(workoutName('HKWorkoutActivityTypeHighIntensityIntervalTraining')).toBe('High intensity interval training');
    expect(workoutName('HKWorkoutActivityTypeHIIT')).toBe('Hiit');
    expect(workoutName('')).toBe('Workout');
  });
});
