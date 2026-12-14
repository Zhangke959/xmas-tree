import { useEffect, useRef, useState } from 'react';
import { checkStudioPassword, rememberStudioUnlock } from '../lib/gate';

export function Gate({ onUnlock }: { onUnlock: () => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = value.trim();
    if (busy || !input) return;
    setBusy(true);
    const ok = await checkStudioPassword(input);
    setBusy(false);
    if (ok) {
      rememberStudioUnlock();
      onUnlock();
      return;
    }
    setError('口令不对，再试一次');
    setValue('');
    inputRef.current?.focus();
  }

  return (
    <main className="gate">
      <div className="gate-glow" aria-hidden="true" />
      <form className="gate-card" onSubmit={submit}>
        <p className="gate-kicker">Only for you</p>
        <h1>做贺卡的地方</h1>
        <p className="gate-note">
          输入口令进来编辑。收到分享链接的朋友不需要口令，点开就能拆信封。
        </p>
        <label className="gate-field">
          <span>口令</span>
          <input
            ref={inputRef}
            type="password"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setError('');
            }}
            autoComplete="current-password"
            placeholder="✽ ✽ ✽ ✽"
          />
        </label>
        {error ? (
          <p className="gate-error" role="alert">
            {error}
          </p>
        ) : null}
        <button className="btn primary" type="submit" disabled={busy || !value.trim()}>
          {busy ? '验证中…' : '进去'}
        </button>
        <p className="gate-foot">7 天内在这台设备上不用再输。</p>
      </form>
    </main>
  );
}
