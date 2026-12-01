import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, MapPin } from 'lucide-react';
import api from '../services/api';

type Slot = { id: string; startsAt: string; endsAt: string; booking: { id: string; activityName: string; location: string } };
const pad = (n: number) => String(n).padStart(2, '0');
const bangkokDay = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
const time = (value: string) => new Date(value).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'short', timeStyle: 'short' });
export default function PhotographySchedule({ open }: { open: (id: string) => void }) {
  const [month, setMonth] = useState(() => bangkokDay().slice(0, 7));
  const [selected, setSelected] = useState(bangkokDay);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading');
  useEffect(() => {
    const controller = new AbortController();
    api.get<Slot[]>('/photography/schedule', { params: { month }, signal: controller.signal }).then(r => { setSlots(r.data); setState('ready'); }).catch(() => { if (!controller.signal.aborted) setState('error'); });
    return () => controller.abort();
  }, [month]);
  const [year, m] = month.split('-').map(Number);
  const first = new Date(Date.UTC(year, m - 1, 1));
  const days = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7;
  const matches = (key: string) => { const start = new Date(`${key}T00:00:00+07:00`).getTime(); return slots.filter(s => new Date(s.startsAt).getTime() < start + 86400000 && new Date(s.endsAt).getTime() > start); };
  const move = (delta: number) => { const next = new Date(Date.UTC(year, m - 1 + delta, 1)); const key = `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}`; setState('loading'); setSlots([]); setMonth(key); setSelected(`${key}-01`); };
  return <section className="rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6 space-y-4">
    <div className="flex items-center gap-3"><div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700"><CalendarDays size={22} /></div><div><h2 className="font-black text-emerald-950">ปฏิทินงานช่างภาพ</h2><p className="text-xs text-gray-500">งานที่อนุมัติแล้ว · เวลาไทย</p></div></div>
    <div className="flex items-center justify-between rounded-2xl bg-emerald-50 p-2"><button aria-label="เดือนก่อน" onClick={() => move(-1)} className="rounded-xl p-2 text-emerald-800"><ChevronLeft size={20} /></button><strong className="text-emerald-900">{first.toLocaleDateString('th-TH', { timeZone: 'UTC', month: 'long', year: 'numeric' })}</strong><button aria-label="เดือนถัดไป" onClick={() => move(1)} className="rounded-xl p-2 text-emerald-800"><ChevronRight size={20} /></button></div>
    <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500">{['จ','อ','พ','พฤ','ศ','ส','อา'].map((v,i) => <div key={i} className="py-2 font-bold">{v}</div>)}{Array.from({length: offset}, (_,i) => <div key={`e${i}`} />)}{Array.from({length: days}, (_,i) => { const key = `${month}-${pad(i+1)}`; const count = matches(key).length; return <button key={key} type="button" onClick={() => setSelected(key)} aria-label={`${key} มีงาน ${count} รายการ`} className={`min-h-12 rounded-xl py-2 font-bold ${selected === key ? 'bg-emerald-700 text-white' : 'bg-slate-50 text-gray-700 hover:bg-emerald-50'}`}>{i+1}<span className={`mx-auto mt-1 block h-1.5 w-1.5 rounded-full ${count ? (selected === key ? 'bg-white' : 'bg-amber-500') : 'bg-transparent'}`} /></button>; })}</div>
    {state === 'loading' ? <p>กำลังโหลดปฏิทิน…</p> : state === 'error' ? <p role="alert">โหลดปฏิทินไม่สำเร็จ ลองเปลี่ยนเดือนอีกครั้ง</p> : <div><h3 className="font-bold text-gray-800">งานวันที่ {new Date(`${selected}T00:00:00+07:00`).toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'long' })}</h3>{matches(selected).length ? <div className="mt-3 space-y-2">{matches(selected).map(s => <button key={s.id} type="button" onClick={() => open(s.booking.id)} className="block w-full rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3 text-left"><strong className="text-emerald-900">{s.booking.activityName}</strong><p className="mt-1 text-xs text-gray-600">{time(s.startsAt)} – {time(s.endsAt)}</p><p className="mt-1 flex items-center gap-1 text-xs text-gray-600"><MapPin size={13} />{s.booking.location}</p></button>)}</div> : <p className="mt-2 text-sm text-gray-500">ไม่มีงานในวันนี้</p>}</div>}
  </section>;
}
