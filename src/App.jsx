import React, { useEffect, useRef, useState } from 'react';
import { supabase, isConfigured } from './supabase';
import { MessageCircle, Users, Plus, LogOut, ArrowRight, Send, Crown, LockKeyhole, Sparkles } from 'lucide-react';

const starterRooms = [
  { id: 'general', name: 'الغرفة العامة', description: 'مساحة للجميع للحديث والتعارف', members: 128 },
  { id: 'friends', name: 'الأصدقاء', description: 'أحاديث يومية ولقاءات جميلة', members: 42 },
  { id: 'night', name: 'سهرة لَمّة', description: 'سهرات وحديث هادئ', members: 26 },
];

export default function App() {
  const [session, setSession] = useState(null);
  const [profileName, setProfileName] = useState('');
  const [guestName, setGuestName] = useState('زائر');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState('login');
  const [notice, setNotice] = useState('');
  const [rooms, setRooms] = useState(starterRooms);
  const [activeRoom, setActiveRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [newRoom, setNewRoom] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session || !supabase) return;
    loadRooms();
  }, [session]);

  useEffect(() => {
    if (!activeRoom || !session || !supabase) return;
    loadMessages(activeRoom.id);
    const channel = supabase.channel('room-' + activeRoom.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'room_id=eq.' + activeRoom.id }, payload => {
        setMessages(current => current.some(m => m.id === payload.new.id) ? current : [...current, payload.new]);
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [activeRoom?.id, session]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  async function loadRooms() {
    const { data, error } = await supabase.from('rooms').select('*').order('created_at');
    if (error) { setNotice('تعذر تحميل الغرف: ' + error.message); return; }
    if (data?.length) { setRooms(data); return; }
    const defaults = [
      { name: 'الغرفة العامة', description: 'مساحة للجميع للحديث والتعارف', created_by: session.user.id },
      { name: 'الأصدقاء', description: 'أحاديث يومية ولقاءات جميلة', created_by: session.user.id },
      { name: 'سهرة لَمّة', description: 'سهرات وحديث هادئ', created_by: session.user.id }
    ];
    const created = await supabase.from('rooms').insert(defaults).select('*');
    if (!created.error && created.data) setRooms(created.data);
  }
  async function loadMessages(roomId) {
    const { data, error } = await supabase.from('messages').select('*').eq('room_id', roomId).order('created_at').limit(100);
    if (!error) setMessages(data || []);
  }
  async function authenticate(e) {
    e.preventDefault(); setNotice('');
    if (!isConfigured) { setNotice('يلزم ربط مشروع Supabase أولاً لتفعيل الحسابات والدردشة.'); return; }
    const result = authMode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { data: { display_name: profileName } } });
    setNotice(result.error?.message || (authMode === 'signup' ? 'تحقق من بريدك الإلكتروني لتأكيد الحساب.' : ''));
  }
  async function enterAsGuest() {
    setNotice('');
    if (!isConfigured) { setNotice('الدخول كزائر يحتاج تفعيل الاتصال بالخادم أولاً.'); return; }
    const name = guestName.trim() || 'زائر';
    const { error } = await supabase.auth.signInAnonymously({ options: { data: { display_name: name, is_guest: true } } });
    if (error) {
      const msg = /anonymous|disabled|not enabled/i.test(error.message) ? 'ميزة دخول الزائر غير مفعّلة في إعدادات الخادم حالياً.' : 'تعذر الدخول كزائر: ' + error.message;
      setNotice(msg);
    }
  }
  async function sendMessage(e) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || !activeRoom || !session) return;
    setDraft('');
    const { error } = await supabase.from('messages').insert({
      room_id: activeRoom.id, user_id: session.user.id,
      display_name: session.user.user_metadata?.display_name || session.user.email?.split('@')[0] || 'عضو',
      body
    });
    if (error) setNotice('تعذر إرسال الرسالة: ' + error.message);
  }
  async function createRoom(e) {
    e.preventDefault();
    const name = newRoom.trim();
    if (!name) return;
    const { data, error } = await supabase.from('rooms').insert({ name, description: 'غرفة جديدة في لَمّة', created_by: session.user.id }).select().single();
    if (error) setNotice('تعذر إنشاء الغرفة: ' + error.message);
    else { setRooms(prev => [...prev, data]); setNewRoom(''); }
  }
  async function logout() { await supabase?.auth.signOut(); setActiveRoom(null); }

  if (!session) return <main className="auth-shell">
    <div className="auth-card">
      <div className="brand-mark"><MessageCircle size={30}/></div>
      <div className="brand">لَمّة</div><div className="brand-en">LAMMA</div>
      <p className="tagline">مكان يجمعنا</p><div className="gold-line"/>
      <h1>{authMode === 'login' ? 'أهلاً بك في لَمّة' : 'إنشاء حساب جديد'}</h1>
      <p className="muted">{authMode === 'login' ? 'اختر طريقة الدخول وابدأ الحديث' : 'أنشئ حسابك واحتفظ بملفك ورسائلك'}</p>
      <div className="auth-tabs">
        <button type="button" className={authMode === 'login' ? 'selected' : ''} onClick={()=>{setAuthMode('login');setNotice('');}}>دخول</button>
        <button type="button" className={authMode === 'signup' ? 'selected' : ''} onClick={()=>{setAuthMode('signup');setNotice('');}}>حساب جديد</button>
      </div>
      <form onSubmit={authenticate} className="auth-form">
        {authMode === 'signup' && <input value={profileName} onChange={e=>setProfileName(e.target.value)} placeholder="الاسم الذي سيظهر للآخرين" required />}
        <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="البريد الإلكتروني" required />
        <input type="password" minLength="6" value={password} onChange={e=>setPassword(e.target.value)} placeholder="كلمة المرور" required />
        <button className="primary-btn" type="submit">{authMode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب'}</button>
      </form>
      <div className="auth-divider"><span>أو</span></div>
      <div className="guest-entry">
        <div className="guest-title"><Users size={18}/><b>الدخول كزائر</b></div>
        <input value={guestName} onChange={e=>setGuestName(e.target.value)} placeholder="اسم مستعار (اختياري)" maxLength={24}/>
        <button className="guest-btn" type="button" onClick={enterAsGuest}>ادخل الآن كزائر <ArrowRight size={17}/></button>
        <small>دخول مباشر دون إنشاء حساب</small>
      </div>
      {notice && <div className="notice">{notice}</div>}
      {!isConfigured && <div className="setup-hint"><LockKeyhole size={16}/> يلزم ربط الخادم لتفعيل الدخول والدردشة.</div>}
    </div>
  </main>;

  return <main className="app-shell">
    <header className="topbar">
      <div className="brand-small"><span className="brand-dot"><MessageCircle size={18}/></span><b>لَمّة</b></div>
      <div className="top-actions"><span className="online-pill"><i/> متصل</span><button className="icon-btn" onClick={logout} aria-label="تسجيل الخروج"><LogOut size={18}/></button></div>
    </header>
    {activeRoom ? <section className="chat-panel">
      <div className="chat-head"><button className="icon-btn" onClick={()=>setActiveRoom(null)}><ArrowRight/></button><div className="room-symbol"><Users/></div><div className="room-heading"><b>{activeRoom.name}</b><small>{activeRoom.description || 'غرفة دردشة'}</small></div><span className="online-pill"><i/> مباشر</span></div>
      <div className="messages">
        {messages.length === 0 && <div className="empty-chat"><MessageCircle size={34}/><b>ابدأ اللمّة برسالتك الأولى</b><span>كن لطيفاً واستمتع بالحديث</span></div>}
        {messages.map((m,i)=><div className={'message '+(m.user_id===session.user.id?'mine':'')} key={m.id || i}><div className="avatar">{(m.display_name || 'ع')[0]}</div><div className="bubble"><b>{m.display_name || 'عضو'}</b><p>{m.body}</p><time>{m.created_at ? new Date(m.created_at).toLocaleTimeString('ar-DZ',{hour:'2-digit',minute:'2-digit'}) : ''}</time></div></div>)}
        <div ref={bottomRef}/>
      </div>
      <form className="composer" onSubmit={sendMessage}><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="اكتب رسالتك هنا..." /><button className="send-btn" type="submit" disabled={!draft.trim()}><Send size={19}/></button></form>
    </section> : <section className="rooms-page">
      <div className="welcome"><div><span className="eyebrow"><Sparkles size={14}/> أهلاً بك في لَمّة</span><h1>اختر لَمّتك اليوم</h1><p>غرف تجمع الناس والكلام الجميل</p></div><div className="welcome-icon"><Crown size={30}/></div></div>
      <div className="section-title"><div><h2>غرف الدردشة</h2><p>اختر غرفة وابدأ الحديث</p></div><span className="count-badge">{rooms.length} غرف</span></div>
      <div className="room-list">{rooms.map((room,i)=><button className="room-card" key={room.id} onClick={()=>setActiveRoom(room)}><div className="room-icon"><MessageCircle/></div><div className="room-info"><b>{room.name}</b><span>{room.description || 'غرفة دردشة مفتوحة'}</span><small><Users size={13}/> {room.members || '—'} عضو</small></div><ArrowRight className="room-arrow"/></button>)}</div>
      <form className="create-room" onSubmit={createRoom}><div><b>أنشئ غرفة جديدة</b><span>اجمع أصدقاءك في مساحة خاصة</span></div><div className="create-row"><input value={newRoom} onChange={e=>setNewRoom(e.target.value)} placeholder="اسم الغرفة الجديدة"/><button className="add-btn" disabled={!newRoom.trim()}><Plus size={18}/></button></div></form>
    </section>}
    {notice && <div className="toast" onClick={()=>setNotice('')}>{notice}</div>}
    <nav className="bottom-nav"><div className={!activeRoom?'nav-item active':'nav-item'} onClick={()=>setActiveRoom(null)}><MessageCircle size={19}/><span>الغرف</span></div><div className="nav-item"><Users size={19}/><span>الأعضاء</span></div><div className="nav-item"><Crown size={19}/><span>حسابي</span></div></nav>
  </main>;
}