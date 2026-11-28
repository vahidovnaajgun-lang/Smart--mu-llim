export interface QuizQuestion {
  id: string;
  habitTopic: string;
  habitTopicEn: string;
  question: string;
  questionEn: string;
  options: string[];
  optionsEn: string[];
  correctIndex: number;
  explanation: string;
  explanationEn: string;
}

export interface QuizResultState {
  answers: Record<string, number>;
  score: number;
  totalQuestions: number;
  completed: boolean;
  completedAt: number | null;
}

export const INITIAL_QUIZ_RESULT: QuizResultState = {
  answers: {},
  score: 0,
  totalQuestions: 3,
  completed: false,
  completedAt: null,
};

export const HARMFUL_HABITS_QUIZ: QuizQuestion[] = [
  {
    id: 'q-screen-time',
    habitTopic: 'Həddindən artıq ekran vaxtı',
    habitTopicEn: 'Excessive Screen Time',
    question:
      'Uzun müddət telefona və ekrana baxmaq sağlamlığımıza necə təsir edir?',
    questionEn:
      'How does staring at phones and screens for too long affect our health?',
    options: [
      'Gözləri gücləndirir və enerjini artırır',
      'Gözləri yorur, diqqəti yayındırır və enerjini azaldır',
      'Sümükləri daha möhkəm edir',
    ],
    optionsEn: [
      'It strengthens our eyes and boosts energy',
      'It tires our eyes, causes distraction, and lowers energy',
      'It makes our bones stronger',
    ],
    correctIndex: 1,
    explanation:
      'Ekrana həddindən artıq baxmaq gözləri yorur, dərslərdə diqqəti yayındırır və enerjimizi azaldır.',
    explanationEn:
      'Spending too much time on screens tires our eyes, distracts us from lessons, and drains our energy.',
  },
  {
    id: 'q-fast-food',
    habitTopic: 'Zərərli qidalar və fast-food',
    habitTopicEn: 'Junk Food & Fast Food',
    question:
      'Fast-food və zərərli qidalar orqanizmimizdə hansı fəsada səbəb olur?',
    questionEn:
      'What harm do fast food and unhealthy foods cause to our body?',
    options: [
      'İmmun sistemimizi zəiflədir, bizi gücsüz və yorğun edir',
      'Bədəni daha çevik və dözümlü edir',
      'Yaddaşı və görmə qabiliyyətini yaxşılaşdırır',
    ],
    optionsEn: [
      'They weaken our immune system, leaving us weak and tired',
      'They make the body more agile and resilient',
      'They improve memory and eyesight',
    ],
    correctIndex: 0,
    explanation:
      'Zərərli qidalar və fast-food immun sistemimizi zəiflədir, orqanizmi gücsüz və tez yorulan edir.',
    explanationEn:
      'Junk food and fast food weaken our immune system, leaving the body weak and easily fatigued.',
  },
  {
    id: 'q-inactivity',
    habitTopic: 'Hərəkətsizlik',
    habitTopicEn: 'Physical Inactivity',
    question: 'Uzun müddət hərəkətsiz qalmağın əsas zərəri nədir?',
    questionEn:
      'What is the main harm of staying physically inactive for long periods?',
    options: [
      'Ürək və ağciyərləri gücləndirir',
      'Yuxu keyfiyyətini artırır',
      'Sümüklərimizi və əzələlərimizi zəiflədir',
    ],
    optionsEn: [
      'It strengthens the heart and lungs',
      'It improves sleep quality',
      'It weakens our bones and muscles',
    ],
    correctIndex: 2,
    explanation:
      'Hərəkətsiz qalmaq sümüklərimizi və əzələlərimizi zəiflədir; buna görə hər gün aktiv hərəkət etməliyik.',
    explanationEn:
      'Physical inactivity weakens our bones and muscles, so we should stay active every day.',
  },
];
