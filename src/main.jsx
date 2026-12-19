import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AlignLeft, Archive, ArrowUpRight, BarChart3, BookOpen, Check, ChevronDown,
  ChevronRight, CircleHelp, Copy, Download, FileText, FolderOpen, Gauge,
  History, LayoutTemplate, Lightbulb, Menu, MessageSquare, Moon, MoreHorizontal,
  PanelRight, PenLine, Plus, Search, Send, Settings, Sparkles, Sun, Target,
  Trash2, WandSparkles, X, Zap
} from 'lucide-react';
import './styles.css';

const starterText = `Каждый сильный текст начинается с идеи, но одной идеи недостаточно. Важно донести её до читателя простым языком, удержать внимание и привести к действию.

TextCraft помогает превратить черновик в ясный и убедительный текст. Вы пишете, а помощник бережно редактирует формулировки, находит повторы и предлагает новые направления.`;

const initialProjects = [
  { id: 1, title: 'Лендинг TextCraft AI', type: 'Лендинг', updated: 'Сегодня, 14:32', words: 86, active: true },
  { id: 2, title: 'Пост о новой коллекции', type: 'Соцсети', updated: 'Вчера, 18:05', words: 132 },
  { id: 3, title: 'Письмо для клиентов', type: 'Email', updated: '12 мая, 09:14', words: 248 },
  { id: 4, title: 'Гайд по tone of voice', type: 'Статья', updated: '10 мая, 16:40', words: 512 }
];

const actions = [
  ['Исправить ошибки', 'check'], ['Улучшить стиль', 'spark'], ['Сделать короче', 'short'],
  ['Сделать подробнее', 'long'], ['Упростить текст', 'simple'], ['Сделать убедительнее', 'convince'],
  ['Добавить эмоций', 'emotion'], ['Убрать повторы', 'repeat'], ['Улучшить структуру', 'structure'],
  ['Адаптировать под SEO', 'seo'], ['Деловой стиль', 'business'], ['Дружелюбный стиль', 'friendly'],
  ['Продающий стиль', 'sales']
];

