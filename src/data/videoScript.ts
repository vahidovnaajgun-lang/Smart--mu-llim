export type SceneId = 'intro' | 'rules' | 'warning' | 'finale';

export type PropFocusId =
  | 'none'
  | 'food'
  | 'sport'
  | 'sleep'
  | 'screen'
  | 'fastfood'
  | 'inactivity';

export interface StoryBeat {
  id: string;
  sceneId: SceneId;
  startTime: number; // seconds
  endTime: number; // seconds
  headline: string;
  onScreenText: string;
  englishSubtitle: string;
  voiceoverLine: string;
  propFocus: PropFocusId;
}

export interface SceneChapter {
  id: SceneId;
  number: string;
  shortLabel: string;
  title: string;
  titleEn: string;
  timeRangeLabel: string;
  startTime: number;
  endTime: number;
  visualDirection: string;
  mood: 'bright' | 'warning' | 'celebration';
}

export const TOTAL_DURATION = 60;

export const SCENE_CHAPTERS: SceneChapter[] = [
  {
    id: 'intro',
    number: '01',
    shortLabel: 'Giriş',
    title: 'Giriş səhnəsi',
    titleEn: 'Introduction Scene',
    timeRangeLabel: '0–10 san',
    startTime: 0,
    endTime: 10,
    visualDirection:
      'Dr. Bot ekrana sarı gülərüzlə baxır, əli ilə salam verir. Arxa fonda səliqəli məktəb laboratoriyası və böyük 3D sağlamlıq simvolları fırlanır.',
    mood: 'bright',
  },
  {
    id: 'rules',
    number: '02',
    shortLabel: 'Qaydalar',
    title: 'Sağlamlığın qızıl qaydaları',
    titleEn: 'Golden Rules of Health',
    timeRangeLabel: '10–30 san',
    startTime: 10,
    endTime: 30,
    visualDirection:
      'Dr. Bot yerində fırlanır, ətrafında 3D tərəvəzlər, su şüşəsi və idman topu əmələ gəlir. Hər əşyaya toxunduqca parıldayır.',
    mood: 'bright',
  },
  {
    id: 'warning',
    number: '03',
    shortLabel: 'Xəbərdarlıq',
    title: 'Pis vərdişlərin zərərləri',
    titleEn: 'Dangers of Bad Habits',
    timeRangeLabel: '30–50 san',
    startTime: 30,
    endTime: 50,
    visualDirection:
      'Dr. Bot-un üz ekranı mavidən narıncı xəbərdarlıq işığına keçir. Fon bir qədər tündləşir və zərərli vərdişlərin bədənə təsirini göstərən 3D qrafiklər çıxır.',
    mood: 'warning',
  },
  {
    id: 'finale',
    number: '04',
    shortLabel: 'Nəticə',
    title: 'Nəticə və Çağırış',
    titleEn: 'Conclusion & Call to Action',
    timeRangeLabel: '50–60 san',
    startTime: 50,
    endTime: 60,
    visualDirection:
      'Mühit yenidən işıqlanır, Dr. Bot baş barmağını qaldıraraq ("Əla!" işarəsi) gülümsəyir. Ətrafda qələbə effekti kimi kiçik ulduzlar parıldayır.',
    mood: 'celebration',
  },
];

