import { useState } from 'react';
import { ArrowUpRight, Check, CheckCheck, ClipboardList, Clock3, FileText, Layers3, LoaderCircle, RotateCcw, Sparkles, WandSparkles } from 'lucide-react';

const example = `Договорились выпустить первую версию продукта в пятницу. Аня подготовит макет главной страницы, Борис проверит форму регистрации. На следующей неделе команда соберётся ещё раз и обсудит результаты тестирования. Также решили добавить возможность экспорта отчётов, но ответственного за эту задачу пока не назначили.`;

export default function App() {
  const [transcript, setTranscript] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(event) {
    event?.preventDefault();
    if (!transcript.trim()) {
      setError('Добавьте текст встречи — поле не должно быть пустым.');
      setResult(null);
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: transcript.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Что-то пошло не так. Попробуйте ещё раз.');
      setResult(data);
   } catch (err) {
  console.error('Ошибка запроса:', err);

  if (err instanceof TypeError) {
    setError('Не удалось связаться с сервером. Проверьте, запущен ли сервер, и попробуйте ещё раз.');
  } else {
    setError(err.message || 'Произошла ошибка. Попробуйте ещё раз.');
  }
} finally {
      setLoading(false);
    }
  }

  async function copyResult() {
    if (!result) return;
    const text = `РЕЗЮМЕ ВСТРЕЧИ\n${result.summary}\n\nЗАДАЧИ\n${result.tasks.length ? result.tasks.map((t, i) => `${i + 1}. ${t.task}${t.assignee ? ` — ${t.assignee}` : ''}${t.deadline ? ` · Срок: ${t.deadline}` : ''}`).join('\n') : 'Задачи не обсуждались.'}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Не удалось скопировать результат. Выделите текст вручную.');
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Итоги — на главную">
          <span className="brand-mark"><Layers3 size={19} strokeWidth={2.5} /></span>
          <span>итоги<span className="brand-dot">.</span></span>
        </a>
        <nav className="top-nav"><a href="#how">Как это работает</a><span className="nav-pill"><span className="status-dot" /> AI-помощник</span></nav>
      </header>

      <main id="top">
        <section className="hero">
          <div className="eyebrow"><Sparkles size={14} /> МЕНЬШЕ РУТИНЫ — БОЛЬШЕ ЯСНОСТИ</div>
          <h1>Встреча закончилась.<br /><span>Всё важное — осталось.</span></h1>
          <p className="hero-copy">Превратите длинную расшифровку в короткое резюме<br className="desktop-break" /> и понятный список задач за пару секунд.</p>
          <div className="hero-note"><span className="note-icon"><Check size={14} /></span> Никаких потерянных договорённостей и забытых задач</div>
        </section>

        <section className="workspace" aria-label="Обработка встречи">
          <div className="panel input-panel">
            <div className="panel-heading">
              <div className="heading-icon purple"><FileText size={19} /></div>
              <div><h2>Текст встречи</h2><p>Вставьте расшифровку разговора</p></div>
              <span className="step-label">01 / ВВОД</span>
            </div>
            <form onSubmit={handleSubmit}>
              <label className="sr-only" htmlFor="transcript">Расшифровка встречи</label>
              <textarea id="transcript" value={transcript} onChange={(e) => { setTranscript(e.target.value); if (error) setError(''); }} placeholder="Вставьте сюда текст вашей встречи...\n\nНапример: обсудили запуск проекта, распределили задачи между участниками и договорились о следующих шагах." />
              <div className="textarea-footer"><span>{transcript.length.toLocaleString('ru-RU')} символов</span><button className="text-button" type="button" onClick={() => { setTranscript(example); setError(''); }}><WandSparkles size={14} /> Вставить пример</button></div>
              {error && <div className="error-message" role="alert">{error}</div>}
              <button className="primary-button" type="submit" disabled={loading}>
                {loading ? <><LoaderCircle className="spin" size={18} /> Анализируем встречу...</> : <><Sparkles size={17} /> Создать резюме <ArrowUpRight size={17} /></>}
              </button>
              <p className="privacy-hint">Текст обрабатывается ИИ и не сохраняется этим приложением.</p>
            </form>
          </div>

          <div className={`panel result-panel ${result ? 'has-result' : ''}`}>
            <div className="panel-heading">
              <div className="heading-icon green"><ClipboardList size={19} /></div>
              <div><h2>Результат</h2><p>Главное — без лишних деталей</p></div>
              <span className="step-label">02 / ИТОГ</span>
            </div>
            {!result && !loading && <div className="empty-state"><div className="empty-illustration"><div className="illustration-sheet"><span /><span /><span /><i><Sparkles size={17} /></i></div></div><h3>Здесь появятся итоги встречи</h3><p>Добавьте текст слева и нажмите<br />«Создать резюме» — всё остальное мы сделаем.</p><div className="empty-tags"><span><FileText size={12} /> Резюме</span><span><CheckCheck size={12} /> Задачи</span></div></div>}
            {loading && <div className="loading-state"><div className="loader-orbit"><LoaderCircle size={29} /></div><h3>Разбираем детали встречи</h3><p>Выделяем решения и договорённости...</p></div>}
            {result && <div className="result-content">
              <div className="result-section"><div className="result-label"><span className="mini-icon summary-mini"><FileText size={14} /></span> КРАТКОЕ РЕЗЮМЕ</div><p className="summary-text">{result.summary}</p></div>
              <div className="result-divider" />
              <div className="result-section"><div className="tasks-title"><div className="result-label"><span className="mini-icon task-mini"><CheckCheck size={14} /></span> СПИСОК ЗАДАЧ</div><span className="task-count">{result.tasks.length} {result.tasks.length === 1 ? 'задача' : result.tasks.length >= 2 && result.tasks.length <= 4 ? 'задачи' : 'задач'}</span></div>
                {result.tasks.length ? <div className="task-list">{result.tasks.map((task, index) => <div className="task-item" key={`${task.task}-${index}`}><span className="task-number">{String(index + 1).padStart(2, '0')}</span><div className="task-body"><p>{task.task}</p><div className="task-meta">{task.assignee && <span><span className="avatar">{task.assignee.charAt(0).toUpperCase()}</span>{task.assignee}</span>}{task.deadline && <span><Clock3 size={12} />{task.deadline}</span>}{!task.assignee && !task.deadline && <span className="not-specified">Ответственный и срок не указаны</span>}</div></div></div>)}</div> : <div className="no-tasks"><Check size={16} /><span>На встрече конкретные задачи не обсуждались.</span></div>}
              </div>
              <button className="copy-button" onClick={copyResult}><CheckCheck size={15} /> {copied ? 'Скопировано' : 'Скопировать результат'}</button>
            </div>}
          </div>
        </section>

        <section className="how-section" id="how"><div className="section-kicker">ПРОСТО И ПОНЯТНО</div><h2>От разговора к действиям<br /><span>в три шага</span></h2><div className="steps-grid"><article className="step-card"><span className="step-number">01</span><div className="step-icon lilac"><FileText size={20} /></div><h3>Добавьте текст</h3><p>Вставьте расшифровку встречи целиком — контекст важен.</p></article><article className="step-card"><span className="step-number">02</span><div className="step-icon mint"><Sparkles size={20} /></div><h3>Запустите анализ</h3><p>ИИ найдёт ключевые решения, договорённости и поручения.</p></article><article className="step-card"><span className="step-number">03</span><div className="step-icon peach"><CheckCheck size={20} /></div><h3>Действуйте по плану</h3><p>Получите структурированный итог и список следующих шагов.</p></article></div></section>
      </main>
      <footer><a className="brand footer-brand" href="#top"><span className="brand-mark"><Layers3 size={16} /></span><span>итоги<span className="brand-dot">.</span></span></a><span>Порядок в мыслях. Ясность в действиях.</span><span>© 2026 Итоги</span></footer>
    </div>
  );
}