function App() {
  const [projects, setProjects] = useState(initialProjects);
  const [activeProject, setActiveProject] = useState(initialProjects[0]);
  const [text, setText] = useState(starterText);
  const [saved, setSaved] = useState(true);
  const [dark, setDark] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNav, setActiveNav] = useState('Рабочее пространство');
  const [tone, setTone] = useState('Экспертная');
  const [audience, setAudience] = useState('Широкая аудитория');
  const [creativity, setCreativity] = useState('Средний');
  const [showResult, setShowResult] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [assistantPrompt, setAssistantPrompt] = useState('');
  const [assistantAnswer, setAssistantAnswer] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [articleMode, setArticleMode] = useState('replace');
  const editorRef = useRef(null);
  const [search, setSearch] = useState('');
  const [showNewProject, setShowNewProject] = useState(false);
  const [toast, setToast] = useState('');

  const metrics = useMemo(() => analyze(text), [text]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2400);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = (message) => setToast(message);

  const save = () => {
    setSaved(true);
    setProjects((items) => items.map((item) => item.id === activeProject.id ? { ...item, words: metrics.words, updated: 'Только что' } : item));
    notify('Черновик сохранён');
  };

  const processText = (action) => {
    const selected = editorRef.current?.value?.slice(editorRef.current.selectionStart, editorRef.current.selectionEnd) || '';
    const source = selected.trim() || text;
    setProcessing(true);
    setTimeout(() => {
      const edited = editText(source, action);
      setResult({ action, edited, source, hasSelection: Boolean(selected.trim()), changes: changesFor(action), options: makeOptions(edited) });
      setShowResult(true);
      setProcessing(false);
    }, 750);
  };

  const applyResult = () => {
    if (!result) return;
    if (result.hasSelection && editorRef.current) {
      const start = editorRef.current.selectionStart;
      const end = editorRef.current.selectionEnd;
      setText(`${text.slice(0, start)}${result.edited}${text.slice(end)}`);
    } else setText(result.edited);
    setSaved(false);
    setShowResult(false);
    notify('Изменения применены');
  };

  const copyText = async (value = text) => {
    try { await navigator.clipboard.writeText(value); } catch { /* clipboard can be unavailable in preview */ }
    notify('Текст скопирован');
  };

  const askAssistant = () => {
    if (!assistantPrompt.trim()) return;
    setAssistantAnswer({ loading: true });
    setTimeout(() => setAssistantAnswer({
      loading: false,
      title: 'Готовая статья',
      intro: `Статья создана по запросу «${assistantPrompt.trim()}» в ${tone.toLowerCase()} тональности для аудитории «${audience.toLowerCase()}».`,
      article: createArticle(assistantPrompt.trim(), tone, audience),
    }), 650);
  };

  const insertArticle = () => {
    if (!assistantAnswer?.article) return;
    setText(articleMode === 'replace' ? assistantAnswer.article : `${text.trim()}\n\n${assistantAnswer.article}`);
    setSaved(false); notify(articleMode === 'replace' ? 'Статья загружена в редактор' : 'Статья добавлена в конец текста');
  };

  const exportText = (format) => {
    const safeTitle = activeProject.title.replace(/[^a-zа-я0-9]+/gi, '-').replace(/^-|-$/g, '') || 'textcraft-article';
    const content = format === 'html' ? `<!doctype html><html lang="ru"><meta charset="utf-8"><title>${activeProject.title}</title><body><h1>${activeProject.title}</h1><p>${text.replace(/\n/g, '</p><p>')}</p></body></html>` : text;
    const blob = new Blob([content], { type: format === 'html' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `${safeTitle}.${format === 'html' ? 'html' : 'txt'}`; link.click(); URL.revokeObjectURL(url);
    setExportOpen(false); notify(`Экспортировано в ${format.toUpperCase()}`);
  };

  const runToolbar = (command) => {
    const area = editorRef.current; if (!area) return;
    const start = area.selectionStart; const end = area.selectionEnd; const selected = text.slice(start, end);
    if (!selected) { notify('Выделите фрагмент текста в редакторе'); return; }
    const value = command === 'bold' ? `**${selected}**` : command === 'italic' ? `_${selected}_` : command === 'h1' ? `# ${selected}` : `## ${selected}`;
    setText(`${text.slice(0, start)}${value}${text.slice(end)}`); setSaved(false); notify('Форматирование применено');
  };

  const newProject = (title) => {
    const project = { id: Date.now(), title: title || 'Новый проект', type: 'Черновик', updated: 'Только что', words: 0 };
    setProjects((items) => [project, ...items]);
    setActiveProject(project);
    setText('');
    setShowNewProject(false);
    notify('Новый проект создан');
  };

  const filteredProjects = projects.filter((project) => project.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className={dark ? 'app dark' : 'app'}>
      <aside className={`sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
        <div className="brand"><div className="brand-mark"><Sparkles size={18} /></div><span>TextCraft <b>AI</b></span></div>
        <button className="new-project" onClick={() => setShowNewProject(true)}><Plus size={17} /> <span>Новый проект</span></button>
        <nav className="main-nav">
          {[[PenLine, 'Рабочее пространство'], [FolderOpen, 'Мои проекты'], [LayoutTemplate, 'Шаблоны'], [History, 'История']].map(([Icon, name]) => (
            <button key={name} className={activeNav === name ? 'nav-item active' : 'nav-item'} onClick={() => setActiveNav(name)}><Icon size={18} /><span>{name}</span>{name === 'История' && <em>3</em>}</button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item" onClick={() => setActiveNav('Настройки')}><Settings size={18} /><span>Настройки</span></button>
          <button className="nav-item help" onClick={() => notify('Справка уже в пути')}><CircleHelp size={18} /><span>Помощь и поддержка</span></button>
          <button className="user-card" onClick={() => setProfileOpen(true)}><div className="avatar">АК</div><div><strong>Анна Крылова</strong><small>Pro аккаунт</small></div><MoreHorizontal size={17} /></button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={20} /></button>
          <div className="breadcrumb"><span>Рабочее пространство</span><ChevronRight size={15} /><strong>{activeProject.title}</strong></div>
          <div className="top-actions"><span className={saved ? 'saved' : 'unsaved'}><span className="save-dot"></span>{saved ? 'Сохранено' : 'Есть несохранённые изменения'}</span><button className="icon-button" onClick={() => setDark(!dark)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button><div className="export-wrap"><button className="export-button" onClick={() => setExportOpen(!exportOpen)}><Download size={16} /> Экспорт <ChevronDown size={14} /></button>{exportOpen && <div className="export-menu"><button onClick={() => exportText('txt')}>Скачать TXT</button><button onClick={() => exportText('html')}>Скачать HTML</button></div>}</div><button className="profile-button" onClick={() => setProfileOpen(true)}><span className="avatar">АК</span><ChevronDown size={13}/></button></div>
        </header>

        <div className="content">
          <section className="workspace">
            <div className="heading-row"><div><div className="eyebrow"><span className="live-dot"></span> Черновик в работе</div><h1>{activeProject.title}</h1><p className="subtitle">Соберите мысль. Отшлифуйте текст. Выпустите сильную историю.</p></div><button className="more-button"><MoreHorizontal size={20} /></button></div>
            <div className="editor-card">
              <div className="editor-toolbar"><div className="toolbar-left"><button className="format-button" onClick={() => notify('Выделите текст и выберите форматирование')}>Aa <ChevronDown size={13} /></button><button className="toolbar-button" onClick={() => notify('Выравнивание доступно в экспортированном HTML')}><AlignLeft size={16} /></button><button className="toolbar-button" onClick={() => runToolbar('bold')}><b>B</b></button><button className="toolbar-button" onClick={() => runToolbar('italic')}><i>I</i></button><span className="toolbar-divider"></span><button className="toolbar-button" onClick={() => runToolbar('h1')}>H1</button><button className="toolbar-button" onClick={() => runToolbar('h2')}>H2</button><button className="toolbar-button" onClick={() => processText('Улучшить структуру')}><Target size={16} /></button></div><div className="toolbar-right"><span>{metrics.words} слов</span><button className="toolbar-button" onClick={() => copyText()}><Copy size={16} /></button><button className="toolbar-button" onClick={save}><Check size={16} /></button></div></div>
              <textarea ref={editorRef} value={text} onChange={(event) => { setText(event.target.value); setSaved(false); }} placeholder="Начните писать или вставьте текст здесь..." spellCheck="false" />
              <div className="editor-footer"><span><FileText size={14} /> {metrics.chars} символов</span><span><Gauge size={14} /> {metrics.readingTime} мин чтения</span><span className="footer-hint">⌘ + Enter — запустить редактуру</span></div>
            </div>

            <div className="section-title"><div><h2>Быстрая редактура</h2><p>Выберите действие — AI предложит улучшения с объяснениями.</p></div><button className="text-link" onClick={() => notify('Показаны все инструменты')}>Все инструменты <ArrowUpRight size={15} /></button></div>
            <div className="action-grid">{actions.map(([label, key]) => <button key={key} className="action-chip" onClick={() => processText(label)}><span className={`action-icon icon-${key}`}><ActionIcon type={key} /></span>{label}</button>)}</div>

            <div className="analysis-section"><div className="section-title"><div><h2>Анализ текста</h2><p>Короткий бриф перед публикацией.</p></div><span className="analysis-status"><span className="live-dot"></span> Обновлено сейчас</span></div><div className="metrics-grid"><Metric label="Читаемость" value={metrics.readability} note="Легко читать" color="green"/><Metric label="Тональность" value={tone} note="Уверенная" color="purple"/><Metric label="Повторы" value={`${metrics.repeats}%`} note="Ниже среднего" color="orange"/><Metric label="SEO-потенциал" value="78 / 100" note="Есть возможности" color="blue"/></div></div>
          </section>

          <aside className="right-panel">
            <div className="assistant-header"><div className="assistant-title"><div className="assistant-icon"><WandSparkles size={17} /></div><div><h2>Креативный помощник</h2><p>Ваш второй взгляд</p></div></div><button className="icon-button"><MoreHorizontal size={18} /></button></div>
            <div className="assistant-card"><div className="assistant-card-top"><span className="sparkle-small"><Sparkles size={13} /></span><span>Подсказка дня</span></div><p>Сильный текст начинается с ясной мысли. Попробуйте сформулировать её в одном предложении.</p><button className="link-button" onClick={() => setAssistantPrompt('Сформулируй главную мысль текста')}>Попробовать</button></div>
            <div className="assistant-form"><label>Какую статью создать?</label><textarea value={assistantPrompt} onChange={(event) => setAssistantPrompt(event.target.value)} placeholder="Например: статья на 800 слов о продвижении малого бизнеса" onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') askAssistant(); }} /><button className="ask-button" onClick={askAssistant}><Sparkles size={16} /> Создать готовую статью <span>⌘ ↵</span></button></div>
            {assistantAnswer && <div className="assistant-answer">{assistantAnswer.loading ? <div className="loading-row"><span className="spinner"></span> Пишу статью...</div> : <><div className="answer-label"><Sparkles size={14} /> {assistantAnswer.title}</div><p className="answer-intro">{assistantAnswer.intro}</p><div className="article-preview">{assistantAnswer.article}</div><div className="article-actions"><select value={articleMode} onChange={(event) => setArticleMode(event.target.value)}><option value="replace">Заменить текст</option><option value="append">Добавить в конец</option></select><button onClick={insertArticle}><Check size={14}/> Вставить в редактор</button></div></> }</div>}
            <div className="settings-panel"><div className="panel-heading"><h3>Настройки текста</h3><button className="reset-link" onClick={() => { setTone('Экспертная'); setAudience('Широкая аудитория'); setCreativity('Средний'); }}>Сбросить</button></div><Select label="Тональность" value={tone} setValue={setTone} options={['Экспертная', 'Деловая', 'Дружелюбная', 'Продающая', 'Эмоциональная', 'Премиальная']}/><Select label="Целевая аудитория" value={audience} setValue={setAudience} options={['Широкая аудитория', 'Начинающие', 'Специалисты', 'Предприниматели', 'Клиенты']}/><div className="setting-row"><div><label>Креативность</label><small>Насколько смело экспериментировать</small></div><div className="segmented">{['Низкий', 'Средний', 'Высокий'].map((value) => <button key={value} className={creativity === value ? 'selected' : ''} onClick={() => setCreativity(value)}>{value}</button>)}</div></div><div className="keywords"><label>SEO-ключевые слова</label><div className="keyword-box"><span>копирайтинг</span><span>тексты</span><button>+</button></div></div></div>
            <div className="tip-card"><div className="tip-icon"><Lightbulb size={17} /></div><div><strong>Небольшой совет</strong><p>Добавьте контекст о бренде — помощник точнее поймёт ваш tone of voice.</p></div><button><X size={15} /></button></div>
          </aside>
        </div>
      </main>

      {showResult && result && <div className="modal-backdrop" onClick={() => setShowResult(false)}><div className="result-modal" onClick={(event) => event.stopPropagation()}><div className="modal-header"><div><span className="modal-eyebrow"><Sparkles size={13} /> AI-РЕДАКТУРА</span><h2>{result.action}</h2></div><button className="icon-button" onClick={() => setShowResult(false)}><X size={19} /></button></div><div className="compare"><div><span className="compare-label">Текущий текст</span><p>{text}</p></div><div className="compare-arrow"><ArrowUpRight size={18} /></div><div className="edited"><span className="compare-label">Предложение AI</span><p>{result.edited}</p></div></div><div className="changes"><strong>Что изменилось</strong><ul>{result.changes.map((change) => <li key={change}><Check size={14} /> {change}</li>)}</ul></div><div className="alternatives"><strong>Ещё варианты</strong><div>{result.options.map((option, index) => <button key={option} onClick={() => setResult({ ...result, edited: option })}>Вариант {index + 1}</button>)}</div></div><div className="modal-actions"><button className="secondary-button" onClick={() => copyText(result.edited)}><Copy size={16} /> Скопировать</button><button className="primary-button" onClick={applyResult}><Check size={16} /> Применить изменения</button></div></div></div>}
      {processing && <div className="processing"><span className="spinner"></span> Анализируем текст…</div>}
      {showNewProject && <NewProjectModal onClose={() => setShowNewProject(false)} onCreate={newProject} />}
      {profileOpen && <div className="modal-backdrop" onClick={() => setProfileOpen(false)}><div className="small-modal profile-modal" onClick={(event) => event.stopPropagation()}><div className="modal-header"><div><span className="modal-eyebrow"><Settings size={13}/> ПРОФИЛЬ</span><h2>Анна Крылова</h2></div><button className="icon-button" onClick={() => setProfileOpen(false)}><X size={19}/></button></div><div className="profile-info"><div className="profile-avatar">АК</div><div><strong>Pro аккаунт</strong><p>Копирайтер и редактор</p></div></div><button className="primary-button full" onClick={() => { setProfileOpen(false); notify('Настройки профиля сохранены'); }}>Готово</button></div></div>}
      {toast && <div className="toast"><Check size={16} /> {toast}</div>}
    </div>
  );
}

function ActionIcon({ type }) {
  if (type === 'check') return <Check size={15}/>;
  if (type === 'spark' || type === 'emotion') return <Sparkles size={15}/>;
  if (type === 'seo') return <Target size={15}/>;
  if (type === 'structure') return <AlignLeft size={15}/>;
  if (type === 'repeat') return <History size={15}/>;
  return <WandSparkles size={15}/>;
}

function Metric({ label, value, note, color }) { return <div className="metric"><div className="metric-head"><span>{label}</span><span className={`metric-dot ${color}`}></span></div><strong>{value}</strong><small>{note}</small></div>; }
function Select({ label, value, setValue, options }) { return <div className="select-row"><label>{label}</label><div className="select-wrap"><select value={value} onChange={(event) => setValue(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select><ChevronDown size={15}/></div></div>; }
function NewProjectModal({ onClose, onCreate }) { const [title, setTitle] = useState(''); return <div className="modal-backdrop" onClick={onClose}><div className="small-modal" onClick={(event) => event.stopPropagation()}><div className="modal-header"><div><span className="modal-eyebrow"><Plus size={13}/> НОВЫЙ ПРОЕКТ</span><h2>Начните новую идею</h2></div><button className="icon-button" onClick={onClose}><X size={19}/></button></div><label className="modal-label">Название проекта</label><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Например: Кампания для летнего запуска" onKeyDown={(event) => event.key === 'Enter' && onCreate(title)}/><button className="primary-button full" onClick={() => onCreate(title)}>Создать проект <ArrowUpRight size={16}/></button></div></div>; }

function analyze(value) { const words = value.trim() ? value.trim().split(/\s+/).length : 0; const chars = value.length; const sentences = value.split(/[.!?]+/).filter((part) => part.trim()).length; return { words, chars, sentences, readingTime: Math.max(1, Math.ceil(words / 180)), readability: words > 90 ? 'Хорошо' : 'Отлично', repeats: words ? Math.min(7, Math.round((value.match(/и\b/gi) || []).length / words * 100)) : 0 }; }
function editText(value, action) { if (!value.trim()) return 'Напишите черновик, и я предложу редактуру для него.'; if (action.includes('короче')) return value.replace(/, но одной идеи недостаточно\./, '.').replace(/Важно донести её до читателя простым языком, удержать внимание и привести к действию\./, 'Донесите её простым языком и приведите читателя к действию.'); if (action.includes('ошибки')) return value.replace(/AI-помощника/g, 'AI-помощника').replace(/текст\./g, 'текст.'); if (action.includes('Делов')) return value.replace('Каждый сильный текст начинается с идеи', 'Сильный текст начинается с идеи').replace('Важно донести её до читателя', 'Ключевая задача — донести её до читателя'); if (action.includes('Друж')) return value.replace('Каждый сильный текст начинается', 'Хороший текст всегда начинается'); if (action.includes('Продающ')) return value.replace('TextCraft помогает превратить черновик в ясный и убедительный текст.', 'TextCraft превращает черновик в ясный текст, который помогает вам быстрее прийти к результату.'); return value.replace('Каждый сильный текст начинается', 'Хороший текст начинается'); }
function changesFor(action) { return [`Настроена подача: ${action.toLowerCase()}`, 'Убраны лишние слова и усилена логика фраз', 'Сохранены исходный смысл и ключевая идея']; }
function makeOptions(value) { return [value.replace('Каждый', 'Любой'), value.replace('сильный', 'убедительный'), value.replace('Важно донести', 'Главное — донести')]; }
function createArticle(request, tone, audience) {
  const topic = request.replace(/^(напиши|создай|сделай|статья|текст)\s*/i, '').replace(/[.!?]+$/, '') || 'развитии бизнеса';
  return `# ${capitalize(topic)}\n\n## Почему эта тема важна\n\nСегодня внимание читателя стало главным ресурсом. Люди быстро оценивают текст и остаются только там, где видят ясную пользу, живой язык и понятный ответ на свой вопрос. Поэтому качественная статья должна не просто сообщать информацию, а помогать принять решение.\n\n## Что нужно знать читателю\n\nНачните с главной мысли и объясните её простыми словами. Сложные термины заменяйте конкретными примерами, а общие обещания подтверждайте понятными аргументами. Такой подход делает материал полезным для аудитории «${audience.toLowerCase()}» и помогает сохранить доверие.\n\nХорошая структура ведёт читателя шаг за шагом: сначала обозначьте проблему, затем покажите возможное решение, разберите его преимущества и завершите практическими действиями. Каждая часть должна отвечать на вопрос, который естественно появляется после предыдущего абзаца.\n\n## Практический план\n\n1. Определите цель материала и одно ключевое сообщение.\n2. Соберите факты, примеры и возражения аудитории.\n3. Напишите черновик без попытки сразу сделать его идеальным.\n4. Уберите повторы, канцелярит и лишние слова.\n5. Проверьте заголовок, вступление и призыв к действию.\n\n## Итог\n\nТекст о теме «${topic}» работает лучше, когда в нём соединяются ясная структура, конкретная польза и человеческая подача. Сохраните эту логику, адаптируйте примеры под свой бренд и дайте читателю следующий шаг, который он сможет сделать уже сегодня.\n\n**Вывод:** сильная статья не перегружает информацией. Она помогает читателю понять главное и уверенно перейти к действию.`;
}
function capitalize(value) { return value.charAt(0).toUpperCase() + value.slice(1); }

createRoot(document.getElementById('root')).render(<App />);
