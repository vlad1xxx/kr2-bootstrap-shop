import { useMemo, useRef, useState } from 'react';
import { toCartItem, useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getProduct, isUnlimited, monthlyCost } from '../../data/products.js';
import { plural, rub } from '../../lib/format.js';

/* Подбор абонемента: 4 вопроса → расчёт стоимости месяца для подходящих вариантов
   и рекомендация самого выгодного. */

const STEPS = [
  {
    id: 'who',
    question: 'Для кого подбираем?',
    options: [
      { value: 'adult', label: 'Для себя', icon: 'bi-person' },
      { value: 'student', label: 'Я студент(ка) до 25 лет', icon: 'bi-mortarboard' },
      { value: 'kid5', label: 'Ребёнку 5–7 лет', icon: 'bi-emoji-smile' },
      { value: 'kid8', label: 'Ребёнку 8–14 лет', icon: 'bi-emoji-sunglasses' },
    ],
  },
  {
    id: 'level',
    question: 'Есть опыт лазания?',
    options: [
      { value: 'new', label: 'Ни разу не лазал(а)', icon: 'bi-stars' },
      { value: 'some', label: 'Пробовал(а) пару раз', icon: 'bi-hand-thumbs-up' },
      { value: 'pro', label: 'Лазаю регулярно', icon: 'bi-lightning-charge' },
    ],
    skipFor: ['kid5', 'kid8'],
  },
  {
    id: 'freq',
    question: 'Как часто планируете приходить?',
    options: [
      { value: 4, label: 'Раз в неделю', hint: '≈ 4 визита в месяц', icon: 'bi-calendar-event' },
      { value: 10, label: '2–3 раза в неделю', hint: '≈ 10 визитов в месяц', icon: 'bi-calendar-week' },
      { value: 16, label: '4 раза и чаще', hint: '≈ 16 визитов в месяц', icon: 'bi-calendar3' },
    ],
    skipFor: ['kid5', 'kid8'],
  },
  {
    id: 'time',
    question: 'В какое время удобнее?',
    options: [
      { value: 'morning', label: 'Утром и днём в будни', hint: 'до 16:00 — дешевле', icon: 'bi-sunrise' },
      { value: 'evening', label: 'Вечером или в выходные', icon: 'bi-moon-stars' },
    ],
    skipFor: ['kid5', 'kid8'],
  },
];

/** Рекомендация по ответам */
function recommend(answers) {
  if (answers.who === 'kid5' || answers.who === 'kid8') {
    const main = answers.who === 'kid5' ? 'kids-5' : 'kids-8';
    return {
      title: answers.who === 'kid5' ? 'Секция «Скалята»' : 'Секция «Юниор»',
      text: 'Начните с бесплатного пробного занятия — тренер познакомится с ребёнком и подтвердит группу.',
      steps: ['kids-trial', main],
      ranking: [],
    };
  }

  const n = answers.freq;
  const candidates = ['single', 'sub-8', 'sub-month', 'sub-year'];
  if (answers.time === 'morning') candidates.push('single-morning', 'sub-morning');
  if (answers.who === 'student') candidates.push('sub-student');

  const ranking = candidates
    .map(getProduct)
    .map((p) => ({ product: p, month: monthlyCost(p, n) }))
    .sort((a, b) => a.month - b.month);
  // Годовой абонемент требует сразу 59 000 ₽ — рекомендуем лучший из «месячных», а про год говорим отдельно
  const best = ranking.find((r) => r.product.days <= 60);
  const year = ranking.find((r) => r.product.id === 'sub-year');
  const singles = monthlyCost(getProduct('single'), n);
  const yearHint = year && year.month < best.month
    ? ` Если готовы оплатить год сразу, безлимит на год выйдет ещё на ${rub(best.month - year.month)} в месяц дешевле.`
    : '';

  const steps = [];
  if (answers.level === 'new') steps.push('intro');
  if (answers.level === 'some') steps.push('group-start');
  steps.push(best.product.id);

  return {
    title: best.product.title,
    text: best.product.id === 'single'
      ? `При ${n} визитах в месяц абонемент не окупится — выгоднее платить за каждое посещение.`
      : `При ${n} визитах в месяц это ${rub(best.month)} в месяц — на ${rub(singles - best.month)} дешевле, чем разовыми посещениями.${yearHint}`,
    steps,
    ranking: ranking.slice(0, 4),
    bestId: best.product.id,
    visits: n,
  };
}

const STEP_NOTES = {
  intro: 'Сначала — вводное занятие: инструктаж и допуск в зал.',
  'group-start': 'Чтобы быстрее прогрессировать, добавьте курс «Старт».',
  'kids-trial': 'Шаг 1 — бесплатное пробное занятие.',
};

