import { useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { Activity, ArrowUpRight, ClipboardList, FlaskConical, LayoutDashboard, LogOut, Menu, Search, UsersRound } from 'lucide-react';
import { api, errorMessage } from './api.js';

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/patients', label: 'Patients', icon: UsersRound },
  { to: '/orders', label: 'Lab orders', icon: ClipboardList },
  { to: '/tests', label: 'Test catalog', icon: FlaskConical },
  { to: '/team', label: 'Team access', icon: UsersRound }
];

function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('erp_user')); } catch { return null; }
  });
  const [mobileNav, setMobileNav] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const logout = () => {
      localStorage.removeItem('erp_token');
      localStorage.removeItem('erp_user');
      setUser(null);
    };
    window.addEventListener('erp:unauthorized', logout);
    return () => window.removeEventListener('erp:unauthorized', logout);
  }, []);

  function signOut() {
    localStorage.removeItem('erp_token');
    localStorage.removeItem('erp_user');
    setUser(null);
    navigate('/login');
  }

  return <Routes>
    <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login onLogin={setUser} />} />
    <Route path="*" element={!user ? <Navigate to="/login" replace /> : (
      <div className="app-shell">
        <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
          <div className="brand"><span className="brand-mark"><Activity size={21} /></span><span><b>northstar</b><small>DIAGNOSTIC CENTRE</small></span></div>
          <div className="nav-caption">WORKSPACE</div>
          <nav>{navItems.filter(({ to }) => to !== '/team' || ['owner', 'admin'].includes(user.role)).map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={() => setMobileNav(false)}><Icon size={18} /><span>{label}</span>{label === 'Lab orders' && <span className="nav-pip" />}</NavLink>)}</nav>
          <div className="sidebar-bottom"><div className="centre-chip"><span className="chip-dot" /><span><b>Central branch</b><small>Centre workspace</small></span><ArrowUpRight size={15} /></div><button className="profile-button" onClick={signOut}><span className="avatar">{user.name?.slice(0, 1).toUpperCase()}</span><span className="profile-copy"><b>{user.name}</b><small>{user.role?.replace('_', ' ')}</small></span><LogOut size={16} /></button></div>
        </aside>
        <div className="main-column">
          <header className="topbar"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(!mobileNav)}><Menu size={20} /></button><div className="crumb">Operations <span>/</span> Core ERP</div><div className="topbar-right"><div className="status"><span /> Centre workspace</div><span className="top-date">{new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date())}</span></div></header>
          <main className="content"><Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/patients" element={<Patients />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/tests" element={<Tests />} />
            <Route path="/team" element={['owner', 'admin'].includes(user.role) ? <Team currentUser={user} /> : <Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes></main>
        </div>
      </div>
    )} />
  </Routes>;
}

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const result = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      localStorage.setItem('erp_token', result.token);
      localStorage.setItem('erp_user', JSON.stringify(result.user));
      onLogin(result.user);
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  return <div className="login-screen"><div className="login-card"><div className="brand login-brand"><span className="brand-mark"><Activity size={21} /></span><span><b>northstar</b><small>DIAGNOSTIC CENTRE</small></span></div><p className="eyebrow">CENTRE OPERATIONS</p><h1>Welcome back</h1><p className="muted">Sign in to your diagnostic centre workspace.</p><form onSubmit={submit} className="stack-form"><label>Work email<input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@centre.com" /></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" /></label>{error && <div className="alert error">{error}</div>}<button className="button primary full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}<ArrowUpRight size={16} /></button></form><p className="login-foot">Secure staff access · Core ERP</p></div><div className="login-note">One workspace for your centre's daily operations.</div></div>;
}

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="muted">{description}</p></div>{action}</div>;
}

function StatCard({ label, value, foot, icon: Icon, tone }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19} /></div><div className="stat-label">{label}</div><strong>{value ?? '—'}</strong><div className="stat-foot">{foot}</div></div>;
}

