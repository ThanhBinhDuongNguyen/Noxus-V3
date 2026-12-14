import {accessCanWrite} from "./access/AccessShell";
import { m, LazyMotion, domAnimation, MotionConfig } from "motion/react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Boxes, ClipboardList, FileInput, FileWarning, Layers, LogOut, Menu, RefreshCw, Settings, ShoppingCart, X } from 'lucide-react';
import { ApiError, api, scoped } from '@/lib/api';
import { ToastProvider, useToast } from '@/components/ui/Toast';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { OrdersView, OrderDetail } from '@/pages/Orders';
import { ImportsView } from '@/pages/Imports';
import { CasesView } from '@/pages/Cases';
import { CatalogView, ReportsView, SettingsView } from '@/pages/Workspace';
import type { Session, Workspace } from '@/types';

const pages = [
  { id: 'orders', title: 'Đơn hàng', sub: 'Tiếp nhận và điều phối đơn theo kênh, shop', icon: ShoppingCart },
  { id: 'allocation', title: 'Hàng chờ & phân bổ', sub: 'Ánh xạ, kiểm tra khả dụng và giữ tồn', icon: Boxes },
  { id: 'imports', title: 'Nhập dữ liệu', sub: 'Kiểm tra trước khi ghi nhận · Lịch sử batch', icon: FileInput },
  { id: 'cases', title: 'Hồ sơ ngoại lệ', sub: 'Nhận việc, phê duyệt và xác minh kết quả', icon: FileWarning },
  { id: 'catalog', title: 'Catalog & tồn tối thiểu', sub: 'SKU, ánh xạ kênh và Inventory Lite', icon: Layers },
  { id: 'reports', title: 'Báo cáo OMS', sub: 'Kết quả theo kỳ và phạm vi nguồn', icon: ClipboardList },
  { id: 'settings', title: 'Cấu hình & lịch sử', sub: 'Nguồn local, checkpoint và nhật ký nghiệp vụ', icon: Settings },
] as const;
type Page = typeof pages[number]['id'];

const DEMO_ACCOUNTS = [
  { id: 'admin', name: 'Quản trị local', role: 'admin', note: 'Toàn quyền cấu hình, catalog, đơn hàng' },
  { id: 'checker', name: 'Người kiểm duyệt', role: 'checker', note: 'Phê duyệt case, đối chiếu freeze' },
  { id: 'ops', name: 'Vận hành 1', role: 'ops', note: 'Xử lý đơn, nhập đơn, đề xuất case (ID riêng)' },
  { id: 'ops2', name: 'Vận hành 2', role: 'ops', note: 'Cùng vai trò ops, ID & audit tách biệt' },
  { id: 'viewer', name: 'Chỉ xem', role: 'viewer', note: 'Chỉ xem dữ liệu & báo cáo, không ghi/xuất' },
  { id: 'shopb', name: 'Người xem shop B', role: 'viewer', note: 'Kiểm thử phân tách phạm vi SHOP-B' },
] as const;

function safeReturnUrl(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/login')) return '/';
  return raw;
}

function pageFromLocation(): Page {
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
  const found = pages.find(p => p.id === path);
  if (found) return found.id;
  const q = new URLSearchParams(window.location.search).get('page');
  return pages.find(p => p.id === q)?.id ?? 'orders';
}

