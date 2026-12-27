// Short, complete verses. The English and Urdu lines are explanatory
// renderings of the meaning, not quotations from a named translation.
export const verses = [
  ['94:5', 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', 'For with hardship comes ease.', 'پس یقیناً تنگی کے ساتھ آسانی ہے۔'],
  ['112:1', 'قُلْ هُوَ اللَّهُ أَحَدٌ', 'Say, “He is Allah, the One.”', 'کہہ دیجیے کہ وہ اللہ ایک ہے۔'],
  [
    '55:13',
    'فَبِأَيِّ آلَاءِ رَبِّكُمَا تُكَذِّبَانِ',
    'Which of your Lord’s blessings will you both deny?',
    'تم دونوں اپنے رب کی کون کون سی نعمتیں جھٹلاؤ گے؟',
  ],
  [
    '93:11',
    'وَأَمَّا بِنِعْمَةِ رَبِّكَ فَحَدِّثْ',
    'And speak of the blessings of your Lord.',
    'اور اپنے رب کی نعمت کا ذکر کیجیے۔',
  ],
  ['1:6', 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ', 'Guide us along the straight path.', 'ہمیں سیدھا راستہ دکھا۔'],
  [
    '26:80',
    'وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ',
    'And when I fall ill, it is He who heals me.',
    'اور جب میں بیمار ہوتا ہوں تو وہی مجھے شفا دیتا ہے۔',
  ],
  [
    '87:1',
    'سَبِّحِ اسْمَ رَبِّكَ الْأَعْلَى',
    'Glorify the name of your Lord, the Most High.',
    'اپنے رب کے نام کی تسبیح کیجیے جو سب سے بلند ہے۔',
  ],
  [
    '108:2',
    'فَصَلِّ لِرَبِّكَ وَانْحَرْ',
    'So pray to your Lord and offer sacrifice.',
    'پس اپنے رب کے لیے نماز پڑھیے اور قربانی کیجیے۔',
  ],
  ['94:8', 'وَإِلَىٰ رَبِّكَ فَارْغَبْ', 'And turn to your Lord in longing.', 'اور اپنے رب ہی کی طرف رغبت کیجیے۔'],
  [
    '53:39',
    'وَأَنْ لَيْسَ لِلْإِنْسَانِ إِلَّا مَا سَعَىٰ',
    'A person will have only what they strive for.',
    'اور انسان کے لیے وہی ہے جس کی اس نے کوشش کی۔',
  ],
  [
    '99:7',
    'فَمَنْ يَعْمَلْ مِثْقَالَ ذَرَّةٍ خَيْرًا يَرَهُ',
    'Whoever does even a speck of good will see it.',
    'پس جو ذرہ بھر نیکی کرے گا وہ اسے دیکھ لے گا۔',
  ],
  ['93:9', 'فَأَمَّا الْيَتِيمَ فَلَا تَقْهَرْ', 'So do not mistreat the orphan.', 'پس یتیم پر سختی نہ کیجیے۔'],
  [
    '55:4',
    'عَلَّمَهُ الْبَيَانَ',
    'He taught the human being to express themselves.',
    'اس نے انسان کو بیان کرنا سکھایا۔',
  ],
  [
    '1:2',
    'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    'All praise belongs to Allah, Lord of all worlds.',
    'سب تعریف اللہ کے لیے ہے جو تمام جہانوں کا رب ہے۔',
  ],
]
export function todaysVerse(ms) {
  return verses[Math.floor((ms + 18000000) / 86400000) % verses.length]
}
