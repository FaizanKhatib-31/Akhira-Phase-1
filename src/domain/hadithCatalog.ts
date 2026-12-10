export type SahihHadith = {
  readonly id: string;
  readonly collection: string;
  readonly reference: string;
  readonly narrator: string;
  readonly text: string;
};

export type HadithSelectionState = {
  readonly selectedHadith: SahihHadith;
  readonly updatedSeenIds: ReadonlyArray<string>;
};

export const SAHIH_HADITH_CATALOG: readonly SahihHadith[] = [
  {
    id: 'bukhari_1',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 1, Hadith 1',
    narrator: 'Umar ibn al-Khattab (RA)',
    text: 'Actions are judged by intentions, and every person will get the reward according to what they have intended.',
  },
  {
    id: 'muslim_223',
    collection: 'Sahih Muslim',
    reference: 'Book 2, Hadith 1 (223)',
    narrator: "Abu Malik al-Ash'ari (RA)",
    text: "Purity is half of faith. Saying 'Alhamdulillah' fills the scales, and saying 'SubhanAllah' and 'Alhamdulillah' fill what is between the heavens and the earth. Prayer is light, charity is proof, patience is illumination, and the Quran is an evidence for you or against you.",
  },
  {
    id: 'bukhari_528',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 9, Hadith 6 (528)',
    narrator: 'Abu Hurairah (RA)',
    text: "If there were a river at the door of any one of you and he took a bath in it five times a day, would any dirt remain on him? They replied, 'Not a trace of dirt would remain.' The Prophet (peace be upon him) said, 'That is the example of the five daily prayers with which Allah blots out evil deeds.'",
  },
  {
    id: 'muslim_2699',
    collection: 'Sahih Muslim',
    reference: 'Book 48, Hadith 38 (2699)',
    narrator: 'Abu Hurairah (RA)',
    text: "Whoever relieves a believer's distress of the distressful aspects of this world, Allah will rescue him from a difficulty of the difficulties of the Hereafter. Whoever alleviates the situation of one in dire straits, Allah will alleviate his lot in this world and in the Hereafter.",
  },
  {
    id: 'bukhari_6406',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 80, Hadith 101 (6406)',
    narrator: 'Abu Hurairah (RA)',
    text: "There are two expressions which are very easy for the tongue to say, but they are very heavy in the balance and are very dear to the Most Merciful: 'SubhanAllahi wa bihamdihi' and 'SubhanAllahil-Azim.'",
  },
  {
    id: 'muslim_2564',
    collection: 'Sahih Muslim',
    reference: 'Book 45, Hadith 42 (2564)',
    narrator: 'Abu Hurairah (RA)',
    text: 'Verily, Allah does not look at your appearance or your wealth, but rather He looks at your hearts and your deeds.',
  },
  {
    id: 'bukhari_6465',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 81, Hadith 54 (6465)',
    narrator: 'Aisha (RA)',
    text: 'Do good deeds properly, sincerely and moderately, and know that your deeds will not make you enter Paradise, and that the most beloved deed to Allah is the most regular and constant even if it were little.',
  },
  {
    id: 'muslim_2999',
    collection: 'Sahih Muslim',
    reference: 'Book 55, Hadith 82 (2999)',
    narrator: 'Suhayb ibn Sinan (RA)',
    text: 'Wondrous is the affair of the believer, for there is good for him in every matter, and this is not the case with anyone except the believer. If he is happy, then he thanks Allah and thus there is good for him; and if he is harmed, then he shows patience and thus there is good for him.',
  },
  {
    id: 'bukhari_13',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 2, Hadith 6 (13)',
    narrator: 'Anas ibn Malik (RA)',
    text: 'None of you truly believes until he loves for his brother what he loves for himself.',
  },
  {
    id: 'muslim_482',
    collection: 'Sahih Muslim',
    reference: 'Book 4, Hadith 245 (482)',
    narrator: 'Abu Hurairah (RA)',
    text: 'The nearest a servant comes to his Lord is when he is prostrating himself, so make abundant supplication in prostration.',
  },
  {
    id: 'bukhari_6114',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 78, Hadith 141 (6114)',
    narrator: 'Abu Hurairah (RA)',
    text: 'The strong person is not the one who can wrestle someone else down. The strong person is the one who controls himself when he is angry.',
  },
  {
    id: 'muslim_2675',
    collection: 'Sahih Muslim',
    reference: 'Book 48, Hadith 2 (2675)',
    narrator: 'Abu Hurairah (RA)',
    text: "Allah the Exalted says: 'I am as My servant thinks I am, and I am with him when he remembers Me. If he remembers Me to himself, I remember him to Myself; and if he remembers Me in an assembly, I remember him in an assembly better than it.'",
  },
  {
    id: 'bukhari_6018',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 78, Hadith 48 (6018)',
    narrator: 'Abu Hurairah (RA)',
    text: 'Whoever believes in Allah and the Last Day should speak what is good or remain silent; whoever believes in Allah and the Last Day should honor his neighbor; and whoever believes in Allah and the Last Day should honor his guest.',
  },
  {
    id: 'muslim_2588',
    collection: 'Sahih Muslim',
    reference: 'Book 45, Hadith 90 (2588)',
    narrator: 'Abu Hurairah (RA)',
    text: 'Charity does not decrease wealth, no one forgives except that Allah increases his honor, and no one humbles himself for the sake of Allah except that Allah raises his status.',
  },
  {
    id: 'bukhari_5027',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 66, Hadith 49 (5027)',
    narrator: 'Uthman ibn Affan (RA)',
    text: 'The best among you are those who learn the Quran and teach it to others.',
  },
  {
    id: 'muslim_2695',
    collection: 'Sahih Muslim',
    reference: 'Book 48, Hadith 34 (2695)',
    narrator: 'Abu Hurairah (RA)',
    text: "Whoever recites 'SubhanAllah' thirty-three times, 'Alhamdulillah' thirty-three times, and 'Allahu Akbar' thirty-three times after every prayer—making ninety-nine—and completes the hundred with 'La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa ala kulli shay'in qadir,' his sins will be forgiven even if they are like the foam of the sea.",
  },
  {
    id: 'bukhari_6407',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 80, Hadith 102 (6407)',
    narrator: "Abu Musa al-Ash'ari (RA)",
    text: 'The example of the one who remembers his Lord in comparison to the one who does not remember his Lord is that of a living creature compared to a dead one.',
  },
  {
    id: 'muslim_597',
    collection: 'Sahih Muslim',
    reference: 'Book 5, Hadith 187 (597)',
    narrator: 'Abu Hurairah (RA)',
    text: 'Whoever prays the two cool prayers—Fajr and Asr—will enter Paradise.',
  },
  {
    id: 'bukhari_6412',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 81, Hadith 1 (6412)',
    narrator: 'Ibn Abbas (RA)',
    text: 'There are two blessings that many people are deceived into losing: good health and free time.',
  },
  {
    id: 'muslim_2594',
    collection: 'Sahih Muslim',
    reference: 'Book 45, Hadith 99 (2594)',
    narrator: 'Aisha (RA)',
    text: 'Verily, kindness is not found in anything except that it beautifies it, and it is not removed from anything except that it disgraces it.',
  },
  {
    id: 'bukhari_69',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 3, Hadith 11 (69)',
    narrator: 'Anas ibn Malik (RA)',
    text: 'Make things easy for people and do not make things difficult; give glad tidings and do not drive people away.',
  },
  {
    id: 'muslim_2732',
    collection: 'Sahih Muslim',
    reference: 'Book 48, Hadith 115 (2732)',
    narrator: 'Abu Darda (RA)',
    text: "There is no Muslim servant who supplicates for his brother in his absence except that the angel says: 'And for you the same.'",
  },
  {
    id: 'bukhari_2989',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 56, Hadith 199 (2989)',
    narrator: 'Abu Hurairah (RA)',
    text: 'Every joint of a person must perform a charity each day the sun rises: to judge justly between two people is charity; to help a man with his mount is charity; a good word is charity; every step taken toward prayer is charity; and removing a harmful obstacle from the road is charity.',
  },
  {
    id: 'muslim_1006',
    collection: 'Sahih Muslim',
    reference: 'Book 12, Hadith 69 (1006)',
    narrator: 'Abu Dharr (RA)',
    text: 'Your smiling in the face of your brother is charity, commanding good and forbidding evil is charity, guiding a man lost in the land is charity, and removing stones, thorns, and bones from the road is charity.',
  },
  {
    id: 'bukhari_5641',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 75, Hadith 2 (5641)',
    narrator: "Abu Sa'id al-Khudri & Abu Hurairah (RA)",
    text: 'No fatigue, nor disease, nor sorrow, nor sadness, nor hurt, nor distress befalls a Muslim, even if it were the prick he receives from a thorn, except that Allah expiates some of his sins for that.',
  },
  {
    id: 'muslim_725',
    collection: 'Sahih Muslim',
    reference: 'Book 6, Hadith 115 (725)',
    narrator: 'Aisha (RA)',
    text: "The two rak'ahs of sunnah before the Fajr prayer are better than this world and all that it contains.",
  },
  {
    id: 'bukhari_1417',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 24, Hadith 22 (1417)',
    narrator: 'Adi ibn Hatim (RA)',
    text: 'Protect yourself from the Fire even by giving half a date in charity, and if you cannot find that, then with a kind and pleasant word.',
  },
  {
    id: 'muslim_2702',
    collection: 'Sahih Muslim',
    reference: 'Book 48, Hadith 51 (2702)',
    narrator: 'Agharr al-Muzani (RA)',
    text: 'O people, seek repentance from Allah, for verily I seek repentance from Him a hundred times a day.',
  },
  {
    id: 'bukhari_6021',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 78, Hadith 51 (6021)',
    narrator: 'Abdullah ibn Amr (RA)',
    text: 'The best among you are those who have the best manners and character.',
  },
  {
    id: 'muslim_2626',
    collection: 'Sahih Muslim',
    reference: 'Book 45, Hadith 187 (2626)',
    narrator: 'Abu Dharr (RA)',
    text: 'Do not belittle any good deed, even meeting your brother with a cheerful face.',
  },
  {
    id: 'bukhari_1145',
    collection: 'Sahih al-Bukhari',
    reference: 'Book 19, Hadith 26 (1145)',
    narrator: 'Abu Hurairah (RA)',
    text: "Our Lord descends every night to the lowest heaven when the last third of the night remains and says: 'Who is calling upon Me that I may answer him? Who is asking of Me that I may give him? Who is seeking My forgiveness that I may forgive him?'",
  },
  {
    id: 'muslim_2664',
    collection: 'Sahih Muslim',
    reference: 'Book 46, Hadith 52 (2664)',
    narrator: 'Abu Hurairah (RA)',
    text: 'Strive for that which will benefit you, seek the help of Allah, and do not feel helpless.',
  },
];