function Login({ onLogin, notice, bootError, onRetry }: { onLogin: () => void; notice?: string; bootError?: string; onRetry?: () => void }) {
  const [username, setUsername] = useState('admin'); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try { await api('/login', { username: username.trim(), password }); onLogin(); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Không kết nối được API local tại cổng 5080.'); }
    finally { setBusy(false); }
  }
  function fillDemo(id: string) {
    setUsername(id);
    setPassword('LocalOms!2026');
    setError('');
  }
  return <main className="min-h-screen grid place-items-center p-6 bg-ink-50">
    <div className="w-full max-w-4xl grid gap-6 md:grid-cols-[1fr_1.05fr] items-start">
      <form onSubmit={submit} className="card p-8 w-full space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-600 text-white grid place-items-center shrink-0"><Boxes size={24} /></div>
          <div><h1 className="text-xl">NexusOMS Local</h1><p className="text-sm text-ink-500">Đăng nhập độc lập · Dữ liệu lưu cục bộ</p></div>
        </div>
        {bootError && <div role="alert" className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800 flex items-center justify-between gap-2"><span>{bootError}</span>{onRetry && <button type="button" className="underline font-medium shrink-0" onClick={onRetry}>Thử lại</button>}</div>}
        {notice && <div role="status" className="rounded-lg bg-brand-50 border border-brand-200 p-3 text-sm text-brand-700">{notice}</div>}
        <label className="block text-sm font-medium text-ink-700">Tài khoản<input className="input mt-1.5" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} required /></label>
        <label className="block text-sm font-medium text-ink-700">Mật khẩu<input type="password" className="input mt-1.5" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
        {error && <p role="alert" className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
      </form>
      <section className="card p-6 w-full space-y-4">
        <div>
          <h2 className="text-base">Tài khoản demo (Local)</h2>
          <p className="text-xs text-ink-500 mt-1">Mật khẩu chung: <code className="font-mono font-semibold text-ink-800 select-all">LocalOms!2026</code></p>
        </div>
        <div className="space-y-2">
          {DEMO_ACCOUNTS.map(acc => (
            <div key={acc.id} className="flex items-center justify-between gap-3 rounded-lg border border-ink-200 bg-ink-50/60 px-3.5 py-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-ink-900">{acc.id}</span>
                  <span className="rounded-full bg-white border border-ink-200 px-2 py-0.5 text-[11px] font-medium text-ink-600">{acc.role}</span>
                </div>
                <p className="text-xs text-ink-500 truncate mt-0.5">{acc.name} · {acc.note}</p>
              </div>
              <button type="button" onClick={() => fillDemo(acc.id)} className="btn-secondary shrink-0 px-3 py-1.5 text-xs">Điền</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  </main>;
}
function AppInner() {
  const toast = useToast(); const [session, setSession] = useState<Session | null>(null);
  const [booting, setBooting] = useState(true); const [bootError, setBootError] = useState(''); const [authNotice, setAuthNotice] = useState('');
  const [shopId, setShopId] = useState(''); const [data, setData] = useState<Workspace | null>(null);
  const [page, setPage] = useState<Page>(() => pageFromLocation()); const [search, setSearch] = useState('');
  const [selected, setSelected] = useState('');
  const mobileNav = useRef<HTMLDialogElement>(null);
  const [loading, setLoading] = useState(false); const [dataError, setDataError] = useState(''); const generation = useRef(0);
  const loadSession = useCallback(async () => {
    setBootError('');
    try {
      const result = await api<Session>('/session');
      setSession(accessCanWrite()?result:{...result,user:{...result.user,role:"viewer",permissions:(result.user.permissions??[]).filter(x=>x==="read"||x.endsWith(".read"))}});
      setShopId(prev => (prev && result.shops.some(s => s.id === prev) ? prev : result.shops[0]?.id || ''));
      setAuthNotice('');
      if (window.location.pathname === '/login') {
        const target = safeReturnUrl(new URLSearchParams(window.location.search).get('returnUrl'));
        window.history.replaceState(null, '', target);
        setPage(pageFromLocation());
      }
    }
    catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        window.dispatchEvent(new Event("prototype-session-expired"));
        if (window.location.pathname !== '/login') {
          const ret = window.location.pathname + window.location.search;
          window.history.replaceState(null, '', '/login' + (ret && ret !== '/' ? '?returnUrl=' + encodeURIComponent(ret) : ''));
        }
      } else {
        setBootError('Chưa kết nối được API local. Kiểm tra tiến trình tại cổng 5080.');
      }
      setSession(null);
    }
    finally { setBooting(false); }
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('expired') === '1') setAuthNotice('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    else if (params.get('loggedOut') === '1') setAuthNotice('Đã đăng xuất khỏi phiên làm việc.');
    void loadSession();
  }, [loadSession]);
  useEffect(() => {
    const onPop = () => { if (window.location.pathname !== '/login') setPage(pageFromLocation()); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const refresh = useCallback(async () => {
    if (!shopId) return;
    const current = ++generation.current; setLoading(true); setDataError('');
    try { const result = await api<Workspace>(scoped('/workspace', shopId)); if (current === generation.current) setData(result); }
    catch (e) {
      if (current === generation.current) {
        setDataError(e instanceof Error ? e.message : 'Không tải được dữ liệu.');
        if (e instanceof ApiError && e.status === 401) {
        window.dispatchEvent(new Event("prototype-session-expired"));
          const ret = window.location.pathname + window.location.search;
          window.history.replaceState(null, '', '/login?expired=1' + (ret && ret !== '/login' ? '&returnUrl=' + encodeURIComponent(ret) : ''));
          setAuthNotice('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
          setSession(null); setData(null);
        }
      }
    }
    finally { if (current === generation.current) setLoading(false); }
  }, [shopId]);
  useEffect(() => { setData(null); setSelected(''); void refresh(); }, [refresh]);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => { if (desktop.matches) mobileNav.current?.close(); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);
  async function run(work: () => Promise<unknown>, message = 'Đã ghi nhận.') {
    try { await work(); await refresh(); toast(message); }
    catch (e) { toast(e instanceof Error ? e.message : 'Thao tác thất bại.', 'error'); await refresh(); }
  }
  if (booting) return <div className="p-12 text-center" role="status">Đang kiểm tra phiên local…</div>;
  if (!session) return <Login onLogin={loadSession} notice={authNotice} bootError={bootError} onRetry={loadSession} />;
  const meta = pages.find(p => p.id === page)!; const order = data?.orders.find(o => o.id === selected);
  const changePage = (next: Page) => { setPage(next); setSearch(''); mobileNav.current?.close(); window.history.pushState(null,'',next==='orders'?'/':'/'+next); };
  const navigation = (isMobile: boolean) => <>
    <div className="oms-sidebar-brand">
      <span className="oms-brand-mark" aria-hidden="true">N</span>
      <div><strong>NexusOMS</strong><p>Điều phối đơn hàng</p></div>
      {isMobile && <button className="oms-menu-close" aria-label="Đóng menu" onClick={() => mobileNav.current?.close()}><X size={20}/></button>}
    </div>
    <nav aria-label="Điều hướng chính" className="oms-navigation">
      {pages.map(p => <button key={p.id} onClick={() => changePage(p.id)} aria-current={page === p.id ? 'page' : undefined}><p.icon size={20} aria-hidden="true"/>{p.title}</button>)}
    </nav>
    <div className="oms-sidebar-account">
      <div><p>{session.user.name}</p><small>{session.user.role}</small></div>
      <button className="oms-menu-close" aria-label="Đăng xuất" onClick={() => run(async () => { await api('/logout', {}); window.history.replaceState(null,'','/login?loggedOut=1');setAuthNotice('Đã đăng xuất khỏi phiên làm việc.'); setSession(null); setData(null); setShopId(''); })}><LogOut size={18}/></button>
    </div>
  </>;
  return <div className="oms-shell">
    <aside className="oms-sidebar hidden lg:flex">{navigation(false)}</aside>
    <dialog ref={mobileNav} id="oms-mobile-nav" aria-label="Điều hướng OMS" className="oms-sidebar oms-mobile-nav">
      {navigation(true)}
    </dialog>
    <div className="min-w-0 flex-1">
      <header className="oms-topbar">
        <button className="btn-secondary oms-topbar-icon lg:hidden" aria-label="Mở menu" aria-haspopup="dialog" aria-controls="oms-mobile-nav" onClick={() => mobileNav.current?.showModal()}><Menu size={20}/></button>
        <span>OMS · Điều phối đơn hàng</span>
        <button className="btn-secondary oms-topbar-icon ml-auto" aria-label="Tải lại dữ liệu" onClick={refresh} disabled={loading}><RefreshCw size={16} className={loading ? 'animate-spin' : ''}/></button>
      </header>
      <m.main key={page} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }} className="oms-main">
        <div><h1 className="oms-page-title">{meta.title}</h1><p className="text-sm text-ink-500 mt-1">{meta.sub}</p></div>
        <div className="oms-scope" aria-label="Phạm vi vận hành">
          <label>Shop<select aria-label="Phạm vi shop" className="input" value={shopId} onChange={e => setShopId(e.target.value)}>{session.shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          {data && <>
            <span>Kênh <strong>{data.shop.channel}</strong></span>
            <span>Kho <strong>{data.shop.warehouseId}</strong></span>
            <span className={`badge normal-case ${data.settings.frozen ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'}`}>{data.settings.frozen ? 'Nguồn đang freeze' : 'Inventory Lite đang hoạt động'}</span>
          </>}
        </div>
        {dataError && <div className="bg-rose-50 text-rose-700 p-4 rounded-xl" role="alert">{dataError}</div>}
        {!data ? <p role="status">{loading ? 'Đang tải dữ liệu…' : 'Chưa có dữ liệu để hiển thị.'}</p> : <>
          {(page === 'orders' || page === 'allocation') && <OrdersView data={data} search={search} setSearch={setSearch} allocation={page === 'allocation'} onOpen={setSelected} onImport={() => changePage('imports')}/>}
          {page === 'imports' && <ImportsView key={shopId} data={data} user={session.user} refresh={refresh}/>}
          {page === 'cases' && <CasesView data={data} user={session.user} run={run} onOpen={setSelected}/>}
          {page === 'catalog' && <CatalogView data={data} user={session.user} run={run} onImport={() => changePage('imports')}/>}
          {page === 'reports' && <ReportsView key={shopId} shopId={shopId} user={session.user}/>}
          {page === 'settings' && <SettingsView data={data} user={session.user} run={run}/>}
          {order && <OrderDetail key={order.id} order={order} data={data} user={session.user} run={run} onClose={() => setSelected('')}/>}
        </>}
      </m.main>
    </div>
  </div>;
}
export default function App() { return <ErrorBoundary><ToastProvider><MotionConfig reducedMotion="user"><LazyMotion features={domAnimation}><AppInner/></LazyMotion></MotionConfig></ToastProvider></ErrorBoundary>; }
