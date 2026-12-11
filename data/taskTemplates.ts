export type TaskCategory = 'morning' | 'evening' | 'home' | 'study';

export type TaskTemplate = {
  id: string;
  category: TaskCategory;
  icon: string;
  coins: number;
  title: {
    he: string;
    en: string;
  };
};

export const taskTemplates: TaskTemplate[] = [
  {
    id: 'brush-teeth-morning',
    category: 'morning',
    icon: 'Tooth',
    coins: 5,
    title: { he: 'צחצוח שיניים בבוקר', en: 'Brush teeth in the morning' },
  },
  {
    id: 'make-bed',
    category: 'morning',
    icon: 'Bed',
    coins: 5,
    title: { he: 'סידור המיטה', en: 'Make the bed' },
  },
  {
    id: 'get-dressed',
    category: 'morning',
    icon: 'TShirt',
    coins: 4,
    title: { he: 'להתלבש לבד', en: 'Get dressed by myself' },
  },
  {
    id: 'eat-breakfast',
    category: 'morning',
    icon: 'BowlFood',
    coins: 4,
    title: { he: 'לאכול ארוחת בוקר', en: 'Eat breakfast' },
  },
  {
    id: 'brush-teeth-evening',
    category: 'evening',
    icon: 'Tooth',
    coins: 5,
    title: { he: 'צחצוח שיניים בערב', en: 'Brush teeth in the evening' },
  },
  {
    id: 'pajamas',
    category: 'evening',
    icon: 'MoonStars',
    coins: 4,
    title: { he: 'ללבוש פיג׳מה', en: 'Put on pajamas' },
  },
  {
    id: 'pack-bag',
    category: 'evening',
    icon: 'Backpack',
    coins: 6,
    title: { he: 'לארוז תיק ליום המחר', en: 'Pack bag for tomorrow' },
  },
  {
    id: 'tidy-room',
    category: 'home',
    icon: 'House',
    coins: 8,
    title: { he: 'סידור החדר', en: 'Tidy the room' },
  },
  {
    id: 'set-table',
    category: 'home',
    icon: 'ForkKnife',
    coins: 6,
    title: { he: 'עריכת שולחן', en: 'Set the table' },
  },
  {
    id: 'take-out-trash',
    category: 'home',
    icon: 'Trash',
    coins: 7,
    title: { he: 'להוציא זבל', en: 'Take out the trash' },
  },
  {
    id: 'help-dishes',
    category: 'home',
    icon: 'Bubbles',
    coins: 7,
    title: { he: 'עזרה בכלים', en: 'Help with the dishes' },
  },
  {
    id: 'homework',
    category: 'study',
    icon: 'BookOpen',
    coins: 10,
    title: { he: 'שיעורי בית', en: 'Do homework' },
  },
  {
    id: 'read-15',
    category: 'study',
    icon: 'Book',
    coins: 8,
    title: { he: 'קריאה 15 דקות', en: 'Read for 15 minutes' },
  },
  {
    id: 'practice-letters',
    category: 'study',
    icon: 'PencilSimple',
    coins: 7,
    title: { he: 'תרגול אותיות', en: 'Practice letters' },
  },
];

export function getTaskTemplate(id: string): TaskTemplate | undefined {
  return taskTemplates.find((task) => task.id === id);
}
