import { useContext, useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, LogOut, MessageCircle, Package, PanelLeft, PiggyBank, RotateCcw, Settings, ShieldCheck, TriangleAlert, Users } from 'lucide-react'
import { UserCtx } from './Login'

const GROUPS = [
  ['Operate', [['/', 'Overview', LayoutDashboard], ['/chats', 'AI conversations', MessageCircle], ['/shipments', 'Shipments', Package], ['/ndr', 'NDR management', TriangleAlert], ['/review', 'Review and risk', ShieldCheck]]],
  ['Insight', [['/customers', 'Customers', Users], ['/analytics', 'Analytics', LayoutDashboard], ['/rto', 'RTO savings', PiggyBank]]],
  ['Manage', [['/team', 'Team and users', Users], ['/integrations', 'Integrations', Package], ['/activity', 'Activity log', ShieldCheck], ['/settings', 'Settings', Settings]]],
] as const

export function Shell({ children, error, onReset }: { children: ReactNode; error: string; onReset: () => void }) {
  const [mini, setMini] = useState(false), user = useContext(UserCtx)
  return <div className="shell"><nav className={`side ${mini ? 'mini' : ''}`} aria-label="Main">
    <button className="nav" onClick={() => setMini(!mini)} aria-label="Toggle sidebar" aria-expanded={!mini}><PanelLeft size={17} /><b className="lbl brand text-white">RESQ AI</b></button>
    {GROUPS.map(([g, items]) => <div key={g} className="contents"><h3>{g}</h3>{items.filter(([to]) => to === '/team' ? user?.role === 'admin' : to === '/activity' ? user?.role !== 'operator' : true).map(([to, label, I]) => <NavLink key={to} to={to} end={to === '/'} title={label} className={({ isActive }) => `nav ${isActive ? 'active' : ''}`}><I size={17} className="shrink-0" /><span className="lbl">{label}</span></NavLink>)}</div>)}
    <div className="md:mt-auto flex md:flex-col">
      <button className="nav" title="Reset demo data" onClick={onReset}><RotateCcw size={17} /><span className="lbl">Reset demo data</span></button>
      {user && <button className="nav" title="Sign out" onClick={user.signOut}><LogOut size={17} /><span className="lbl">Sign out {user.name} ({user.role})</span></button>}</div>
  </nav><main className="flex-1 min-w-0">{error && <p role="alert" className="m-3 card text-red-700">{error}</p>}{children}</main></div>
}
