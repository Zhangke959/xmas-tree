import { useEffect, useMemo, useRef, useState } from 'react';
import { buildPoster } from '../lib/poster';
import { copyText } from '../lib/share';
import { buildShareUrl } from '../state/codec';
import type { CardState } from '../state/schema';

type Props = {
  card: CardState;
  /** Frozen scene snapshot as a data URL. */
  snapshot: () => string;
  onClose: () => void;
};

export function ShareSheet({ card, snapshot, onClose }: Props) {
  const url = useMemo(() => buildShareUrl(card), [card]);
  const [copied, setCopied] = useState(false);
  const [poster, setPoster] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    setPoster(null);
    setFailed(false);
    buildPoster({
      to: card.to,
      from: card.from,
      text: card.text,
      image: snapshot(),
      url,
    })
      .then((value) => {
        if (mounted.current) setPoster(value);
      })
      .catch(() => {
        if (mounted.current) setFailed(true);
      });
    return () => {
      mounted.current = false;
    };
  }, [card, snapshot, url]);

  const copy = async () => {
    const ok = await copyText(url);
    setCopied(ok);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const share = async () => {
    if (!navigator.share) {
      void copy();
      return;
    }
    try {
      await navigator.share({ title: 'Only for you', text: card.text, url });
    } catch {
      /* the user cancelled the system sheet */
    }
  };

  return (
    <div className="mask" role="dialog" aria-label="分享">
      <div className="share">
        <header className="share-head">
          <h2>把这棵树送出去</h2>
          <button type="button" className="share-close" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </header>

        <div className="share-link">
          <input readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
          <button type="button" className="btn btn-ghost" onClick={copy}>
            {copied ? '已复制' : '复制'}
          </button>
        </div>

        <div className="share-poster">
          {poster ? (
            <img src={poster} alt="圣诞树海报" />
          ) : (
            <div className="share-poster-placeholder">{failed ? '海报生成失败' : '正在生成海报…'}</div>
          )}
        </div>

        <p className="share-hint">微信里直接粘贴链接就能打开；海报适合发朋友圈或群聊。</p>

        <div className="share-actions">
          {poster ? (
            <a className="btn btn-primary" href={poster} download="christmas-tree.jpg">
              保存海报
            </a>
          ) : null}
          <button type="button" className="btn btn-ghost" onClick={share}>
            系统分享
          </button>
        </div>
      </div>
    </div>
  );
}