function uniqueAppend(ids: ReadonlyArray<string>, nextId: string): string[] {
  return ids.includes(nextId) ? [...ids] : [...ids, nextId];
}

export const SahihHadithSelector = {
  selectForDate(params: {
    todayDateKey: string;
    lastDateKey: string | null;
    lastHadithId: string | null;
    seenIds: ReadonlyArray<string>;
    catalog?: readonly SahihHadith[];
  }): HadithSelectionState {
    const catalog = params.catalog ?? SAHIH_HADITH_CATALOG;
    if (catalog.length === 0) {
      throw new Error('Hadith catalog must not be empty');
    }

    if (params.todayDateKey === params.lastDateKey && params.lastHadithId !== null) {
      const existing = catalog.find((h) => h.id === params.lastHadithId);
      if (existing) {
        return {
          selectedHadith: existing,
          updatedSeenIds: uniqueAppend(params.seenIds, existing.id),
        };
      }
    }

    const seenSet = new Set(params.seenIds);
    const unseen = catalog.filter((h) => !seenSet.has(h.id));
    if (unseen.length > 0) {
      const next = unseen[0];
      return {
        selectedHadith: next,
        updatedSeenIds: uniqueAppend(params.seenIds, next.id),
      };
    }

    const next = catalog.find((h) => h.id !== params.lastHadithId) ?? catalog[0];
    return {
      selectedHadith: next,
      updatedSeenIds: [next.id],
    };
  },

  selectNextUnseen(params: {
    currentHadithId: string | null;
    seenIds: ReadonlyArray<string>;
    catalog?: readonly SahihHadith[];
  }): HadithSelectionState {
    const catalog = params.catalog ?? SAHIH_HADITH_CATALOG;
    if (catalog.length === 0) {
      throw new Error('Hadith catalog must not be empty');
    }

    const effectiveSeen =
      params.currentHadithId !== null
        ? uniqueAppend(params.seenIds, params.currentHadithId)
        : [...params.seenIds];
    const seenSet = new Set(effectiveSeen);
    const unseen = catalog.filter((h) => !seenSet.has(h.id));

    if (unseen.length > 0) {
      const next = unseen[0];
      return {
        selectedHadith: next,
        updatedSeenIds: uniqueAppend(effectiveSeen, next.id),
      };
    }

    const next = catalog.find((h) => h.id !== params.currentHadithId) ?? catalog[0];
    return {
      selectedHadith: next,
      updatedSeenIds: [next.id],
    };
  },
};
