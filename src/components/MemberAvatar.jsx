import { useEffect, useRef, useState } from 'react';
import { defaultAvatar, normalizeAvatar, readSharedAvatar } from '../lib/memberAvatar';

export default function MemberAvatar({ name, avatar, publicUid, updatedAt, className = 'h-16 w-16 text-2xl' }) {
  const element = useRef(null);
  const [loaded, setLoaded] = useState(null);
  const version = updatedAt?.seconds ? `${updatedAt.seconds}.${updatedAt.nanoseconds}` : '';

  useEffect(() => {
    if (!publicUid) return undefined;
    let cancelled = false;
    const load = () => readSharedAvatar(publicUid, version).then((value) => {
      if (!cancelled) setLoaded({ uid: publicUid, version, value });
    }).catch(() => {
      if (!cancelled) setLoaded({ uid: publicUid, version, value: { ...defaultAvatar } });
    });
    if (!('IntersectionObserver' in window)) {
      load();
      return () => { cancelled = true; };
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: '100px' });
    if (element.current) observer.observe(element.current);
    return () => { cancelled = true; observer.disconnect(); };
  }, [publicUid, version]);

  const current = normalizeAvatar(publicUid ? loaded?.uid === publicUid && loaded.version === version ? loaded.value : null : avatar);
  const label = current.kind === 'text' || current.kind === 'emoji' ? current.text : name?.trim().slice(0, 1) || 'B';
  return <span ref={element} className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold text-[#1c1e56] ${className}`} style={{ backgroundColor: current.color }} aria-hidden="true">
    {current.kind === 'image' && current.imageData ? <img src={current.imageData} alt="" className="h-full w-full object-cover" /> : label}
  </span>;
}
