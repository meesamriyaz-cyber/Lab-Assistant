import { FlaskConical } from 'lucide-react';
import { uiConfig } from '../../config/ui.js';

export default function DemoLoginPicker({ branchId, onChoose }) {
  return (
    <section className="demo-login-picker" aria-label="Local demo accounts">
      <div className="demo-login-heading">
        <span className="demo-login-icon"><FlaskConical size={14} /></span>
        <div>
          <p>{uiConfig.demoLogin.eyebrow}</p>
          <span>{uiConfig.demoLogin.description}</span>
        </div>
      </div>
      <div className="demo-login-accounts">
        {uiConfig.demoLogin.accounts.map(account => (
          <button
            key={account.key}
            className="demo-login-account"
            type="button"
            onClick={() => onChoose(`demo.${account.key}.${branchId}@kdl.test`)}
          >
            {account.label}
          </button>
        ))}
      </div>
    </section>
  );
}
