import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, Bell, CalendarDays, Check, CheckCheck, ChevronRight, Clock3,
  Flame, Leaf, Plus, Sparkles, Target, Trash2, X
} from "lucide-react";

const API = "/api";
const todayLabel = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
const dateKey = new Intl.DateTimeFormat("en-CA", { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }).format(new Date());

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}

function toBase64Url(base64) {
  return Uint8Array.from(atob(base64.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
}

function HabitModal({ onClose, onSave }) {
  const [form, setForm] = useState({ name: "", description: "", targetTime: "08:00", reminderTime: "08:30", category: "Personal", priority: "Medium", frequency: "Daily", goalMinutes: 10 });
  const [error, setError] = useState("");
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    setError("");
    try { await onSave(form); onClose(); } catch (err) { setError(err.message); }
  }
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <form className="modal-card" onSubmit={submit}>
      <div className="modal-head"><div><span className="eyebrow">NEW ROUTINE</span><h2>Add a habit</h2></div><button type="button" className="icon-btn" onClick={onClose}><X size={19}/></button></div>
      <label>Habit name<input autoFocus name="name" maxLength="80" placeholder="e.g. Read 20 pages" value={form.name} onChange={change} required /></label>
      <label>Short note <span className="muted">(optional)</span><input name="description" placeholder="A little context for your goal" value={form.description} onChange={change}/></label>
      <div className="time-grid">
        <label><span>Habit time</span><input type="time" name="targetTime" value={form.targetTime} onChange={change} required/></label>
        <label><span>Reminder time</span><input type="time" name="reminderTime" value={form.reminderTime} onChange={change} required/></label>
      </div>
      <div className="time-grid extra-fields">
        <label>Category<select name="category" value={form.category} onChange={change}><option>Personal</option><option>Health</option><option>Learning</option><option>Fitness</option><option>Mindfulness</option><option>Work</option></select></label>
        <label>Priority<select name="priority" value={form.priority} onChange={change}><option>Low</option><option>Medium</option><option>High</option></select></label>
      </div>
      <div className="time-grid extra-fields">
        <label>Frequency<select name="frequency" value={form.frequency} onChange={change}><option>Daily</option><option>Weekdays</option><option>Weekends</option></select></label>
        <label>Goal duration (minutes)<input type="number" name="goalMinutes" min="1" max="1440" value={form.goalMinutes} onChange={change}/></label>
      </div>
      <p className="field-hint"><Bell size={14}/> We'll remind you if it is still incomplete at your reminder time.</p>
      {error && <p className="error">{error}</p>}
      <div className="modal-actions"><button type="button" className="btn btn-quiet" onClick={onClose}>Cancel</button><button className="btn btn-primary"><Plus size={16}/> Add habit</button></div>
    </form>
  </div>;
}

function HabitCard({ habit, onComplete, onDelete }) {
  const done = habit.completedToday;
  return <article className={`habit-card ${done ? "is-done" : ""}`}>
    <div className="habit-card-top">
      <div className={`habit-symbol ${done ? "symbol-done" : ""}`}>{done ? <Check size={19}/> : <Target size={19}/>}</div>
      <button className="icon-btn delete-btn" title="Delete habit" onClick={() => onDelete(habit._id)}><Trash2 size={16}/></button>
    </div>
    <div className="habit-name">{habit.name}</div>
    <p className="habit-description">{habit.description || "One small step, repeated consistently."}</p>
    <div className="habit-meta">
      <span><Clock3 size={14}/> {habit.targetTime}</span>
      <span>{habit.category || "Personal"} · {habit.priority || "Medium"}</span>
      <span><Bell size={14}/> Reminder {habit.reminderTime}</span>
    </div>
    <div className="habit-bottom">
      <div className="streak"><Flame size={16}/><strong>{habit.streak || 0}</strong><span>day streak</span></div>
      <button className={`complete-btn ${done ? "completed-btn" : ""}`} disabled={done} onClick={() => onComplete(habit._id)}>
        {done ? <><CheckCheck size={16}/> Completed</> : <><Check size={16}/> Complete</>}
      </button>
    </div>
  </article>;
}

export default function App() {
  const [habits, setHabits] = useState([]);
  const [insights, setInsights] = useState(null);
  const [activeView, setActiveView] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [notice, setNotice] = useState("");
  const [pushState, setPushState] = useState("checking");

  const loadHabits = useCallback(async () => {
    try { const [habitData, insightData] = await Promise.all([request("/habits"), request("/insights")]); setHabits(habitData); setInsights(insightData); }
    catch (error) { setNotice(error.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadHabits(); }, [loadHabits]);
  useEffect(() => {
    const handler = event => { if (event.data?.type === "HABIT_UPDATED") loadHabits(); };
    navigator.serviceWorker?.addEventListener("message", handler);
    const refresh = () => loadHabits();
    window.addEventListener("focus", refresh);
    return () => {
      navigator.serviceWorker?.removeEventListener("message", handler);
      window.removeEventListener("focus", refresh);
    };
  }, [loadHabits]);

  const enableNotifications = async () => {
    try {
      if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
        setPushState("unsupported"); return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setPushState("denied"); return; }
      const { publicKey, pushReady } = await request("/push/public-key");
      if (!pushReady || !publicKey) { setPushState("unconfigured"); return; }
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: toBase64Url(publicKey)
      });
      await request("/push/subscribe", { method: "POST", body: JSON.stringify(subscription) });
      setPushState("enabled");
    } catch (error) { setPushState("error"); setNotice(error.message); }
  };

  const addHabit = async form => {
    const habit = await request("/habits", { method: "POST", body: JSON.stringify({
      ...form, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata"
    }) });
    setHabits(current => [habit, ...current]);
  };
  const completeHabit = async id => {
    try {
      const updated = await request(`/habits/${id}/complete`, { method: "POST", body: JSON.stringify({ date: dateKey }) });
      setHabits(current => current.map(h => h._id === id ? updated : h));
      setNotice("Habit completed. Keep your momentum going!");
    } catch (error) { setNotice(error.message); }
  };
  const deleteHabit = async id => {
    if (!window.confirm("Delete this habit and its streak history?")) return;
    try { await request(`/habits/${id}`, { method: "DELETE" }); setHabits(current => current.filter(h => h._id !== id)); }
    catch (error) { setNotice(error.message); }
  };

  const completed = habits.filter(h => h.completedToday).length;
  const percent = habits.length ? Math.round(completed / habits.length * 100) : 0;
  const totalStreak = habits.reduce((sum, h) => sum + (h.streak || 0), 0);
  const sortedHabits = useMemo(() => [...habits].sort((a, b) => a.targetTime.localeCompare(b.targetTime)), [habits]);

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark"><Leaf size={19}/></span>habitflow<span className="brand-dot">.</span></a>
      <div className="topbar-right"><span className="today-label"><CalendarDays size={15}/>{todayLabel}</span><button className="btn btn-primary add-top" onClick={() => setModal(true)}><Plus size={17}/> Add habit</button></div>
    </header>

    <main className="main-content">
      <nav className="view-nav"><button className={activeView === "overview" ? "active" : ""} onClick={() => setActiveView("overview")}>Overview</button><button className={activeView === "calendar" ? "active" : ""} onClick={() => setActiveView("calendar")}>Calendar</button><button className={activeView === "insights" ? "active" : ""} onClick={() => setActiveView("insights")}>Insights & Coach</button><button className={activeView === "achievements" ? "active" : ""} onClick={() => setActiveView("achievements")}>Achievements</button></nav>
      <section className="welcome-row">
        <div><span className="eyebrow">YOUR DAILY PRACTICE</span><h1>Small steps. <em>Big change.</em></h1><p className="subtitle">Build a little consistency into every day.</p></div>
        <div className="welcome-art"><div className="art-orbit orbit-one"></div><div className="art-orbit orbit-two"></div><div className="art-leaf"><Leaf size={40}/></div></div>
      </section>

      <section className="stats-grid">
        <div className="stat-card progress-stat"><div className="stat-label"><Activity size={16}/> Today's progress</div><div className="stat-number">{percent}<small>%</small></div><div className="progress-track"><span style={{ width: `${percent}%` }}/></div><p>{completed} of {habits.length} habits completed</p></div>
        <div className="stat-card"><div className="stat-label"><Target size={16}/> Active habits</div><div className="stat-number">{habits.length}</div><p>Promises you're keeping</p></div>
        <div className="stat-card"><div className="stat-label"><Flame size={16}/> Combined streaks</div><div className="stat-number">{totalStreak}</div><p>Days of consistency</p></div>
      </section>

      <section className={`habits-section ${activeView !== "overview" ? "view-hidden" : ""}`} aria-hidden={activeView !== "overview"}>
        <div className="section-heading"><div><span className="eyebrow">MAKE TODAY COUNT</span><h2>Your habits</h2></div><button className="btn btn-outline" onClick={() => setModal(true)}><Plus size={16}/> New habit</button></div>
        {notice && <div className="notice"><span>{notice}</span><button onClick={() => setNotice("")}><X size={15}/></button></div>}
        {loading ? <div className="empty-state">Loading your habits…</div> :
          sortedHabits.length ? <div className="habit-grid">{sortedHabits.map(h => <HabitCard key={h._id} habit={h} onComplete={completeHabit} onDelete={deleteHabit}/>)}</div> :
          <div className="empty-state"><div className="empty-icon"><Sparkles size={25}/></div><h3>Your next chapter starts here.</h3><p>Add your first habit and make today count.</p><button className="btn btn-primary" onClick={() => setModal(true)}><Plus size={16}/> Create your first habit</button></div>}
      </section>


      {activeView === "calendar" && <section className="feature-panel"><div className="section-heading"><div><span className="eyebrow">YOUR CONSISTENCY</span><h2>14-day habit calendar</h2></div><span className="muted">Green days show completions</span></div><div className="calendar-grid">{(insights?.calendar || []).map(day => <div className={`calendar-day ${day.completed ? "has-completion" : ""}`} key={day.date}><strong>{new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined,{weekday:"short"})}</strong><span>{new Date(`${day.date}T12:00:00`).getDate()}</span><small>{day.completed}/{day.total}</small></div>)}</div><p className="muted">Daily counts are calculated from each habit's saved completion history.</p></section>}
      {activeView === "insights" && <section className="feature-panel"><div className="section-heading"><div><span className="eyebrow">LOCAL RECOMMENDATION ENGINE</span><h2>Your habit coach</h2></div><span className="engine-pill"><Sparkles size={14}/> No external AI/API</span></div><div className="insight-summary"><div><strong>{insights?.overallRate ?? 0}%</strong><span>14-day completion rate</span></div><div><strong>{insights?.totalCompletions ?? 0}</strong><span>Completions in 14 days</span></div><div><strong>{insights?.xp ?? 0} XP</strong><span>Earned from completions</span></div></div><div className="recommendation-list">{(insights?.recommendations || []).map((r,i)=><article className="recommendation" key={`${r.habitId||"all"}-${i}`}><span className={`rec-icon rec-${r.type}`}>{r.type === "positive" ? "✓" : r.type === "milestone" ? "🔥" : "✦"}</span><div><strong>{r.title}</strong><p>{r.detail}</p></div></article>)}</div><p className="muted coach-note">Recommendations are generated locally from completion frequency, streaks and recent activity. They are explainable rules, not generated AI chat.</p></section>}
      {activeView === "achievements" && <section className="feature-panel"><div className="section-heading"><div><span className="eyebrow">MILESTONES</span><h2>Achievements & levels</h2></div><span className="level-pill">Level {insights?.level || 1}</span></div><div className="xp-track"><span style={{width:`${(insights?.xp || 0)%100}%`}}/></div><p className="muted">{(insights?.xp || 0)%100}/100 XP to the next level · 10 XP per completed habit day.</p><div className="achievement-grid">{(insights?.achievements || []).length ? insights.achievements.map(a=><article className="achievement" key={a.name}><span>{a.icon}</span><strong>{a.name}</strong><p>{a.description}</p></article>) : <p className="muted">Complete a habit to unlock your first achievement.</p>}</div></section>}

      <section className="bottom-panel">
        <div className="bottom-icon"><Bell size={19}/></div><div className="bottom-copy"><strong>Never miss a reminder</strong><p>Enable browser notifications to get a nudge when a habit is due.</p><span className="push-status">{pushState === "enabled" ? "Notifications are enabled" : pushState === "denied" ? "Permission denied — update browser site settings" : pushState === "unconfigured" ? "Server push keys need configuration" : pushState === "unsupported" ? "This browser does not support push notifications" : "Notifications require your permission"}</span></div>
        <button className="btn btn-dark" onClick={enableNotifications} disabled={pushState === "enabled"}>{pushState === "enabled" ? <><Check size={16}/> Enabled</> : "Enable notifications"}</button>
      </section>
      <footer><span>habitflow<span className="brand-dot">.</span></span><span>Consistency is built one day at a time.</span></footer>
    </main>
    {modal && <HabitModal onClose={() => setModal(false)} onSave={addHabit}/>}
  </div>;
}
