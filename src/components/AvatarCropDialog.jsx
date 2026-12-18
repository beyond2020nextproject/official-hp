import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { prepareAvatarImage } from '../lib/memberAvatar';

const VIEW = 256;

export default function AvatarCropDialog({ file, onConfirm, onCancel }) {
  const [source, setSource] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const viewport = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => setSource({ url, width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => setError('この端末では画像を読み込めませんでした。JPEGまたはPNGに変換して選び直してください。');
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const baseScale = source ? VIEW / Math.min(source.width, source.height) : 1;
  const renderedWidth = source ? source.width * baseScale * zoom : VIEW;
  const renderedHeight = source ? source.height * baseScale * zoom : VIEW;
  const maxX = Math.max(0, (renderedWidth - VIEW) / 2);
  const maxY = Math.max(0, (renderedHeight - VIEW) / 2);
  const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

  function move(dx, dy) {
    setOffset((current) => ({ x: clamp(current.x + dx, maxX), y: clamp(current.y + dy, maxY) }));
  }

  async function confirm() {
    if (!source || busy) return;
    setBusy(true);
    setError('');
    const scale = baseScale * zoom;
    const side = VIEW / scale;
    try {
      const imageData = await prepareAvatarImage(file, {
        x: (source.width - side) / 2 - offset.x / scale,
        y: (source.height - side) / 2 - offset.y / scale,
        size: side,
      });
      onConfirm(imageData);
    } catch (caught) {
      setError(caught.message === 'AVATAR_IMAGE_TOO_LARGE'
        ? '画像をアイコン用の容量まで小さくできませんでした。別の画像を試してください。'
        : caught.message === 'AVATAR_IMAGE_FORMAT_UNSUPPORTED'
          ? 'この端末で保存用画像を作成できませんでした。ブラウザーを更新して再度お試しください。'
        : '画像を変換できませんでした。別の画像を試してください。');
      setBusy(false);
    }
  }

  return createPortal(<div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4">
    <section role="dialog" aria-modal="true" aria-labelledby="avatar-crop-heading" className="max-h-[95vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 text-slate-800 shadow-xl sm:p-7">
      <h2 id="avatar-crop-heading" className="text-xl font-bold text-[#1c1e56]">アイコンの範囲を調整</h2>
      <p className="mt-2 text-sm text-slate-600">画像を動かして、丸の中に見せたい部分を合わせてください。</p>
      <div ref={viewport} tabIndex={0} role="img" aria-label="画像をドラッグして位置を調整。矢印キーでも移動できます" onKeyDown={(event) => {
        const steps = { ArrowLeft: [5, 0], ArrowRight: [-5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] };
        if (steps[event.key]) { event.preventDefault(); move(...steps[event.key]); }
      }} onPointerDown={(event) => {
        if (!source) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY };
      }} onPointerMove={(event) => {
        if (!drag.current || !viewport.current) return;
        const ratio = VIEW / viewport.current.getBoundingClientRect().width;
        move((event.clientX - drag.current.x) * ratio, (event.clientY - drag.current.y) * ratio);
        drag.current = { x: event.clientX, y: event.clientY };
      }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} className="relative mx-auto mt-5 aspect-square w-full max-w-64 touch-none overflow-hidden rounded-full bg-slate-100 outline-2 outline-offset-2 outline-[#1c1e56] select-none">
        {source && <img src={source.url} alt="" draggable="false" className="pointer-events-none absolute max-w-none select-none" style={{ width: `${renderedWidth / VIEW * 100}%`, height: `${renderedHeight / VIEW * 100}%`, left: `${50 + offset.x / VIEW * 100}%`, top: `${50 + offset.y / VIEW * 100}%`, transform: 'translate(-50%, -50%)' }} />}
      </div>
      <label className="mt-5 block text-sm font-medium text-slate-700">拡大・縮小
        <input type="range" min="1" max="3" step="0.05" value={zoom} onChange={(event) => {
          const next = Number(event.target.value);
          setZoom(next);
          setOffset((current) => ({
            x: clamp(current.x, Math.max(0, (source.width * baseScale * next - VIEW) / 2)),
            y: clamp(current.y, Math.max(0, (source.height * baseScale * next - VIEW) / 2)),
          }));
        }} disabled={!source || busy} className="mt-2 w-full accent-[#1c1e56]" />
      </label>
      <p className="mt-1 text-xs text-slate-500">{file.name}（{(file.size / 1024 / 1024).toFixed(2)} MB）</p>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={onCancel} disabled={busy} className="min-h-11 rounded-lg border border-slate-300 px-4 text-sm">キャンセル</button>
        <button type="button" onClick={confirm} disabled={!source || busy} className="min-h-11 rounded-lg bg-[#1c1e56] px-4 text-sm font-semibold text-white disabled:opacity-50">{busy ? '画像を準備中…' : 'この範囲にする'}</button>
      </div>
    </section>
  </div>, document.body);
}
