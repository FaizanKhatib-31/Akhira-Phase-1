import { formatDateStr, type PrayerTimeRecord } from '../domain/prayerWindow';

const MONTH_NAMES_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export function parseTime24h(timeStr: string): string {
  const trimmed = timeStr.trim();
  const match = /(\d{1,2}):(\d{2})\s*([AP]M)?/i.exec(trimmed);
  if (!match) return trimmed;
  let hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return trimmed;
  const ampm = match[3]?.toUpperCase();

  if (ampm === 'PM' && hour < 12) {
    hour += 12;
  } else if (ampm === 'AM' && hour === 12) {
    hour = 0;
  }
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function parseTileTime(html: string, prayerKey: string): string {
  const pattern = new RegExp(
    `class=["']prayerTiles\\s+[^"']*${prayerKey}[^"']*["'][^>]*>.*?<span[^>]*class=["']prayertime[^"']*["'][^>]*>(.*?)<\\/span>`,
    'is',
  );
  const match = pattern.exec(html);
  if (match && match[1]) {
    return parseTime24h(match[1]);
  }
  return '';
}

function stripTags(raw: string): string {
  return raw.replace(/<[^>]*>/g, '').trim();
}

export function parseIslamicFinderHtml(
  html: string,
  targetYear: number,
  targetMonth: number,
  city: string,
  country: string,
  nowDate: Date = new Date(),
): PrayerTimeRecord[] {
  const entities: PrayerTimeRecord[] = [];

  const monthRegex = /<th[^>]*>([A-Za-z]+)<\/th>\s*<th[^>]*>([A-Za-z]+)<\/th>.*?<th[^>]*>Fajr<\/th>/is;
  const monthMatch = monthRegex.exec(html);
  const hijriMonthName = monthMatch?.[2] || 'Safar';

  const rowRegex =
    /<tr[^>]*>\s*<th[^>]*class=["']th-date["'][^>]*>(.*?)<\/th>\s*<th[^>]*>(.*?)<\/th>.*?<td[^>]*>(?:.*?)<\/td>\s*<td>(.*?)<\/td>\s*<td>(.*?)<\/td>\s*<td>(.*?)<\/td>\s*<td>(.*?)<\/td>\s*<td>(.*?)<\/td>\s*<td>(.*?)<\/td>/gis;

  const currentMonthReadable =
    MONTH_NAMES_SHORT[Math.min(11, Math.max(0, targetMonth - 1))] ?? 'Aug';

  let rowMatch: RegExpExecArray | null;
  while ((rowMatch = rowRegex.exec(html)) !== null) {
    const thDateContent = rowMatch[1] ?? '';
    const dayNumMatch = /\d+/.exec(thDateContent);
    if (!dayNumMatch) continue;
    const dayNum = Number.parseInt(dayNumMatch[0], 10);
    if (Number.isNaN(dayNum)) continue;

    const dayNameMatch = /<span>(.*?)<\/span>/i.exec(thDateContent);
    const dayOfWeek = dayNameMatch?.[1]?.trim() ?? '';

    const hijriDay = stripTags(rowMatch[2] ?? '');
    const fajr = parseTime24h(stripTags(rowMatch[3] ?? ''));
    const sunrise = parseTime24h(stripTags(rowMatch[4] ?? ''));
    const dhuhr = parseTime24h(stripTags(rowMatch[5] ?? ''));
    const asr = parseTime24h(stripTags(rowMatch[6] ?? ''));
    const maghrib = parseTime24h(stripTags(rowMatch[7] ?? ''));
    const isha = parseTime24h(stripTags(rowMatch[8] ?? ''));

    const dateStr = `${String(dayNum).padStart(2, '0')}-${String(targetMonth).padStart(2, '0')}-${String(targetYear).padStart(4, '0')}`;
    const dateReadable = `${String(dayNum).padStart(2, '0')} ${currentMonthReadable} ${String(targetYear).padStart(4, '0')}`;
    const hijriDateStr = `${hijriDay} ${hijriMonthName} 1448`;
    const calDate = new Date(targetYear, targetMonth - 1, dayNum, 0, 0, 0, 0);

    entities.push({
      dateStr,
      dateReadable,
      dayOfWeek,
      hijriDateStr,
      fajr,
      sunrise,
      dhuhr,
      asr,
      maghrib,
      isha,
      timestamp: Math.floor(calDate.getTime() / 1000),
      city,
      country,
      methodId: 99,
    });
  }

  if (entities.length === 0) {
    const fajr = parseTileTime(html, 'faj');
    const sunrise = parseTileTime(html, 'sunrise');
    const dhuhr = parseTileTime(html, 'dhu');
    const asr = parseTileTime(html, 'asr');
    const maghrib = parseTileTime(html, 'maghrib');
    const isha = parseTileTime(html, 'isha');

    if (fajr.length > 0 && dhuhr.length > 0) {
      const todayDay = nowDate.getDate();
      const todayMonth = nowDate.getMonth() + 1;
      const todayYear = nowDate.getFullYear();
      const monthStr = MONTH_NAMES_SHORT[Math.min(11, Math.max(0, todayMonth - 1))] ?? 'Aug';
      const dateStr = formatDateStr(nowDate);
      const dateReadable = `${String(todayDay).padStart(2, '0')} ${monthStr} ${String(todayYear).padStart(4, '0')}`;

      entities.push({
        dateStr,
        dateReadable,
        dayOfWeek: '',
        hijriDateStr: '1448',
        fajr,
        sunrise,
        dhuhr,
        asr,
        maghrib,
        isha,
        timestamp: Math.floor(nowDate.getTime() / 1000),
        city,
        country,
        methodId: 99,
      });
    }
  }

  return entities;
}
