import { parseIslamicFinderHtml, parseTime24h } from '../data/islamicFinderParser';
import {
  cleanTime,
  computeCurrentPrayerAndSunArc,
  formatStartTime12Hour,
  type PrayerTimeRecord,
} from '../domain/prayerWindow';

const SAMPLE_TODAY: PrayerTimeRecord = {
  dateStr: '08-12-2026',
  dateReadable: '08 Dec 2026',
  dayOfWeek: 'Tuesday',
  hijriDateStr: '28 Jumada al-Akhirah 1448',
  fajr: '05:35 (IST)',
  sunrise: '06:58 (IST)',
  dhuhr: '12:25 (IST)',
  asr: '15:40 (IST)',
  maghrib: '17:58 (IST)',
  isha: '19:15 (IST)',
  timestamp: 1796688000,
  city: 'Mumbai',
  country: 'India',
  methodId: 99,
};

describe('prayerWindow & islamicFinderParser', () => {
  it('cleans timezone suffixes and formats 12h times', () => {
    expect(cleanTime('05:35 (IST)')).toBe('05:35');
    expect(formatStartTime12Hour('00:05')).toBe('12:05 AM');
    expect(formatStartTime12Hour('12:25')).toBe('12:25 PM');
    expect(formatStartTime12Hour('17:58')).toBe('5:58 PM');
  });

  it('transitions across all 6 DayPhase windows cleanly', () => {
    const beforeFajr = computeCurrentPrayerAndSunArc(
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      new Date(2026, 11, 8, 4, 30, 0),
    );
    expect(beforeFajr.currentPrayer.name).toBe('Isha');
    expect(beforeFajr.sunArcState.phase).toBe('ISHA');

    const fajr = computeCurrentPrayerAndSunArc(
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      new Date(2026, 11, 8, 6, 0, 0),
    );
    expect(fajr.currentPrayer.name).toBe('Fajr');
    expect(fajr.sunArcState.phase).toBe('FAJR');
    expect(fajr.currentPrayer.isBetweenPrayers).toBe(false);

    const duha = computeCurrentPrayerAndSunArc(
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      new Date(2026, 11, 8, 9, 0, 0),
    );
    expect(duha.currentPrayer.name).toBe('Duha');
    expect(duha.currentPrayer.isBetweenPrayers).toBe(true);
    expect(duha.currentPrayer.highlightedRowName).toBeNull();
    expect(duha.sunArcState.phase).toBe('DUHA');

    const dhuhr = computeCurrentPrayerAndSunArc(
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      new Date(2026, 11, 8, 13, 0, 0),
    );
    expect(dhuhr.currentPrayer.name).toBe('Dhuhr');
    expect(dhuhr.sunArcState.phase).toBe('DHUHR');

    const asr = computeCurrentPrayerAndSunArc(
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      new Date(2026, 11, 8, 16, 0, 0),
    );
    expect(asr.currentPrayer.name).toBe('Asr');
    expect(asr.sunArcState.phase).toBe('ASR');

    const maghrib = computeCurrentPrayerAndSunArc(
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      new Date(2026, 11, 8, 18, 15, 0),
    );
    expect(maghrib.currentPrayer.name).toBe('Maghrib');
    expect(maghrib.sunArcState.phase).toBe('MAGHRIB');

    const ishaNight = computeCurrentPrayerAndSunArc(
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      SAMPLE_TODAY,
      new Date(2026, 11, 8, 21, 0, 0),
    );
    expect(ishaNight.currentPrayer.name).toBe('Isha');
    expect(ishaNight.sunArcState.phase).toBe('ISHA');
  });

  it('parses Islamic Finder monthly table and 12h times', () => {
    expect(parseTime24h('04:58 AM')).toBe('04:58');
    expect(parseTime24h('12:35 PM')).toBe('12:35');
    expect(parseTime24h('06:15 PM')).toBe('18:15');
    expect(parseTime24h('12:05 AM')).toBe('00:05');

    const html = `
      <table>
        <thead><tr><th>Dec</th><th>Jumada</th><th>Day</th><th>Fajr</th></tr></thead>
        <tbody>
          <tr>
            <th class="th-date">08 <span>Tue</span></th>
            <th scope="row">28</th>
            <td class="d-none">Tue</td>
            <td>05:35 AM</td>
            <td>06:58 AM</td>
            <td>12:25 PM</td>
            <td>03:40 PM</td>
            <td>05:58 PM</td>
            <td>07:15 PM</td>
          </tr>
        </tbody>
      </table>
    `;
    const parsed = parseIslamicFinderHtml(html, 2026, 12, 'Mumbai', 'India');
    expect(parsed).toHaveLength(1);
    expect(parsed[0].dateStr).toBe('08-12-2026');
    expect(parsed[0].fajr).toBe('05:35');
    expect(parsed[0].maghrib).toBe('17:58');
    expect(parsed[0].methodId).toBe(99);
  });

  it('falls back to prayerTiles when monthly table is absent', () => {
    const html = `
      <div class="prayerTiles faj"><span class="prayertime">05:30 AM</span></div>
      <div class="prayerTiles sunrise"><span class="prayertime">06:50 AM</span></div>
      <div class="prayerTiles dhu"><span class="prayertime">12:20 PM</span></div>
      <div class="prayerTiles asr"><span class="prayertime">03:35 PM</span></div>
      <div class="prayerTiles maghrib"><span class="prayertime">05:55 PM</span></div>
      <div class="prayerTiles isha"><span class="prayertime">07:10 PM</span></div>
    `;
    const parsed = parseIslamicFinderHtml(
      html,
      2026,
      12,
      'Mumbai',
      'India',
      new Date(2026, 11, 8, 10, 0, 0),
    );
    expect(parsed).toHaveLength(1);
    expect(parsed[0].dateStr).toBe('08-12-2026');
    expect(parsed[0].dhuhr).toBe('12:20');
  });
});
