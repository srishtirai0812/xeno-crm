import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {

LayoutDashboard,

Users,

Filter,

Megaphone,

Sparkles,

LogOut,

Menu,

X,

ChevronRight,

Bell,

Moon,

Sun

}

from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ShoppingBag } from 'lucide-react';

const navItems = [
  { to: '/',          icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/customers', icon: Users,           label: 'Customers' },
  { to: '/segments',  icon: Filter,          label: 'Segments' },
  { to: '/campaigns', icon: Megaphone,       label: 'Campaigns' },
  { to: '/ai-studio', icon: Sparkles,        label: 'AI Studio' },
  { to: '/orders',    icon: ShoppingBag,     label: 'Orders' }
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [theme, setTheme] = useState(

localStorage.getItem('theme')

||

'light'

);
useEffect(()=>{

if(theme==='dark'){

document.documentElement.classList.add(

'dark'

);

}

else{

document.documentElement.classList.remove(

'dark'

);

}

localStorage.setItem(

'theme',

theme

);

},[theme]);
  const handleLogout = () => { logout(); navigate('/login'); };

  return (
<div
className="

flex

h-screen

overflow-hidden

bg-gray-50

dark:bg-gray-900

text-gray-900

dark:text-white

transition-colors

duration-300

"
>      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-60' : 'w-16'} transition-all duration-200 bg-xeno-950 flex flex-col flex-shrink-0`}>
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-xeno-800">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-xeno-500 rounded-lg flex items-center justify-center">
                <Sparkles size={14} className="text-white" />
              </div>
              <span className="text-white font-bold text-lg tracking-tight">Xeno CRM</span>
            </div>
          )}
          <button onClick={() => setSidebarOpen(p => !p)} className="text-xeno-400 hover:text-white transition-colors p-1 rounded">
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-4 space-y-1">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-xeno-700 text-white'
                    : 'text-xeno-300 hover:bg-xeno-800 hover:text-white'
                }`
              }
            >
              <Icon size={18} className="flex-shrink-0" />
              {sidebarOpen && <span>{label}</span>}
              {sidebarOpen && to === '/ai-studio' && (
                <span className="ml-auto bg-xeno-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">AI</span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="border-t border-xeno-800 p-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-xeno-600 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs font-bold">{user?.name?.[0]?.toUpperCase()}</span>
            </div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-white text-xs font-medium truncate">{user?.name}</p>
                <p className="text-xeno-400 text-[11px] truncate">{user?.role}</p>
              </div>
            )}
            {sidebarOpen && (
              <button onClick={handleLogout} className="text-xeno-400 hover:text-red-400 transition-colors">
                <LogOut size={15} />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        {/* Top bar */}
<header

className="

bg-white

dark:bg-gray-800

border-b

border-gray-200

dark:border-gray-700

px-6

h-16

flex

items-center

justify-between

sticky

top-0

z-10

"

>          <div className="flex items-center gap-2 text-sm text-gray-500">
            <ChevronRight size={14} />
<span

className="

font-medium

text-gray-900

dark:text-white

"

>              {navItems.find(n => n.to === window.location.pathname)?.label || 'Dashboard'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button

onClick={()=>

setTheme(

theme==='dark'

?

'light'

:

'dark'

)

}

className="

p-2

rounded-lg

hover:bg-gray-100

dark:hover:bg-gray-700

transition

"

>

{

theme==='dark'

?

<Sun size={18}/>

:

<Moon size={18}/>

}

</button>
            <button className="

relative

p-2

text-gray-400

dark:text-gray-300

hover:text-gray-600

dark:hover:text-white

hover:bg-gray-100

dark:hover:bg-gray-700

rounded-lg

"
>
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-xeno-500 rounded-full" />
            </button>
<div

className="

w-8

h-8

bg-xeno-100

dark:bg-gray-700

rounded-full

flex

items-center

justify-center

"

>              <span className="text-xeno-700 text-xs font-bold">{user?.name?.[0]?.toUpperCase()}</span>
            </div>
          </div>
        </header>

        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