function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/dashboard/summary').then(setSummary).catch(err => setError(errorMessage(err))); }, []);
  return <>
    <PageHeading eyebrow="CENTRE OPERATIONS" title="Good work starts here." description="A clear view of today's diagnostic centre activity." action={<span className="live-pill"><span /> LIVE OVERVIEW</span>} />
    {error && <div className="alert error">{error}</div>}
    <div className="stat-grid">
      <StatCard label="Orders today" value={summary?.todayOrders} foot="New orders registered today" icon={ClipboardList} tone="green" />
      <StatCard label="In the lab" value={summary?.activeOrders} foot="Orders awaiting completion" icon={FlaskConical} tone="blue" />
      <StatCard label="Registered patients" value={summary?.patients} foot="Patient records in this centre" icon={UsersRound} tone="amber" />
      <StatCard label="Active tests" value={summary?.tests} foot="Available in your test catalog" icon={Activity} tone="violet" />
    </div>
    <section className="panel recent-panel"><div className="panel-heading"><div><p className="eyebrow">LATEST ACTIVITY</p><h2>Recent lab orders</h2></div><NavLink className="text-link" to="/orders">View all <ArrowUpRight size={15} /></NavLink></div><OrderTable items={summary?.recentOrders || []} compact /></section>
    <div className="dashboard-note"><span className="note-mark"><Activity size={17} /></span><div><b>Your centre at a glance</b><p>Register a patient, select diagnostic tests, and follow each order as it moves through the lab.</p></div><ArrowUpRight size={17} /></div>
  </>;
}

