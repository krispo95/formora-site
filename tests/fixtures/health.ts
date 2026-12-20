/** A synthetic Health export in the shape of a real one: DTD, profile, records of allowed and other kinds, a workout with children. */
export const HEAD = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE HealthData [
<!-- HealthKit Export Version: 13 -->
<!ELEMENT HealthData (ExportDate,Me,(Record|Correlation|Workout|ActivitySummary|ClinicalRecord)*)>
<!ATTLIST HealthData locale CDATA #REQUIRED>
<!ELEMENT Record ((MetadataEntry|HeartRateVariabilityMetadataList)*)>
<!ATTLIST Record type CDATA #REQUIRED unit CDATA #IMPLIED value CDATA #IMPLIED>
]>
<HealthData locale="en_US">
 <ExportDate value="2026-12-01 09:00:00 +0100"/>
 <Me HKCharacteristicTypeIdentifierDateOfBirth="1990-05-17" HKCharacteristicTypeIdentifierBiologicalSex="HKBiologicalSexFemale"/>
`;
export const rec = (type: string, value: string | number, unit: string, start: string, source = 'iPhone', end = start) =>
  ` <Record type="HKQuantityTypeIdentifier${type}" sourceName="${source}" sourceVersion="17.0" unit="${unit}" creationDate="${start}" startDate="${start}" endDate="${end}" value="${value}"/>\n`;

export const SAMPLE = HEAD
  + rec('BodyMass', 70.2, 'kg', '2026-11-01 07:10:00 +0100', 'Scale')
  + rec('BodyMass', 70.2, 'kg', '2026-11-01 07:10:00 +0100', 'Scale') // exact duplicate
  + rec('BodyMass', 154.3, 'lb', '2026-11-02 07:05:00 +0100', 'Health')
  + rec('BodyMass', 'abc', 'kg', '2026-11-03 07:05:00 +0100')
  + rec('BodyMass', 70, 'kg', 'not a date')
  + rec('WaistCircumference', 31.5, 'in', '2026-11-01 07:20:00 +0100', 'Health')
  + rec('BodyFatPercentage', 0.243, '%', '2026-11-01 07:10:00 +0100', 'Scale')
  + rec('StepCount', 1200, 'count', '2026-11-01 08:00:00 +0100', 'iPhone', '2026-11-01 08:30:00 +0100')
  + rec('StepCount', 1200, 'count', '2026-11-01 08:00:00 +0100', 'iPhone', '2026-11-01 08:30:00 +0100') // duplicate
  + rec('StepCount', 900, 'count', '2026-11-01 08:05:00 +0100', 'Apple Watch', '2026-11-01 08:25:00 +0100') // overlaps the iPhone
  + rec('StepCount', 300, 'count', '2026-11-01 23:50:00 +0100', 'iPhone', '2026-11-02 00:10:00 +0100') // crosses midnight
  + ` <Record type="HKQuantityTypeIdentifierHeartRate" sourceName="Apple Watch" unit="count/min" startDate="2026-11-01 08:00:00 +0100" endDate="2026-11-01 08:00:00 +0100" value="61">\n  <MetadataEntry key="HKMetadataKeyHeartRateMotionContext" value="1"/>\n </Record>\n`
  + ` <Workout workoutActivityType="HKWorkoutActivityTypeTraditionalStrengthTraining" duration="45.5" durationUnit="min" sourceName="Apple Watch" startDate="2026-11-01 18:00:00 +0100" endDate="2026-11-01 18:45:30 +0100">\n  <WorkoutStatistics type="HKQuantityTypeIdentifierActiveEnergyBurned" startDate="2026-11-01 18:00:00 +0100" endDate="2026-11-01 18:45:30 +0100" sum="210" unit="Cal"/>\n  <WorkoutRoute sourceName="Apple Watch"><FileReference path="/workout-routes/route_2026-11-01_6.00pm.gpx"/></WorkoutRoute>\n </Workout>\n`
  + ` <ActivitySummary dateComponents="2026-11-01" activeEnergyBurned="400"/>\n`
  + '</HealthData>\n';

