export type RewardTemplate = {
  id: string;
  icon: string;
  cost: number;
  title: {
    he: string;
    en: string;
  };
};

export const rewardTemplates: RewardTemplate[] = [
  {
    id: 'screen-30',
    icon: 'DeviceMobile',
    cost: 50,
    title: {
      he: 'עוד 30 דקות מסך',
      en: 'Extra 30 minutes of screen time',
    },
  },
  {
    id: 'friday-dinner',
    icon: 'ForkKnife',
    cost: 80,
    title: {
      he: 'לבחור ארוחת שישי',
      en: 'Choose Friday dinner',
    },
  },
  {
    id: 'family-movie',
    icon: 'FilmSlate',
    cost: 100,
    title: {
      he: 'לבחור סרט משפחתי',
      en: 'Choose a family movie',
    },
  },
  {
    id: 'stay-up-20',
    icon: 'MoonStars',
    cost: 60,
    title: {
      he: 'לישון 20 דקות יותר מאוחר',
      en: 'Stay up 20 minutes later',
    },
  },
  {
    id: 'ice-cream',
    icon: 'IceCream',
    cost: 70,
    title: {
      he: 'גלידה',
      en: 'Ice cream',
    },
  },
  {
    id: 'big-surprise',
    icon: 'Gift',
    cost: 300,
    title: {
      he: 'הפתעה גדולה',
      en: 'Big surprise',
    },
  },
];
