import { useEffect, useState } from 'react';
import { ArrowUpRight, LockKeyhole } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Brand from '../components/layout/Brand.jsx';
import Button from '../components/common/Button.jsx';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import DiagnosticScene from '../components/visuals/DiagnosticScene.jsx';
import KashmirLandscape from '../components/visuals/KashmirLandscape.jsx';
import { uiConfig } from '../config/ui.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api, errorMessage } from '../api.js';
import DemoLoginPicker from '../components/auth/DemoLoginPicker.jsx';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoBranchId, setDemoBranchId] = useState('main');
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    let active = true;
    api('/health').then(data => {
      if (active && data?.branchId) setDemoBranchId(data.branchId);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login({ email, password });
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-screen">
      <section className="login-story">
        <Brand />
        <div className="story-copy">
          <span className="story-kicker"><i /> CENTRE OPERATIONS</span>
          <h1>Precision,<br />with a human touch.</h1>
          <p>{uiConfig.brand.name} brings your daily work into focus, from patient registration to the lab bench.</p>
        </div>
        <div className="story-scene-wrap">
          <KashmirLandscape variant="login" />
          <DiagnosticScene className="login-scene" />
          <div className="scene-caption"><span>01 / 04</span><span>CARE ROOTED IN KASHMIR</span></div>
        </div>
        <div className="story-footer"><span>DESIGNED FOR YOUR CENTRE</span><span>FOUNDED ON TRUST · BUILT FOR CARE</span></div>
      </section>

      <section className="login-side">
        <div className="login-card">
          <div className="login-mobile-brand"><Brand /></div>
          <span className="login-icon"><LockKeyhole size={17} /></span>
          <p className="eyebrow">SECURE STAFF ACCESS</p>
          <h2>Welcome back</h2>
          <p className="login-description">Sign in to your centre workspace.</p>
          <ErrorBanner>{error}</ErrorBanner>
          <form className="stack-form login-form" onSubmit={submit}>
            <label>Work email
              <input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} placeholder="you@kdl.in" />
            </label>
            <label>Password
              <input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter your password" />
            </label>
            {import.meta.env.DEV && <DemoLoginPicker branchId={demoBranchId} onChoose={accountEmail => { setEmail(accountEmail); setPassword(''); }} />}
            <Button type="submit" busy={busy} className="login-submit">Sign in <ArrowUpRight size={16} /></Button>
          </form>
          <p className="login-security"><LockKeyhole size={13} /> Your workspace is for authorised staff only.</p>
        </div>
        <div className="login-side-footer"><span>{uiConfig.brand.name}</span><span>CORE ERP · 01.0</span></div>
      </section>
    </main>
  );
}
