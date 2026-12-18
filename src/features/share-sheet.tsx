import { useMemo, useState } from 'react';
import { copyText } from '../lib/share';
import { buildShareUrl } from '../state/codec';
import type { CardState } from '../state/schema';

type Props = {
  card: CardState;
  onClose: () => void;
};

export function ShareSheet({ card, onClose }: Props) {
  const url = useMemo(() => buildShareUrl(card), [card]);
  const [copied, setCopied] = useState(false);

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
      await navigator.share({
        title: 'Only for you',
        ...(card.letter && card.text.trim() ? { text: card.text } : {}),
        url,
      });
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

        <p className="share-hint">
          {card.letter
            ? '复制这条链接，发到微信里就能打开：她会先看到一封写给她的信，拆开后是这棵为她亮的树。'
            : '复制这条链接，发到微信里就能打开：她点开就是这棵为她亮的圣诞树。'}
        </p>

        <div className="share-actions">
          <button type="button" className="btn btn-primary" onClick={share}>
            系统分享
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            完成
          </button>
        </div>
      </div>
    </div>
  );
}
