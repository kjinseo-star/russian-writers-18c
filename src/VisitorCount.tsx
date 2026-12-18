import React, {useEffect, useState} from 'react';
import {h} from './i18n';

const namespace = 'writers18-1466247463';
const koreaDate = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Seoul'});

async function countVisitors(key: string): Promise<number> {
  const marker = namespace + (key === 'visitors' ? '-first' : '-day');
  let firstVisit = false;
  try {
    firstVisit = localStorage.getItem(marker) !== key;
  } catch {
    // Read only if browser storage is unavailable.
  }
  const operation = firstVisit ? 'hit' : 'get';
  const response = await fetch(
    `https://abacus.jasoncameron.dev/${operation}/${namespace}/${key}`,
    {cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000)}
  );
  if (!response.ok) throw new Error('Counter unavailable');
  const {value} = await response.json();
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid count');
  if (firstVisit) localStorage.setItem(marker, key);
  return value;
}

type Count = number | null | undefined;
function display(count: Count) {
  if (count === undefined) return '…';
  if (count === null) return <span>조회 불가</span>;
  return <b>{count.toLocaleString()}</b>;
}

export default function VisitorCount() {
  const [total, setTotal] = useState<Count>();
  const [today, setToday] = useState<Count>();
  const ref = React.useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const menu = ref.current?.closest('details');
    if (!menu) return;
    let date = '';
    let pending = false;
    function refresh() {
      if (pending || document.hidden) return;
      const day = koreaDate.format(new Date());
      if (day !== date) setToday(undefined);
      date = day;
      pending = true;
      const read = async () => {
        await Promise.all([
          countVisitors('visitors').then(setTotal).catch(() => setTotal(null)),
          countVisitors(day).then(setToday).catch(() => setToday(null))
        ]);
      };
      const request = navigator.locks ? navigator.locks.request(namespace, read) : read();
      void request.finally(() => { pending = false; });
    }
    function onOpen() { if (menu?.open) refresh(); }
    refresh();
    menu.addEventListener('toggle', onOpen);
    document.addEventListener('visibilitychange', refresh);
    const timer = window.setInterval(() => {
      if (date !== koreaDate.format(new Date())) refresh();
    }, 30000);
    return () => {
      clearInterval(timer);
      menu.removeEventListener('toggle', onOpen);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  if (typeof location === 'undefined' || location.hostname !== 'kjinseo-star.github.io' ||
      !location.pathname.startsWith('/russian-writers-18c/')) return null;
  return <p ref={ref} className="visitor-count">
    <strong>오늘 방문자 수</strong>{display(today)}
    <strong>누적 방문자 수</strong>{display(total)}
    <small>한국 시간 · 브라우저 기준 · 2026.12.18부터</small>
  </p>;
}
