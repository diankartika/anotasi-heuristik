import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { CONSENT_CHECKBOX_LABEL, CONSENT_PARAGRAPHS, CONSENT_TITLE, CONSENT_VERSION } from '../config/consent';
import { giveConsent } from '../lib/api';

export function ConsentPage() {
  const { annotator, hasConsent, refresh } = useAuth();
  const navigate = useNavigate();
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (hasConsent) return <Navigate to="/" replace />;
  if (!annotator) return null; // ditangani ProtectedRoute

  const onAgree = async () => {
    setSaving(true);
    setError('');
    try {
      await giveConsent(annotator.email, CONSENT_VERSION);
      await refresh();
      navigate('/panduan', { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  };

  return (
    <div className="card narrow">
      <h1>{CONSENT_TITLE}</h1>
      {CONSENT_PARAGRAPHS.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <label className="checkbox">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
        <span>{CONSENT_CHECKBOX_LABEL}</span>
      </label>
      {error && <p className="field__error">{error}</p>}
      <button type="button" className="button button--primary" disabled={!checked || saving} onClick={onAgree}>
        {saving ? 'Menyimpan…' : 'Setuju dan lanjut'}
      </button>
    </div>
  );
}
