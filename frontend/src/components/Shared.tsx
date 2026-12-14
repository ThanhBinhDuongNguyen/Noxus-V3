import { useAnimate } from "motion/react-mini";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const [ref, animate] = useAnimate<HTMLDialogElement>();
  const reduced = useReducedMotion();
  const closing = useRef(false);
  async function close() {
    if (closing.current) return;
    closing.current = true;
    await animate(ref.current!, { opacity: 0 }, { duration: reduced ? 0 : 0.12 });
    onClose();
  }
  useEffect(() => { const dialog = ref.current!; dialog.showModal(); animate(dialog, { opacity: [0, 1] }, { duration: reduced ? 0 : 0.2 }); return () => dialog.close(); }, [animate, ref, reduced]);
  return <dialog ref={ref} onCancel={event => { event.preventDefault(); void close(); }} aria-label={title} className="rounded-2xl w-[calc(100%-2rem)] max-w-4xl p-0 shadow-2xl max-h-[90vh] backdrop:bg-ink-950/50">
    <div className="flex items-center justify-between p-5 border-b border-ink-200 sticky top-0 bg-white z-10"><h2 className="text-lg">{title}</h2><button className="btn-ghost p-2" aria-label="Đóng chi tiết" onClick={() => void close()}><X size={20}/></button></div>
    <div className="p-5 space-y-5">{children}</div>
  </dialog>;
}
export function Table({ headers, children, empty }: { headers: string[]; children: ReactNode; empty?: boolean }) {
  return <div className="card overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm text-left">
        <thead className="bg-ink-50 text-ink-500"><tr>{headers.map(h => <th key={h} scope="col" className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-ink-100">{!empty && children}</tbody>
      </table>
    </div>
    {empty && <p className="px-5 py-10 text-center text-sm text-ink-500">Chưa có dữ liệu trong phạm vi này.</p>}
  </div>;
}
export function Badge({ children }: { children: ReactNode }) { return <span className="badge bg-ink-50 text-ink-700 normal-case inline-flex whitespace-nowrap shrink-0 w-max">{children}</span>; }
export function Stats({ items }: { items: { label: string; value: string | number }[] }) {
  return <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">{items.map(x => <div key={x.label} className="card p-5"><p className="text-xs text-ink-500">{x.label}</p><p className="text-2xl font-semibold mt-2 text-ink-900">{x.value}</p></div>)}</div>;
}
export type Run = (work: () => Promise<unknown>, message?: string) => Promise<void>;
