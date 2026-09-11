import React, { useState } from 'react';
import { Modal, Input } from 'antd';

/**
 * Asks for a current 6-digit authenticator code before a sensitive change
 * (e.g. turning two-factor off). `onConfirm(code)` may throw — its message is
 * shown inline and the dialog stays open.
 */
export default function MfaCodeModal({ open, title, description, okText = 'Confirm', danger = false, onConfirm, onCancel }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const close = () => { setCode(''); setError(''); onCancel?.(); };

  const submit = async () => {
    if (!/^\d{6}$/.test(code)) { setError('Enter the 6-digit code from your authenticator app.'); return; }
    setBusy(true);
    setError('');
    try {
      await onConfirm(code);
      setCode('');
    } catch (e) {
      setError(e?.message || 'That code did not work.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      title={title}
      okText={okText}
      okButtonProps={{ danger, loading: busy, disabled: code.length !== 6 }}
      onOk={submit}
      onCancel={close}
      destroyOnHidden
    >
      {description && <div style={{ fontSize: 13, color: 'var(--fk-text-muted)', marginBottom: 12 }}>{description}</div>}
      <Input
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="123456"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
        onPressEnter={submit}
        style={{ fontFamily: 'var(--fk-font-mono)', letterSpacing: 4, fontSize: 18, textAlign: 'center' }}
      />
      {error && <div role="alert" style={{ color: 'var(--fk-danger)', fontSize: 12.5, marginTop: 8 }}>{error}</div>}
    </Modal>
  );
}
