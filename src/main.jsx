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
  const persisted = (() => { try { return JSON.parse(localStorage.getItem('textcraft-state') || '{}'); } catch { return {}; } })();
  const [projects, setProjects] = useState(persisted.projects || initialProjects);
  const [activeProject, setActiveProject] = useState(persisted.activeProject || initialProjects[0]);
  const [text, setText] = useState(persisted.text ?? starterText);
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
  const [assistantMode, setAssistantMode] = useState('article');
  const [history, setHistory] = useState(persisted.history || []);
  const [profile, setProfile] = useState(persisted.profile || { name: 'User', avatar: 'U', photo: '', role: 'Копирайтер' });
  const [profileName, setProfileName] = useState(profile.name);
  const [profileAvatar, setProfileAvatar] = useState(profile.avatar);
  const [profilePhoto, setProfilePhoto] = useState(profile.photo || '');
  const [showNavPage, setShowNavPage] = useState(false);
  const [apiKeyModal, setApiKeyModal] = useState(false);
  const [apiKeyValue, setApiKeyValue] = useState('');
  const [hasApiKey, setHasApiKey] = useState(false);
  const [keywordInput, setKeywordInput] = useState('');
  const [keywords, setKeywords] = useState(['копирайтинг', 'тексты']);
  const editorRef = useRef(null);
  const [search, setSearch] = useState('');
  const [showNewProject, setShowNewProject] = useState(false);
  const [toast, setToast] = useState('');

  const metrics = useMemo(() => analyze(text), [text]);

  useEffect(() => {
    try { localStorage.setItem('textcraft-state', JSON.stringify({ projects, activeProject, text, history, profile })); } catch { /* local storage might be disabled */ }
  }, [projects, activeProject, text, history, profile]);

  useEffect(() => {
    setProjects((items) => items.map((item) => item.id === activeProject.id ? { ...item, text, words: analyze(text).words } : item));
  }, [text, activeProject.id]);

  useEffect(() => { window.textcraft?.getApiKey?.().then((key) => setHasApiKey(Boolean(key))).catch(() => {}); }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2400);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = (message) => setToast(message);

  const save = () => {
    setSaved(true);
    setProjects((items) => items.map((item) => item.id === activeProject.id ? { ...item, text, words: metrics.words, updated: 'Только что' } : item));
    setHistory((items) => [{ id: Date.now(), title: activeProject.title, text, action: 'Сохранена версия', time: new Date().toLocaleString('ru-RU') }, ...items].slice(0, 100));
    notify('Черновик сохранён');
  };

  const processText = (action) => {
    const selected = editorRef.current?.value?.slice(editorRef.current.selectionStart, editorRef.current.selectionEnd) || '';
    const source = selected.trim() || text;
    if (!source.trim()) { setProcessing(false); notify('Сначала добавьте текст в редактор'); return; }
    if (!window.textcraft?.generate || !hasApiKey) { setApiKeyModal(true); notify('Подключите Tooken API, чтобы редактировать текст нейросетью'); return; }
    setProcessing(true);
    window.textcraft.generate({ mode: 'edit', prompt: action, tone, audience, keywords, text: source }).then((response) => {
      if (response.error) { notify(response.error); return; }
      setResult({ action, edited: response.content, source, hasSelection: Boolean(selected.trim()), changes: ['Текст переработан нейросетью с сохранением смысла', `Учтены тональность «${tone}» и выбранная аудитория`, 'Проверьте факты и примите результат, чтобы применить его'], options: [] });
      setShowResult(true);
    }).catch((error) => notify(error.message || 'Ошибка AI-редактирования')).finally(() => setProcessing(false));
  };

  const applyResult = () => {
    if (!result) return;
    setHistory((items) => [{ id: Date.now(), title: activeProject.title, text, action: `До редакции: ${result.action}`, time: new Date().toLocaleString('ru-RU') }, ...items].slice(0, 100));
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
    if (!window.textcraft?.generate || !hasApiKey) { setApiKeyModal(true); setAssistantAnswer({ loading: false, error: 'Сначала подключите Tooken API в настройках. После этого помощник будет генерировать готовую статью нейросетью.' }); return; }
    setAssistantAnswer({ loading: true });
    window.textcraft.generate({ mode: assistantMode, prompt: assistantPrompt.trim(), tone, audience, keywords, text }).then((response) => {
      if (response.error) setAssistantAnswer({ loading: false, error: response.error });
      else setAssistantAnswer({ loading: false, title: assistantMode === 'article' ? 'Готовая статья' : 'Подсказки редактора', intro: 'Результат создан нейросетью. Его можно отредактировать здесь и вставить в редактор.', article: response.content });
    }).catch((error) => setAssistantAnswer({ loading: false, error: error.message || 'Ошибка AI-запроса' }));
  };

  const insertArticle = () => {
    if (!assistantAnswer?.article) return;
    setHistory((items) => [{ id: Date.now(), title: activeProject.title, text, action: 'Перед вставкой текста', time: new Date().toLocaleString('ru-RU') }, ...items].slice(0, 100));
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
    const project = { id: Date.now(), title: title || 'Новый проект', type: 'Черновик', updated: 'Только что', words: 0, text: '' };
    setProjects((items) => [project, ...items]);
    setActiveProject(project);
    setText('');
    setShowNewProject(false);
    notify('Новый проект создан');
  };

  const selectProject = (project) => {
    setProjects((items) => items.map((item) => item.id === activeProject.id ? { ...item, text } : item));
    setActiveProject(project); setText(project.text ?? (project.id === initialProjects[0].id ? starterText : '')); setActiveNav('Рабочее пространство'); setShowNavPage(false);
  };
  const restoreHistory = (item) => { setText(item.text); setSaved(false); setShowNavPage(false); setActiveNav('Рабочее пространство'); notify('Версия восстановлена в редактор'); };
  const saveProfile = () => { const next = { ...profile, name: profileName.trim() || 'User', avatar: profileAvatar || 'U', photo: profilePhoto }; setProfile(next); setProfileOpen(false); notify('Профиль обновлён'); };
  const openProfile = () => { setProfileName(profile.name); setProfileAvatar(profile.avatar); setProfilePhoto(profile.photo || ''); setProfileOpen(true); };
  const addKeyword = () => { const value = keywordInput.trim(); if (value && !keywords.includes(value)) setKeywords([...keywords, value]); setKeywordInput(''); };
  const saveApiKey = async () => { try { await window.textcraft?.setApiKey?.(apiKeyValue.trim()); setHasApiKey(Boolean(apiKeyValue.trim())); setApiKeyValue(''); setApiKeyModal(false); notify('API-ключ сохранён в настройках приложения'); } catch { notify('Не удалось сохранить API-ключ'); } };

  useEffect(() => {
    const handleKeys = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); save(); }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'enter' && document.activeElement === editorRef.current) { event.preventDefault(); processText('Улучшить стиль'); }
    };
    window.addEventListener('keydown', handleKeys);
    return () => window.removeEventListener('keydown', handleKeys);
  });

  const filteredProjects = projects.filter((project) => project.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className={dark ? 'app dark' : 'app'}>
      <aside className={`sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
        <div className="brand"><div className="brand-mark"><Sparkles size={18} /></div><span>TextCraft <b>AI</b></span></div>
        <button className="new-project" onClick={() => setShowNewProject(true)}><Plus size={17} /> <span>Новый проект</span></button>
        <nav className="main-nav">
          {[[PenLine, 'Рабочее пространство'], [FolderOpen, 'Мои проекты'], [LayoutTemplate, 'Шаблоны'], [History, 'История']].map(([Icon, name]) => (
            <button key={name} className={activeNav === name ? 'nav-item active' : 'nav-item'} onClick={() => { setActiveNav(name); setShowNavPage(name !== 'Рабочее пространство'); }}><Icon size={18} /><span>{name}</span>{name === 'История' && history.length > 0 && <em>{history.length}</em>}</button>
          ))}
        </nav>
        <div className="sidebar-bottom">
      <button className={activeNav === 'Настройки' ? 'nav-item active' : 'nav-item'} onClick={() => { setActiveNav('Настройки'); setShowNavPage(true); }}><Settings size={18} /><span>Настройки</span></button>
          <button className="nav-item help" onClick={() => notify('Справка уже в пути')}><CircleHelp size={18} /><span>Помощь и поддержка</span></button>
          <button className="user-card" onClick={openProfile}><Avatar profile={profile} /><div><strong>{profile.name}</strong><small>{profile.role}</small></div><MoreHorizontal size={17} /></button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={20} /></button>
          <div className="breadcrumb"><span>{activeNav}</span><ChevronRight size={15} /><strong>{activeProject.title}</strong></div>
          <div className="top-actions"><span className={saved ? 'saved' : 'unsaved'}><span className="save-dot"></span>{saved ? 'Сохранено' : 'Есть несохранённые изменения'}</span><button className="icon-button" onClick={() => setDark(!dark)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button><div className="export-wrap"><button className="export-button" onClick={() => setExportOpen(!exportOpen)}><Download size={16} /> Экспорт <ChevronDown size={14} /></button>{exportOpen && <div className="export-menu"><button onClick={() => exportText('txt')}>Скачать TXT</button><button onClick={() => exportText('html')}>Скачать HTML</button></div>}</div><button className="profile-button" onClick={openProfile}><Avatar profile={profile} /><ChevronDown size={13}/></button></div>
        </header>

        {showNavPage ? <NavPage page={activeNav} projects={filteredProjects} history={history} search={search} setSearch={setSearch} onProject={selectProject} onRestore={restoreHistory} onNew={() => setShowNewProject(true)} onTemplate={(template) => { setText(template.text); setActiveProject({ ...activeProject, title: template.title }); setSaved(false); setActiveNav('Рабочее пространство'); setShowNavPage(false); notify('Шаблон открыт в редакторе'); }} onSettings={(value) => setDark(value)} onApiKey={() => setApiKeyModal(true)} hasApiKey={hasApiKey} dark={dark} /> : <div className="content">
          <section className="workspace">
            <div className="heading-row"><div><div className="eyebrow"><span className="live-dot"></span> Черновик в работе</div><h1>{activeProject.title}</h1><p className="subtitle">Соберите мысль. Отшлифуйте текст. Выпустите сильную историю.</p></div><button className="more-button"><MoreHorizontal size={20} /></button></div>
            <div className="editor-card">
              <div className="editor-toolbar"><div className="toolbar-left"><button className="format-button" onClick={() => notify('Выделите текст и выберите форматирование')}>Aa <ChevronDown size={13} /></button><button className="toolbar-button" onClick={() => notify('Выравнивание доступно в экспортированном HTML')}><AlignLeft size={16} /></button><button className="toolbar-button" onClick={() => runToolbar('bold')}><b>B</b></button><button className="toolbar-button" onClick={() => runToolbar('italic')}><i>I</i></button><span className="toolbar-divider"></span><button className="toolbar-button" onClick={() => runToolbar('h1')}>H1</button><button className="toolbar-button" onClick={() => runToolbar('h2')}>H2</button><button className="toolbar-button" onClick={() => processText('Улучшить структуру')}><Target size={16} /></button></div><div className="toolbar-right"><span>{metrics.words} слов</span><button className="toolbar-button" onClick={() => copyText()}><Copy size={16} /></button><button className="toolbar-button" onClick={save}><Check size={16} /></button></div></div>
              <textarea ref={editorRef} value={text} onChange={(event) => { setText(event.target.value); setSaved(false); }} onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') processText('Улучшить стиль'); }} placeholder="Начните писать или вставьте текст здесь..." spellCheck="false" />
              <div className="editor-footer"><span><FileText size={14} /> {metrics.chars} символов</span><span><Gauge size={14} /> {metrics.readingTime} мин чтения</span><span className="footer-hint">Ctrl + Enter — запустить AI-редактуру</span></div>
            </div>

            <div className="section-title"><div><h2>Быстрая редактура</h2><p>Выберите действие — AI предложит улучшения с объяснениями.</p></div><button className="text-link" onClick={() => notify('Показаны все инструменты')}>Все инструменты <ArrowUpRight size={15} /></button></div>
            <div className="action-grid">{actions.map(([label, key]) => <button key={key} className="action-chip" onClick={() => processText(label)}><span className={`action-icon icon-${key}`}><ActionIcon type={key} /></span>{label}</button>)}</div>

            <div className="analysis-section"><div className="section-title"><div><h2>Анализ текста</h2><p>Короткий бриф перед публикацией.</p></div><span className="analysis-status"><span className="live-dot"></span> Обновлено сейчас</span></div><div className="metrics-grid"><Metric label="Читаемость" value={metrics.readability} note="Легко читать" color="green"/><Metric label="Тональность" value={tone} note="Уверенная" color="purple"/><Metric label="Повторы" value={`${metrics.repeats}%`} note="Ниже среднего" color="orange"/><Metric label="SEO-потенциал" value="78 / 100" note="Есть возможности" color="blue"/></div></div>
          </section>

          <aside className="right-panel">
            <div className="assistant-header"><div className="assistant-title"><div className="assistant-icon"><WandSparkles size={17} /></div><div><h2>Креативный помощник</h2><p>Ваш второй взгляд</p></div></div><button className="icon-button"><MoreHorizontal size={18} /></button></div>
            <div className="assistant-card"><div className="assistant-card-top"><span className="sparkle-small"><Sparkles size={13} /></span><span>Подсказка дня</span></div><p>Сильный текст начинается с ясной мысли. Попробуйте сформулировать её в одном предложении.</p><button className="link-button" onClick={() => setAssistantPrompt('Сформулируй главную мысль текста')}>Попробовать</button></div>
            <div className="assistant-mode"><button className={assistantMode === 'article' ? 'selected' : ''} onClick={() => { setAssistantMode('article'); setAssistantAnswer(null); }}>Готовая статья</button><button className={assistantMode === 'tips' ? 'selected' : ''} onClick={() => { setAssistantMode('tips'); setAssistantAnswer(null); }}>Подсказки</button></div>
            <div className="assistant-form"><label>{assistantMode === 'article' ? 'Тема и требования к статье' : 'Что нужно разобрать?'}</label><textarea value={assistantPrompt} onChange={(event) => setAssistantPrompt(event.target.value)} placeholder={assistantMode === 'article' ? 'Например: статья на 800 слов о профессиях в сфере ИИ в 2027 году. Для руководителей, с прогнозами и практическими советами.' : 'Например: проверь структуру, аргументы и тон этого текста'} onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') askAssistant(); }} /><button className="ask-button" onClick={askAssistant}><Sparkles size={16} /> {assistantMode === 'article' ? 'Написать готовую статью' : 'Подготовить подсказки'} <span>⌘ ↵</span></button></div>
            {assistantAnswer && <div className="assistant-answer">{assistantAnswer.loading ? <div className="loading-row"><span className="spinner"></span> {assistantMode === 'article' ? 'Пишу статью...' : 'Анализирую запрос...'}</div> : assistantAnswer.error ? <div className="assistant-error"><strong>Не удалось выполнить AI-запрос</strong><p>{assistantAnswer.error}</p><button onClick={() => setApiKeyModal(true)}>Настроить API-ключ</button></div> : <><div className="answer-label"><Sparkles size={14} /> {assistantAnswer.title}</div><p className="answer-intro">{assistantAnswer.intro}</p><textarea className="article-preview-edit" value={assistantAnswer.article} onChange={(event) => setAssistantAnswer({ ...assistantAnswer, article: event.target.value })} /><div className="article-actions"><select value={articleMode} onChange={(event) => setArticleMode(event.target.value)}><option value="replace">Заменить текст</option><option value="append">Добавить в конец</option></select><button onClick={insertArticle}><Check size={14}/> Вставить в редактор</button></div></> }</div>}
            <div className="settings-panel"><div className="panel-heading"><h3>Настройки текста</h3><button className="reset-link" onClick={() => { setTone('Экспертная'); setAudience('Широкая аудитория'); setCreativity('Средний'); }}>Сбросить</button></div><Select label="Тональность" value={tone} setValue={setTone} options={['Экспертная', 'Деловая', 'Дружелюбная', 'Продающая', 'Эмоциональная', 'Премиальная']}/><Select label="Целевая аудитория" value={audience} setValue={setAudience} options={['Широкая аудитория', 'Начинающие', 'Специалисты', 'Предприниматели', 'Клиенты']}/><div className="setting-row"><div><label>Креативность</label><small>Насколько смело экспериментировать</small></div><div className="segmented">{['Низкий', 'Средний', 'Высокий'].map((value) => <button key={value} className={creativity === value ? 'selected' : ''} onClick={() => setCreativity(value)}>{value}</button>)}</div></div><div className="keywords"><label>SEO-ключевые слова</label><div className="keyword-box">{keywords.map((keyword) => <span key={keyword} onClick={() => setKeywords(keywords.filter((item) => item !== keyword))} title="Нажмите, чтобы удалить">{keyword} ×</span>)}<input value={keywordInput} onChange={(event) => setKeywordInput(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && addKeyword()} placeholder="Добавить"/><button onClick={addKeyword}>+</button></div></div></div>
            <div className="tip-card"><div className="tip-icon"><Lightbulb size={17} /></div><div><strong>Небольшой совет</strong><p>Добавьте контекст о бренде — помощник точнее поймёт ваш tone of voice.</p></div><button><X size={15} /></button></div>
          </aside>
        </div>}
      </main>

      {showResult && result && <div className="modal-backdrop" onClick={() => setShowResult(false)}><div className="result-modal" onClick={(event) => event.stopPropagation()}><div className="modal-header"><div><span className="modal-eyebrow"><Sparkles size={13} /> AI-РЕДАКТУРА</span><h2>{result.action}</h2></div><button className="icon-button" onClick={() => setShowResult(false)}><X size={19} /></button></div><div className="compare"><div><span className="compare-label">Текущий текст</span><p>{text}</p></div><div className="compare-arrow"><ArrowUpRight size={18} /></div><div className="edited"><span className="compare-label">Предложение AI</span><p>{result.edited}</p></div></div><div className="changes"><strong>Что изменилось</strong><ul>{result.changes.map((change) => <li key={change}><Check size={14} /> {change}</li>)}</ul></div><div className="alternatives"><strong>Ещё варианты</strong><div>{result.options.map((option, index) => <button key={option} onClick={() => setResult({ ...result, edited: option })}>Вариант {index + 1}</button>)}</div></div><div className="modal-actions"><button className="secondary-button" onClick={() => copyText(result.edited)}><Copy size={16} /> Скопировать</button><button className="primary-button" onClick={applyResult}><Check size={16} /> Применить изменения</button></div></div></div>}
      {processing && <div className="processing"><span className="spinner"></span> Анализируем текст…</div>}
      {showNewProject && <NewProjectModal onClose={() => setShowNewProject(false)} onCreate={newProject} />}
      {profileOpen && <div className="modal-backdrop" onClick={() => setProfileOpen(false)}><div className="small-modal profile-modal" onClick={(event) => event.stopPropagation()}><div className="modal-header"><div><span className="modal-eyebrow"><Settings size={13}/> ПРОФИЛЬ</span><h2>Профиль пользователя</h2></div><button className="icon-button" onClick={() => setProfileOpen(false)}><X size={19}/></button></div><div className="profile-info"><Avatar profile={{ avatar: profileAvatar, photo: profilePhoto }} large/><div><strong>{profileName || 'User'}</strong><p>{profile.role}</p></div></div><label className="modal-label">Имя</label><input value={profileName} onChange={(event) => setProfileName(event.target.value)} placeholder="Ваше имя"/><label className="modal-label">Аватар (инициалы или фотография)</label><div className="avatar-edit-row"><input value={profileAvatar} maxLength={2} onChange={(event) => setProfileAvatar(event.target.value.toUpperCase())} placeholder="U"/><label className="upload-avatar">Загрузить фото<input type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; const image = new Image(); const reader = new FileReader(); reader.onload = () => { image.onload = () => { const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = Math.round(256 * image.height / image.width); canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height); setProfilePhoto(canvas.toDataURL('image/jpeg', 0.82)); }; image.src = String(reader.result); }; reader.readAsDataURL(file); }}/></label>{profilePhoto && <button className="text-link" onClick={() => setProfilePhoto('')}>Убрать фото</button>}</div><label className="modal-label">Роль</label><input value={profile.role} onChange={(event) => setProfile({ ...profile, role: event.target.value })} placeholder="Копирайтер"/><button className="primary-button full" onClick={saveProfile}>Сохранить профиль</button></div></div>}
      {apiKeyModal && <div className="modal-backdrop" onClick={() => setApiKeyModal(false)}><div className="small-modal" onClick={(event) => event.stopPropagation()}><div className="modal-header"><div><span className="modal-eyebrow"><Sparkles size={13}/> ПОДКЛЮЧЕНИЕ AI</span><h2>API-ключ Tooken</h2></div><button className="icon-button" onClick={() => setApiKeyModal(false)}><X size={19}/></button></div><p className="api-help">Ключ хранится локально в настройках Windows и используется только для запросов генерации.</p><input type="password" value={apiKeyValue} onChange={(event) => setApiKeyValue(event.target.value)} placeholder={hasApiKey ? 'Ключ уже сохранён — введите новый для замены' : 'Вставьте полный API-ключ'}/><button className="primary-button full" onClick={saveApiKey}>Сохранить ключ</button></div></div>}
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
function Avatar({ profile, large = false }) { return profile.photo ? <img className={`avatar-photo ${large ? 'large' : ''}`} src={profile.photo} alt="Аватар пользователя"/> : <div className={`avatar ${large ? 'large' : ''}`}>{profile.avatar || 'U'}</div>; }
function Select({ label, value, setValue, options }) { return <div className="select-row"><label>{label}</label><div className="select-wrap"><select value={value} onChange={(event) => setValue(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select><ChevronDown size={15}/></div></div>; }
function NewProjectModal({ onClose, onCreate }) { const [title, setTitle] = useState(''); return <div className="modal-backdrop" onClick={onClose}><div className="small-modal" onClick={(event) => event.stopPropagation()}><div className="modal-header"><div><span className="modal-eyebrow"><Plus size={13}/> НОВЫЙ ПРОЕКТ</span><h2>Начните новую идею</h2></div><button className="icon-button" onClick={onClose}><X size={19}/></button></div><label className="modal-label">Название проекта</label><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Например: Кампания для летнего запуска" onKeyDown={(event) => event.key === 'Enter' && onCreate(title)}/><button className="primary-button full" onClick={() => onCreate(title)}>Создать проект <ArrowUpRight size={16}/></button></div></div>; }

function analyze(value) { const words = value.trim() ? value.trim().split(/\s+/).length : 0; const chars = value.length; const sentences = value.split(/[.!?]+/).filter((part) => part.trim()).length; return { words, chars, sentences, readingTime: Math.max(1, Math.ceil(words / 180)), readability: words > 90 ? 'Хорошо' : 'Отлично', repeats: words ? Math.min(7, Math.round((value.match(/и\b/gi) || []).length / words * 100)) : 0 }; }
function createArticle(request, tone, audience, keywords = []) { return `# ${capitalize(request.trim().replace(/[.!?]+$/, ''))}\n\n## Введение\n\nТема «${request}» требует внимательного разбора: технологии меняются быстро, а громкие прогнозы не всегда подтверждаются практикой. В этой статье разберём ключевые тенденции, объясним их влияние на работу и посмотрим, какие навыки будут цениться. Материал подготовлен для аудитории «${audience.toLowerCase()}» в ${tone.toLowerCase()} тональности.\n\n## Как меняется работа с искусственным интеллектом\n\nК 2027 году искусственный интеллект, вероятно, станет привычной частью многих рабочих процессов. Вместо отдельных экспериментов компании будут встраивать AI в поиск информации, подготовку черновиков, анализ данных, поддержку клиентов и внутреннюю автоматизацию. Это прогноз, а скорость внедрения будет различаться по отраслям и странам.\n\nСледующий этап — переход от генерации отдельных ответов к системам, которые выполняют последовательность задач под контролем человека. Такие системы смогут собирать сведения, готовить варианты решения и передавать результат специалисту на проверку. Ответственность за важные решения останется у людей, поэтому проверка источников, безопасность данных и понимание ограничений моделей станут обязательной частью работы.\n\n## Какие профессии будут особенно востребованы\n\n**Специалисты по внедрению AI.** Они будут находить подходящие процессы, настраивать инструменты и оценивать, действительно ли автоматизация экономит время без потери качества. Здесь пригодятся знание отрасли, управление проектами и умение объяснять технические решения команде.\n\n**Инженеры машинного обучения и данных.** Компаниям потребуются специалисты, которые готовят данные, интегрируют модели, оценивают качество ответов и обеспечивают надёжную работу сервисов. Наряду с программированием важны статистика, защита информации и понимание продукта.\n\n**Эксперты по безопасности и управлению AI.** Чем шире применение моделей, тем важнее защищать данные, проверять риски, документировать решения и следить за соблюдением правил. Это направление объединяет кибербезопасность, право, аудит и техническую экспертизу.\n\n**Отраслевые специалисты, умеющие работать с AI.** В медицине, образовании, финансах, маркетинге и производстве преимущество получат не просто пользователи нейросетей, а профессионалы, которые знают свою сферу и умеют применять инструменты без ущерба качеству. Врач, преподаватель, аналитик или копирайтер с сильной предметной экспертизой останется важен именно благодаря способности проверить результат и адаптировать его к реальной задаче.\n\n**Редакторы, дизайнеры и авторы контента.** Генерация черновиков ускорит рутинную часть работы, но возрастёт ценность оригинальной идеи, фактической проверки, авторского голоса, стратегии и понимания аудитории. Умение формулировать задачу для AI будет полезно, однако само по себе не заменит редакторское мышление.\n\n**Специалисты по обучению и изменениям.** Организациям понадобятся люди, которые помогают сотрудникам осваивать новые процессы, перепроектируют рабочие инструкции и поддерживают команды во время внедрения технологий.\n\n## Навыки, которые стоит развивать\n\nВ первую очередь укрепляйте профессиональную базу: AI хорошо усиливает компетентного специалиста, но не гарантирует правильный ответ. Освойте работу с данными, критическую проверку источников, основы цифровой безопасности и ясную постановку задач. Развивайте коммуникацию, системное мышление и способность объяснять сложное простым языком.\n\nПолезно собрать небольшое портфолио: опишите задачу, выбранный инструмент, свою проверку и измеримый результат. Не публикуйте конфиденциальные данные в открытых сервисах и всегда проверяйте факты перед передачей материала клиенту или аудитории. ${keywords.length ? `Для поиска по теме органично используйте ключевые слова: ${keywords.join(', ')}.` : ''}\n\n## Вывод\n\nВ 2027 году AI, вероятнее всего, станет обычным инструментом в большем числе профессий. Спрос будет расти на инженеров, специалистов по данным, безопасности и внедрению технологий, но особенно широко пригодится сочетание AI-навыков с сильной экспертизой в конкретной области. Выиграют те, кто умеет ставить задачу, проверять результат и отвечать за его качество. Начните с одного процесса в своей работе, безопасно протестируйте инструмент и оцените, какую пользу он действительно приносит.`; }
function capitalize(value) { return value.charAt(0).toUpperCase() + value.slice(1); }
function NavPage({ page, projects, history, search, setSearch, onProject, onRestore, onNew, onTemplate, onSettings, onApiKey, hasApiKey, dark }) {
  const templates = [
    { title: 'Статья для блога', text: '# Заголовок статьи\n\n## Введение\n\nОпишите проблему читателя и объясните, почему она важна.\n\n## Основная часть\n\nДайте аргументы, примеры и практические шаги.\n\n## Вывод\n\nСформулируйте главный вывод и призыв к действию.' },
    { title: 'Пост для соцсетей', text: 'Сильный первый абзац, который останавливает внимание.\n\nРасскажите одну полезную мысль и завершите её призывом к действию.' },
    { title: 'Email-рассылка', text: 'Тема письма: ясная польза для получателя\n\nЗдравствуйте!\n\nКоротко объясните предложение, пользу и следующий шаг.' }
  ];
  return <div className="nav-page"><div className="nav-page-head"><div><div className="eyebrow"><span className="live-dot"></span> Раздел TextCraft</div><h1>{page}</h1><p className="subtitle">Инструменты копирайтера в одном рабочем пространстве.</p></div>{page === 'Мои проекты' && <button className="primary-button" onClick={onNew}><Plus size={15}/> Новый проект</button>}</div>
    {page === 'Мои проекты' && <><div className="project-search"><Search size={16}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Поиск проектов"/></div><div className="project-list">{projects.map((project) => <button className="project-row" key={project.id} onClick={() => onProject(project)}><span className="project-file"><FileText size={17}/></span><span><strong>{project.title}</strong><small>{project.type} · {project.words || 0} слов · {project.updated}</small></span><ChevronRight size={17}/></button>)}{!projects.length && <div className="empty-panel">Проектов пока нет</div>}</div></>}
    {page === 'Шаблоны' && <div className="template-list">{templates.map((template) => <div className="template-card" key={template.title}><div className="template-icon"><LayoutTemplate size={18}/></div><div><h3>{template.title}</h3><p>Готовая структура, которую можно сразу открыть в редакторе.</p><button className="text-link" onClick={() => onTemplate(template)}>Открыть шаблон <ArrowUpRight size={14}/></button></div></div>)}</div>}
    {page === 'История' && <div className="history-list">{history.length ? history.map((item) => <div className="history-row" key={item.id}><div><strong>{item.action}</strong><p>{item.title} · {item.time}</p></div><button className="secondary-button" onClick={() => onRestore(item)}>Восстановить</button></div>) : <div className="empty-panel"><History size={22}/> Здесь появятся сохранённые версии текста.</div>}</div>}
    {page === 'Настройки' && <div className="settings-page"><div className="setting-card"><h3>Внешний вид</h3><p>Тема приложения</p><button className="secondary-button" onClick={() => onSettings(!dark)}>{dark ? 'Включить светлую тему' : 'Включить тёмную тему'}</button></div><div className="setting-card"><h3>AI-помощник</h3><p>{hasApiKey ? 'API-ключ сохранён. Нейросеть подключена.' : 'Добавьте API-ключ Tooken, чтобы генерировать статьи и получать редактуру.'}</p><button className="primary-button" onClick={onApiKey}>{hasApiKey ? 'Заменить API-ключ' : 'Подключить нейросеть'}</button></div><div className="setting-card"><h3>Рабочий процесс</h3><p>Все проекты и версии сохраняются локально на этом компьютере.</p><span className="saved">● Локальное сохранение включено</span></div></div>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