function Patients() {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function load(q = query) {
    try { setError(''); const data = await api(`/patients?q=${encodeURIComponent(q)}`); setItems(data.items); }
    catch (err) { setError(errorMessage(err)); }
  }
  useEffect(() => { load(''); }, []);
  async function create(event) {
    event.preventDefault(); setBusy(true); setError('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    try { await api('/patients', { method: 'POST', body: JSON.stringify(payload) }); formElement.reset(); setShowForm(false); await load(''); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  return <>
    <PageHeading eyebrow="PATIENT RECORDS" title="Patients" description="Register and find patient records for your centre." action={<button className="button primary" onClick={() => setShowForm(!showForm)}><span>＋</span> Register patient</button>} />
    {error && <div className="alert error">{error}</div>}
    {showForm && <section className="panel form-panel"><div className="panel-heading"><div><p className="eyebrow">NEW RECORD</p><h2>Patient details</h2></div><button className="icon-button" onClick={() => setShowForm(false)} aria-label="Close">×</button></div><form className="form-grid" onSubmit={create}><label>First name<input name="firstName" required maxLength="80" /></label><label>Last name<input name="lastName" required maxLength="80" /></label><label>Date of birth<input name="dateOfBirth" type="date" /></label><label>Sex<select name="sex" defaultValue="unspecified"><option value="unspecified">Prefer not to say</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></label><label>Phone<input name="phone" type="tel" maxLength="30" /></label><label>Email<input name="email" type="email" /></label><label className="span-two">Address<input name="address" maxLength="500" /></label><div className="form-actions span-two"><button className="button secondary" type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="button primary" disabled={busy}>{busy ? 'Saving…' : 'Save patient'}</button></div></form></section>}
    <section className="panel"><div className="table-toolbar"><div><p className="eyebrow">CENTRE DIRECTORY</p><h2>All patients <span className="count-badge">{items.length}</span></h2></div><form className="search-box" onSubmit={e => { e.preventDefault(); load(query); }}><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, code or phone" /><button aria-label="Search">↵</button></form></div><PatientTable items={items} /></section>
  </>;
}

function PatientTable({ items }) {
  if (!items.length) return <EmptyState title="No patients found" text="Register your first patient or adjust your search." />;
  return <div className="table-scroll"><table><thead><tr><th>PATIENT</th><th>CONTACT</th><th>DATE OF BIRTH</th><th>REGISTERED</th><th></th></tr></thead><tbody>{items.map(patient => <tr key={patient._id}><td><div className="person-cell"><span className="table-avatar">{patient.firstName?.slice(0, 1)}{patient.lastName?.slice(0, 1)}</span><span><b>{patient.firstName} {patient.lastName}</b><small>{patient.patientCode}</small></span></div></td><td>{patient.phone || patient.email || '—'}</td><td>{patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString('en-IN') : '—'}</td><td>{new Date(patient.createdAt).toLocaleDateString('en-IN')}</td><td><span className="row-menu">•••</span></td></tr>)}</tbody></table></div>;
}

function Orders() {
  const [items, setItems] = useState([]);
  const [patients, setPatients] = useState([]);
  const [tests, setTests] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function load() {
    try { setError(''); const [ordersData, patientData, testData] = await Promise.all([api('/orders'), api('/patients?limit=100'), api('/tests')]); setItems(ordersData.items); setPatients(patientData.items); setTests(testData.items); }
    catch (err) { setError(errorMessage(err)); }
  }
  useEffect(() => { load(); }, []);
  async function create(event) {
    event.preventDefault(); setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    const payload = { patientId: form.get('patientId'), testIds: form.getAll('testIds'), notes: form.get('notes') };
    try { await api('/orders', { method: 'POST', body: JSON.stringify(payload) }); setShowForm(false); await load(); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  async function changeStatus(id, status) {
    try { await api(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }); await load(); }
    catch (err) { setError(errorMessage(err)); }
  }
  return <>
    <PageHeading eyebrow="LAB WORKFLOW" title="Lab orders" description="Create test orders and follow their progress through the lab." action={<button className="button primary" onClick={() => setShowForm(!showForm)}><span>＋</span> New order</button>} />
    {error && <div className="alert error">{error}</div>}
    {showForm && <section className="panel form-panel"><div className="panel-heading"><div><p className="eyebrow">NEW REQUEST</p><h2>Order details</h2></div><button className="icon-button" onClick={() => setShowForm(false)} aria-label="Close">×</button></div><form className="stack-form order-form" onSubmit={create}><label>Patient<select name="patientId" required defaultValue=""><option value="" disabled>Select a patient</option>{patients.map(p => <option key={p._id} value={p._id}>{p.patientCode} · {p.firstName} {p.lastName}</option>)}</select></label><fieldset><legend>Requested tests</legend>{tests.length ? <div className="test-options">{tests.map(test => <label className="test-option" key={test._id}><input type="checkbox" name="testIds" value={test._id} /><span><b>{test.name}</b><small>{test.code} · {test.department}</small></span><strong>₹{test.price}</strong></label>)}</div> : <p className="muted">No active tests in the catalog.</p>}</fieldset><label>Order notes<input name="notes" maxLength="1000" placeholder="Optional collection or handling notes" /></label><div className="form-actions"><button type="button" className="button secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="button primary" disabled={busy || !tests.length}>{busy ? 'Creating…' : 'Create order'}</button></div></form></section>}
    <section className="panel"><div className="table-toolbar"><div><p className="eyebrow">ORDER REGISTER</p><h2>All lab orders <span className="count-badge">{items.length}</span></h2></div></div><OrderTable items={items} onStatus={changeStatus} /></section>
  </>;
}

function OrderTable({ items, compact = false, onStatus }) {
  if (!items.length) return <EmptyState title="No lab orders yet" text="New orders will appear here once diagnostic tests are requested." />;
  return <div className="table-scroll"><table><thead><tr><th>ORDER</th><th>PATIENT</th><th>TESTS</th><th>AMOUNT</th><th>STATUS</th>{!compact && <th>UPDATE</th>}</tr></thead><tbody>{items.map(order => <tr key={order._id}><td><b className="mono">{order.orderNumber}</b><small className="cell-sub">{new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</small></td><td><b>{order.patient?.firstName} {order.patient?.lastName}</b><small className="cell-sub">{order.patient?.patientCode}</small></td><td>{order.items?.map(item => item.code).join(', ')}</td><td>₹{Number(order.totalAmount).toLocaleString('en-IN')}</td><td><StatusBadge status={order.status} /></td>{!compact && <td>{onStatus && <select className="status-select" value={order.status} onChange={e => onStatus(order._id, e.target.value)}><option value="registered">Registered</option><option value="collected">Collected</option><option value="processing">Processing</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select>}</td>}</tr>)}</tbody></table></div>;
}

function StatusBadge({ status }) { return <span className={`status-badge ${status}`}><i />{status}</span>; }

function Tests() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { api('/tests').then(data => setItems(data.items)).catch(err => setError(errorMessage(err))); }, []);
  return <><PageHeading eyebrow="SERVICE DIRECTORY" title="Test catalog" description="Your centre's active diagnostic services and sample requirements." /><section className="panel">{error && <div className="alert error">{error}</div>}<div className="table-toolbar"><div><p className="eyebrow">AVAILABLE SERVICES</p><h2>Diagnostic tests <span className="count-badge">{items.length}</span></h2></div></div>{!items.length ? <EmptyState title="Catalog is empty" text="Add your centre's tests through the test catalog API." /> : <div className="table-scroll"><table><thead><tr><th>TEST</th><th>DEPARTMENT</th><th>SPECIMEN</th><th>TURNAROUND</th><th>PRICE</th></tr></thead><tbody>{items.map(test => <tr key={test._id}><td><b>{test.name}</b><small className="cell-sub">{test.code}</small></td><td>{test.department}</td><td>{test.sampleType}</td><td>{test.turnaroundHours}h</td><td><b>₹{Number(test.price).toLocaleString('en-IN')}</b></td></tr>)}</tbody></table></div>}</section></>;
}

function Team({ currentUser }) {
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function load() {
    try { setError(''); const data = await api('/staff'); setItems(data.items); }
    catch (err) { setError(errorMessage(err)); }
  }
  useEffect(() => { load(); }, []);
  async function create(event) {
    event.preventDefault(); setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try { await api('/staff', { method: 'POST', body: JSON.stringify(payload) }); setShowForm(false); await load(); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  async function toggleActive(member) {
    try { await api(`/staff/${member._id}/status`, { method: 'PATCH', body: JSON.stringify({ isActive: !member.isActive }) }); await load(); }
    catch (err) { setError(errorMessage(err)); }
  }
  return <>
    <PageHeading eyebrow="CENTRE ADMINISTRATION" title="Team access" description="Create staff accounts and manage centre access by role." action={<button className="button primary" onClick={() => setShowForm(!showForm)}><span>＋</span> Add staff member</button>} />
    {error && <div className="alert error">{error}</div>}
    {showForm && <section className="panel form-panel"><div className="panel-heading"><div><p className="eyebrow">NEW ACCOUNT</p><h2>Staff details</h2></div><button className="icon-button" onClick={() => setShowForm(false)} aria-label="Close">×</button></div><form className="form-grid" onSubmit={create}><label>Full name<input name="name" required maxLength="120" /></label><label>Work email<input name="email" type="email" required /></label><label>Temporary password<input name="password" type="password" minLength="12" required autoComplete="new-password" /></label><label>Role<select name="role" defaultValue="receptionist"><option value="admin">Administrator</option><option value="receptionist">Receptionist</option><option value="lab_technician">Lab technician</option><option value="doctor">Doctor</option><option value="cashier">Cashier</option>{currentUser.role === 'owner' && <option value="owner">Owner</option>}</select></label><div className="form-actions span-two"><button type="button" className="button secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="button primary" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button></div></form></section>}
    <section className="panel"><div className="table-toolbar"><div><p className="eyebrow">CENTRE STAFF</p><h2>Staff accounts <span className="count-badge">{items.length}</span></h2></div></div>{!items.length ? <EmptyState title="No staff accounts found" text="Add an account for each person who needs access to this centre." /> : <div className="table-scroll"><table><thead><tr><th>STAFF MEMBER</th><th>EMAIL</th><th>ROLE</th><th>STATUS</th><th>ADDED</th><th></th></tr></thead><tbody>{items.map(member => <tr key={member._id}><td><div className="person-cell"><span className="table-avatar">{member.name?.slice(0, 1)}</span><b>{member.name}</b></div></td><td>{member.email}</td><td><span className="role-badge">{member.role.replaceAll('_', ' ')}</span></td><td><span className={`status-badge ${member.isActive ? 'completed' : 'cancelled'}`}><i />{member.isActive ? 'Active' : 'Inactive'}</span></td><td>{new Date(member.createdAt).toLocaleDateString('en-IN')}</td><td><button className="button secondary small-button" disabled={String(member._id) === String(currentUser.id) && member.isActive} onClick={() => toggleActive(member)}>{member.isActive ? 'Deactivate' : 'Reactivate'}</button></td></tr>)}</tbody></table></div>}</section>
  </>;
}

function EmptyState({ title, text }) { return <div className="empty-state"><span className="empty-icon"><ClipboardList size={20} /></span><b>{title}</b><p>{text}</p></div>; }

export default App;
