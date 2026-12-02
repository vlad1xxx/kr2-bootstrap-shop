/* Единый справочник услуг скалодрома.
   Им пользуются каталог, корзина, сравнение, подбор абонемента и оформление заказа. */

export const CATEGORY_LABELS = {
  single: 'Разовые',
  subs: 'Абонементы',
  training: 'Тренировки',
  kids: 'Детям',
  events: 'События',
  rental: 'Прокат',
};

/* visits — сколько визитов/занятий входит (Infinity — безлимит);
   days — срок действия; morning — только будни до 16:00. */
export const PRODUCTS = [
  { id: 'intro', title: 'Вводное занятие «Первый зацеп»', short: 'Вводное занятие', category: ['single', 'training'],
    price: 2400, oldPrice: 2800, unit: '90 минут', visits: 1, days: 1, gear: true, image: 'images/intro-1.svg',
    perks: ['Инструктаж по технике безопасности', 'Туфли и система включены', 'Допуск к самостоятельному лазанию'] },
  { id: 'single', title: 'Разовое посещение', short: 'Разовое', category: ['single'],
    price: 1200, unit: 'день', visits: 1, days: 1,
    perks: ['Без ограничения по времени', 'Все взрослые залы', 'Душевые и шкафчики'] },
  { id: 'single-morning', title: 'Утреннее посещение', short: 'Разовое утром', category: ['single'],
    price: 900, unit: 'визит', visits: 1, days: 1, morning: true,
    perks: ['Будни 7:00–16:00', 'Все взрослые залы', 'Кофе в кафе −20%'] },
  { id: 'sub-8', title: 'Абонемент «8 посещений»', short: '8 посещений', category: ['subs'],
    price: 6400, unit: '60 дней', visits: 8, days: 60, freeze: 0, guests: 0,
    perks: ['800 ₽ за визит', 'Можно делиться с другом', 'Скидка 10% на прокат'] },
  { id: 'sub-month', title: 'Безлимит на месяц', short: 'Безлимит месяц', category: ['subs'],
    price: 7900, unit: '30 дней', visits: Infinity, days: 30, freeze: 7, guests: 1,
    perks: ['Без ограничений', 'Заморозка до 7 дней', '1 гостевой визит для друга'] },
  { id: 'sub-morning', title: 'Утренний безлимит', short: 'Утренний безлимит', category: ['subs'],
    price: 4900, unit: '30 дней', visits: Infinity, days: 30, freeze: 7, guests: 0, morning: true,
    perks: ['Будни 7:00–16:00', 'Заморозка до 7 дней', 'Все взрослые залы'] },
  { id: 'sub-student', title: 'Студенческий безлимит', short: 'Студенческий', category: ['subs'],
    price: 5500, unit: '30 дней', visits: Infinity, days: 30, freeze: 7, guests: 0, student: true,
    perks: ['Любое время', 'Заморозка до 7 дней', 'Нужен студенческий билет'] },
  { id: 'sub-year', title: 'Безлимит на год', short: 'Безлимит год', category: ['subs'],
    price: 59000, oldPrice: 94800, unit: '365 дней', visits: Infinity, days: 365, freeze: 30, guests: 0,
    perks: ['≈ 4 900 ₽ в месяц', 'Заморозка до 30 дней', '2 персональные тренировки'] },
  { id: 'personal', title: 'Персональная тренировка', short: 'Персональная', category: ['training'],
    price: 3500, unit: '60 минут', visits: 1, days: 1,
    perks: ['Любой уровень', 'Видеоанализ движений', 'Посещение зала включено'] },
  { id: 'group-start', title: 'Группа «Старт»', short: 'Группа «Старт»', category: ['training'],
    price: 9600, unit: '8 занятий', visits: 8, days: 30, image: 'images/intro-2.svg',
    perks: ['2 раза в неделю, вечер', 'До 6 человек в группе', 'Посещение зала включено'] },
  { id: 'group-tech', title: 'Группа «Техника»', short: 'Группа «Техника»', category: ['training'],
    price: 11200, unit: '8 занятий', visits: 8, days: 30,
    perks: ['2 раза в неделю', 'До 6 человек', 'Видеоразбор каждой тренировки'] },
  { id: 'lead-course', title: 'Курс нижней страховки', short: 'Нижняя страховка', category: ['training'],
    price: 14900, unit: '4 занятия', visits: 4, days: 30, gear: true, image: 'images/intro-3.svg',
    perks: ['Допуск по итогам экзамена', 'Снаряжение включено', 'Группа до 4 человек'] },
  { id: 'kids-trial', title: 'Пробное детское занятие', short: 'Пробное детское', category: ['kids'],
    price: 0, unit: '60 минут', visits: 1, days: 1, gear: true,
    perks: ['Для детей от 5 лет', 'Снаряжение включено', 'Родители могут присутствовать'] },
  { id: 'kids-5', title: 'Детская секция «Скалята»', short: '«Скалята» 5–7 лет', category: ['kids'],
    price: 7200, unit: 'месяц', visits: 8, days: 30, gear: true, image: 'images/hall-kids.svg',
    perks: ['8 занятий по 60 минут', 'До 8 детей в группе', 'Снаряжение включено'] },
  { id: 'kids-8', title: 'Детская секция «Юниор»', short: '«Юниор» 8–14 лет', category: ['kids'],
    price: 8000, unit: 'месяц', visits: 8, days: 30, gear: true,
    perks: ['8 занятий по 90 минут', 'До 10 детей в группе', 'Снаряжение включено'] },
  { id: 'birthday', title: 'День рождения на скалодроме', short: 'День рождения', category: ['kids', 'events'],
    price: 18000, unit: 'праздник', visits: 1, days: 1, gear: true, image: 'images/birthday.svg',
    perks: ['Инструктор-аниматор', 'Отдельная комната', 'До 10 гостей'] },
  { id: 'competition', title: 'Фестиваль «Зацеп Open»', short: '«Зацеп Open»', category: ['events'],
    price: 1500, unit: 'участие', visits: 1, days: 1, image: 'images/events.svg',
    perks: ['30 новых трасс', 'Призы от партнёров', 'Вечеринка после финала'] },

  /* Прокат — предлагаем докупить в корзине */
  { id: 'rent-shoes', title: 'Прокат скальных туфель', short: 'Туфли', category: ['rental'], price: 300, unit: 'визит', icon: 'bi-tag' },
  { id: 'rent-harness', title: 'Прокат страховочной системы', short: 'Система', category: ['rental'], price: 200, unit: 'визит', icon: 'bi-diagram-2' },
  { id: 'rent-chalk', title: 'Мешочек с магнезией', short: 'Магнезия', category: ['rental'], price: 100, unit: 'визит', icon: 'bi-bag' },
];

export const PRODUCT_MAP = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
export const getProduct = (id) => PRODUCT_MAP[id] || null;
export const RENTALS = PRODUCTS.filter((p) => p.category.includes('rental'));

/* ---------- Расчёты для сравнения и подбора ---------- */
export const isUnlimited = (p) => p.visits === Infinity;

/** Сколько стоит месяц лазания при visitsPerMonth визитах. */
export function monthlyCost(p, visitsPerMonth) {
  if (isUnlimited(p)) return p.price / (p.days / 30);
  return (p.price / p.visits) * visitsPerMonth;
}

/** Цена одного визита/занятия при visitsPerMonth визитах в месяц. */
export function costPerVisit(p, visitsPerMonth) {
  if (isUnlimited(p)) return monthlyCost(p, visitsPerMonth) / Math.max(1, visitsPerMonth);
  return p.price / p.visits;
}