export const STORY_BEATS: StoryBeat[] = [
  {
    id: 'intro-1',
    sceneId: 'intro',
    startTime: 0,
    endTime: 10,
    headline: 'Salam, əziz məktəblilər!',
    onScreenText:
      'Salam, əziz məktəblilər! Mən sizin rəqəmsal sağlamlıq köməkçiniz Dr. Bot-am! Gəlin sağlamlığımızın qayğısına necə qalacağımızı öyrənək!',
    englishSubtitle:
      "Hello, dear students! I'm your digital health assistant, Dr. Bot! Let's learn how to take care of our health!",
    voiceoverLine:
      "Hello, dear students! I'm your digital health assistant, Doctor Bot! Let's learn how to take care of our health!",
    propFocus: 'none',
  },
  {
    id: 'rules-1',
    sceneId: 'rules',
    startTime: 10,
    endTime: 17,
    headline: '1. Sağlam qidalanın',
    onScreenText:
      '1. Sağlam qidalanın: Meyvə, tərəvəz və təmiz su həyat mənbəyinizdir!',
    englishSubtitle:
      'Rule one: Eat healthy! Fresh fruit, vegetables, and clean water are your main source of life.',
    voiceoverLine:
      'Rule one: Eat healthy! Fresh fruit, vegetables, and clean water are your main source of life.',
    propFocus: 'food',
  },
  {
    id: 'rules-2',
    sceneId: 'rules',
    startTime: 17,
    endTime: 24,
    headline: '2. İdmanla məşğul olun',
    onScreenText:
      '2. İdmanla məşğul olun: Hər gün ən azı 30 dəqiqə hərəkətdə olun!',
    englishSubtitle:
      'Rule two: Play sports! Stay active for at least thirty minutes every day.',
    voiceoverLine:
      'Rule two: Play sports! Stay active for at least thirty minutes every day.',
    propFocus: 'sport',
  },
  {
    id: 'rules-3',
    sceneId: 'rules',
    startTime: 24,
    endTime: 30,
    headline: '3. Vaxtında yuxuya gedin',
    onScreenText:
      '3. Vaxtında yuxuya gedin: Beyninizin və bədəninizin dincəlməyə ehtiyacı var!',
    englishSubtitle:
      'Rule three: Go to sleep on time and follow hygiene habits. Your brain and body need rest.',
    voiceoverLine:
      'Rule three: Go to sleep on time and follow hygiene habits. Your brain and body need rest.',
    propFocus: 'sleep',
  },
  {
    id: 'warning-0',
    sceneId: 'warning',
    startTime: 30,
    endTime: 35,
    headline: 'Diqqət! Pis vərdişlər sağlamlığınıza necə zərər verir?',
    onScreenText: 'Diqqət! Pis vərdişlər sağlamlığınıza necə zərər verir?',
    englishSubtitle:
      "Attention! Now let's see how bad habits and junk food harm our health.",
    voiceoverLine:
      "Attention! Now let's see how bad habits and junk food harm our health.",
    propFocus: 'screen',
  },
  {
    id: 'warning-1',
    sceneId: 'warning',
    startTime: 35,
    endTime: 40,
    headline: 'Həddindən artıq ekran vaxtı',
    onScreenText:
      'Həddindən artıq ekran qarşısında qalmaq gözlərimizi yorur və enerjimizi azaldır.',
    englishSubtitle:
      'Staring at phones and screens too long tires our eyes, distracts us in class, and drains our energy.',
    voiceoverLine:
      'Staring at phones and screens too long tires our eyes, distracts us in class, and drains our energy.',
    propFocus: 'screen',
  },
  {
    id: 'warning-2',
    sceneId: 'warning',
    startTime: 40,
    endTime: 45,
    headline: 'Zərərli qidalar və fast-food',
    onScreenText:
      'Zərərli qidalar və fast-food immun sistemimizi zəiflədir, bizi tez yorğun edir.',
    englishSubtitle:
      'Unhealthy foods and fast food weaken our immune system, making our body weak and tired.',
    voiceoverLine:
      'Unhealthy foods and fast food weaken our immune system, making our body weak and tired.',
    propFocus: 'fastfood',
  },
  {
    id: 'warning-3',
    sceneId: 'warning',
    startTime: 45,
    endTime: 50,
    headline: 'Hərəkətsizlik',
    onScreenText: 'Hərəkətsizlik sümüklərimizi və əzələlərimizi zəiflədir!',
    englishSubtitle:
      'And staying physically inactive weakens our bones and muscles!',
    voiceoverLine:
      'And staying physically inactive weakens our bones and muscles!',
    propFocus: 'inactivity',
  },
  {
    id: 'finale-1',
    sceneId: 'finale',
    startTime: 50,
    endTime: 60,
    headline: 'Sağlam bədəndə sağlam ruh olar!',
    onScreenText:
      'Sağlam bədəndə sağlam ruh olar! Gəlin pis vərdişlərdən uzaq duraq, sağlam yaşayaq! Sağ olun, gələn görüşlərədək!',
    englishSubtitle:
      "Great! Remember, a healthy mind lives in a healthy body! Let's stay away from bad habits and live healthy! Goodbye, see you next time!",
    voiceoverLine:
      "Great! Remember, a healthy mind lives in a healthy body! Let's stay away from bad habits and live healthy! Goodbye, see you next time!",
    propFocus: 'none',
  },
];

export const AI_VIDEO_PROMPT_EN = `A 3D animated video featuring a friendly, high-tech white and blue robot doctor named Dr. Bot in a bright modern school laboratory. The robot is talking directly to the camera with expressive digital eyes and hand gestures, giving health tips to students. 3D animated floating icons of healthy foods, water bottles, and sports equipment appear around the robot. The text on screen is bold and high-contrast. Later, the robot shifts to a caring, serious tone, warning about the dangers of bad habits like too much screen time, junk food, and physical inactivity, showing simple 3D educational graphics of their negative effects on the body. Pixar style, vibrant colors, educational and engaging tone for children.`;

export function getBeatAtTime(time: number): StoryBeat {
  const clamped = Math.max(0, Math.min(TOTAL_DURATION - 0.01, time));
  return (
    STORY_BEATS.find((b) => clamped >= b.startTime && clamped < b.endTime) ??
    STORY_BEATS[0]
  );
}

export function getChapterAtTime(time: number): SceneChapter {
  const clamped = Math.max(0, Math.min(TOTAL_DURATION - 0.01, time));
  return (
    SCENE_CHAPTERS.find((c) => clamped >= c.startTime && clamped < c.endTime) ??
    SCENE_CHAPTERS[0]
  );
}

export function formatTimecode(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