export default function PlanQuiz() {
  const [answers, setAnswers] = useState({});
  const [stepIndex, setStepIndex] = useState(0);
  const cart = useCart();
  const { notify } = useToast();
  const headingRef = useRef(null);

  const steps = STEPS.filter((s) => !(s.skipFor || []).includes(answers.who));
  const finished = stepIndex >= steps.length;
  const result = useMemo(() => (finished ? recommend(answers) : null), [finished, answers]);
  const step = steps[stepIndex];
  const progress = Math.round((Math.min(stepIndex, steps.length) / steps.length) * 100);

  const focusHeading = () => requestAnimationFrame(() => headingRef.current?.focus());
  const choose = (value) => {
    setAnswers((a) => ({ ...a, [step.id]: value }));
    setStepIndex((i) => i + 1);
    focusHeading();
  };
  const back = () => { setStepIndex((i) => Math.max(0, i - 1)); focusHeading(); };
  const restart = () => { setAnswers({}); setStepIndex(0); focusHeading(); };

  const addAll = () => {
    result.steps.forEach((id) => cart.add(toCartItem(getProduct(id)), { silent: true }));
    notify({
      variant: 'cart',
      title: `В корзине: ${result.steps.length} ${plural(result.steps.length, ['услуга', 'услуги', 'услуг'])}`,
      text: result.steps.map((id) => getProduct(id).short).join(', '),
      action: { label: 'Открыть корзину', onClick: cart.open },
    });
  };
  const compareLink = result?.ranking.length > 1 ? `catalog.html?compare=${result.ranking.slice(0, 3).map((r) => r.product.id).join(',')}` : null;

  return (
    <div className="card border-0 shadow-sm rounded-4 overflow-hidden zc-quiz">
      <div className="row g-0">
        <div className="col-12 col-lg-4 bg-ink text-white p-4 p-lg-5 d-flex flex-column">
          <p className="eyebrow text-warning mb-2">Подбор за минуту</p>
          <h2 className="h3 text-white mb-3">Какой абонемент вам подойдёт?</h2>
          <p className="text-white-50 mb-4">Ответьте на {steps.length} {plural(steps.length, ['вопрос', 'вопроса', 'вопросов'])} — посчитаем, во сколько обойдётся месяц лазания, и подскажем самый выгодный вариант.</p>
          <div className="mt-auto">
            <div className="d-flex justify-content-between small text-white-50 mb-1">
              <span>{finished ? 'Готово' : `Вопрос ${stepIndex + 1} из ${steps.length}`}</span>
              <span>{progress}%</span>
            </div>
            <div className="progress bg-white bg-opacity-25" role="progressbar" aria-label="Прогресс подбора" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
              <div className="progress-bar" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-8 p-4 p-lg-5">
          {!finished && (
            <div key={step.id} className="zc-fade-in">
              <h3 className="h4 mb-4" ref={headingRef} tabIndex={-1}>{step.question}</h3>
              <div className="row g-3">
                {step.options.map((o) => (
                  <div className="col-12 col-sm-6" key={o.value}>
                    <button
                      type="button"
                      className={`zc-option w-100${answers[step.id] === o.value ? ' is-selected' : ''}`}
                      onClick={() => choose(o.value)}
                    >
                      <i className={`bi ${o.icon} fs-4 text-orange`} aria-hidden="true" />
                      <span className="d-block fw-bold mt-2">{o.label}</span>
                      {o.hint && <span className="d-block small text-body-secondary">{o.hint}</span>}
                    </button>
                  </div>
                ))}
              </div>
              {stepIndex > 0 && (
                <button type="button" className="btn btn-link text-body-secondary px-0 mt-3" onClick={back}>
                  <i className="bi bi-arrow-left me-1" aria-hidden="true" />Назад
                </button>
              )}
            </div>
          )}

          {finished && result && (
            <div className="zc-fade-in" aria-live="polite">
              <p className="small text-body-secondary mb-1">Наша рекомендация</p>
              <h3 className="h4 mb-2" ref={headingRef} tabIndex={-1}>{result.title}</h3>
              <p className="text-body-secondary">{result.text}</p>

              <ol className="list-unstyled d-grid gap-2 mb-4">
                {result.steps.map((id, i) => {
                  const p = getProduct(id);
                  return (
                    <li key={id} className="d-flex align-items-center gap-3 border rounded-3 p-3">
                      <span className="badge rounded-pill text-bg-dark">{i + 1}</span>
                      <div className="flex-grow-1">
                        <p className="fw-bold mb-0">{p.title}</p>
                        <p className="small text-body-secondary mb-0">{STEP_NOTES[id] || `${rub(p.price, { free: true })} / ${p.unit}`}</p>
                      </div>
                      <button type="button" className="btn btn-sm btn-outline-primary text-nowrap" onClick={() => cart.addProduct(id)}>
                        <i className="bi bi-bag-plus" aria-hidden="true" /><span className="d-none d-sm-inline ms-1">В корзину</span>
                        <span className="visually-hidden d-sm-none">Добавить «{p.title}» в корзину</span>
                      </button>
                    </li>
                  );
                })}
              </ol>

              {result.ranking.length > 0 && (
                <>
                  <h4 className="h6 mb-2">Стоимость месяца при {result.visits} визитах</h4>
                  <ul className="list-unstyled d-grid gap-2 mb-4">
                    {result.ranking.map((r) => {
                      const width = Math.max(8, (r.month / result.ranking[result.ranking.length - 1].month) * 100);
                      return (
                        <li key={r.product.id} className="small">
                          <div className="d-flex justify-content-between">
                            <span>{r.product.short}{isUnlimited(r.product) ? ' (безлимит)' : ''}{r.product.id === result.bestId && <strong className="text-success"> — рекомендуем</strong>}</span>
                            <strong>{rub(r.month)}</strong>
                          </div>
                          <div className="zc-mini-bar" aria-hidden="true"><span style={{ width: `${width}%` }} className={r.product.id === result.bestId ? 'is-best' : ''} /></div>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}

              <div className="d-flex flex-wrap gap-2">
                <button type="button" className="btn btn-primary" onClick={addAll}>
                  <i className="bi bi-bag-plus me-1" aria-hidden="true" />Добавить всё в корзину
                </button>
                {compareLink && <a className="btn btn-outline-dark" href={compareLink}><i className="bi bi-bar-chart-line me-1" aria-hidden="true" />Сравнить варианты</a>}
                <button type="button" className="btn btn-link text-body-secondary" onClick={restart}>Пройти заново</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
