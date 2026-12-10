import {
  SAHIH_HADITH_CATALOG,
  SahihHadithSelector,
} from '../domain/hadithCatalog';
import {
  calculateDistanceKm,
  calculateQiblaBearing,
  cardinalDirection,
  isAlignedWithQibla,
  normalizeAngle,
  resolveCityCoordinates,
  shortestAngleDelta,
  smoothAngle,
} from '../domain/qiblaCalculator';

describe('QiblaAndHadithUnitTest parity', () => {
  it('qiblaBearing_mumbai_pointsWestNorthwest', () => {
    const bearing = calculateQiblaBearing(19.076, 72.8777);
    expect(Math.abs(bearing - 280.1)).toBeLessThanOrEqual(1.0);
    expect(cardinalDirection(bearing).charAt(0)).toBe('W');
  });

  it('qiblaBearing_london_pointsEastSoutheast', () => {
    const bearing = calculateQiblaBearing(51.5072, -0.1276);
    expect(Math.abs(bearing - 119.0)).toBeLessThanOrEqual(1.0);
  });

  it('qiblaBearing_newYork_pointsNortheast', () => {
    const bearing = calculateQiblaBearing(40.7128, -74.006);
    expect(Math.abs(bearing - 58.5)).toBeLessThanOrEqual(1.0);
  });

  it('qiblaBearing_jakarta_pointsWestNorthwest', () => {
    const bearing = calculateQiblaBearing(-6.2088, 106.8456);
    expect(Math.abs(bearing - 295.1)).toBeLessThanOrEqual(1.0);
  });

  it('circularAngleSmoothing_wrapsCleanlyAcrossZero', () => {
    const smoothed = smoothAngle(358, 2, 0.5);
    expect(Math.abs(smoothed - 0)).toBeLessThanOrEqual(0.01);

    expect(isAlignedWithQibla(358, 1)).toBe(true);
    expect(isAlignedWithQibla(10, 20)).toBe(false);
    expect(normalizeAngle(-10)).toBe(350);
    expect(shortestAngleDelta(355, 5)).toBe(10);
    expect(shortestAngleDelta(5, 355)).toBe(-10);
  });

  it('distance and city coordinate fallback', () => {
    const dist = calculateDistanceKm(19.076, 72.8777);
    expect(dist).toBeGreaterThan(3400);
    expect(dist).toBeLessThan(3600);
    expect(resolveCityCoordinates('  LONDON  ')).toStrictEqual([51.5072, -0.1276]);
    expect(resolveCityCoordinates('UnknownTown')).toStrictEqual([19.076, 72.8777]);
  });

  it('sahihHadithSelector_neverRepeatsUntilCatalogExhausted_andStaysStableSameDay', () => {
    const catalog = SAHIH_HADITH_CATALOG;
    expect(
      catalog.every((h) => h.collection === 'Sahih al-Bukhari' || h.collection === 'Sahih Muslim'),
    ).toBe(true);

    let seen: ReadonlyArray<string> = [];
    let lastDate: string | null = null;
    let lastId: string | null = null;
    const pickedIds: string[] = [];

    for (let day = 1; day <= catalog.length; day += 1) {
      const dateKey = `2026-12-${String(day).padStart(2, '0')}`;
      const state = SahihHadithSelector.selectForDate({
        todayDateKey: dateKey,
        lastDateKey: lastDate,
        lastHadithId: lastId,
        seenIds: seen,
        catalog,
      });

      const sameDayRepeat = SahihHadithSelector.selectForDate({
        todayDateKey: dateKey,
        lastDateKey: dateKey,
        lastHadithId: state.selectedHadith.id,
        seenIds: state.updatedSeenIds,
        catalog,
      });
      expect(sameDayRepeat.selectedHadith.id).toBe(state.selectedHadith.id);

      pickedIds.push(state.selectedHadith.id);
      seen = state.updatedSeenIds;
      lastDate = dateKey;
      lastId = state.selectedHadith.id;
    }

    expect(new Set(pickedIds).size).toBe(catalog.length);

    const nextCycle = SahihHadithSelector.selectForDate({
      todayDateKey: '2027-01-01',
      lastDateKey: lastDate,
      lastHadithId: lastId,
      seenIds: seen,
      catalog,
    });
    expect(nextCycle.selectedHadith.id).not.toBe(lastId);
  });

  it('sahihHadithSelector_manualCycle_advancesThroughAllUnseenWithoutBackToBackRepeat', () => {
    const catalog = SAHIH_HADITH_CATALOG;
    let currentId = catalog[0].id;
    let seen: ReadonlyArray<string> = [currentId];
    const visited: string[] = [currentId];

    for (let i = 0; i < catalog.length - 1; i += 1) {
      const next = SahihHadithSelector.selectNextUnseen({
        currentHadithId: currentId,
        seenIds: seen,
        catalog,
      });
      expect(next.selectedHadith.id).not.toBe(currentId);
      visited.push(next.selectedHadith.id);
      currentId = next.selectedHadith.id;
      seen = next.updatedSeenIds;
    }

    expect(new Set(visited).size).toBe(catalog.length);

    const wrapped = SahihHadithSelector.selectNextUnseen({
      currentHadithId: currentId,
      seenIds: seen,
      catalog,
    });
    expect(wrapped.selectedHadith.id).not.toBe(currentId);
  });
});
