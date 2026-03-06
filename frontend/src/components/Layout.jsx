import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Layout() {
  const { user, logout, can } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/login') }

  const menu = [
    { to: '/',           icon: '📊', label: 'Tổng quan', exact: true, show: true },
    { to: '/properties', icon: '🏠', label: 'BĐS',        show: true },
    { to: '/contracts',  icon: '📄', label: 'Hợp đồng',   show: true },
    { to: '/bills',      icon: '💰', label: 'Hóa đơn',    show: true },
    { to: '/tenants',    icon: '👤', label: 'Khách',       show: true },
    { to: '/users',      icon: '👥', label: 'Users',       show: user?.role === 'admin' },
    { to: '/settings',   icon: '⚙️',  label: 'Cài đặt',   show: can('manage_settings') },
  ].filter(m => m.show)

  const roleColor = { admin: 'bg-red-100 text-red-600', manager: 'bg-blue-100 text-blue-600', viewer: 'bg-gray-100 text-gray-600' }
  const roleLabel = { admin: 'Admin', manager: 'Quản lý', viewer: 'Xem' }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-blue-700 text-white px-4 py-2.5 flex items-center gap-2 shadow-md flex-shrink-0">
        <span className="text-xl">🏘️</span>
        <div className="flex-1">
          <h1 className="font-bold text-sm leading-tight">Rental</h1>
          <p className="text-blue-300 text-xs leading-tight">Quản lý nhà cho thuê</p>
        </div>
        {user && (
          <div className="flex items-center gap-2">
            <div className="text-right">
              <p className="text-xs font-medium text-white leading-tight">{user.full_name}</p>
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${roleColor[user.role]}`}>
                {roleLabel[user.role]}
              </span>
            </div>
            <button onClick={handleLogout}
              className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-sm hover:bg-blue-500 active:scale-95 transition-transform"
              title="Đăng xuất">
              🚪
            </button>
          </div>
        )}
      </header>

      {/* Content */}
      <main className="flex-1 overflow-auto pb-20">
        <Outlet />
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex z-50 shadow-lg">
        {menu.map(item => (
          <NavLink key={item.to} to={item.to} end={item.exact}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center py-2 text-xs transition-colors relative ${isActive ? 'text-blue-600' : 'text-gray-400'}`
            }>
            {({ isActive }) => (<>
              <span className={`text-lg leading-none mb-0.5 transition-transform ${isActive ? 'scale-110' : ''}`}>{item.icon}</span>
              <span className={`text-xs ${isActive ? 'font-semibold' : ''}`}>{item.label}</span>
              {isActive && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-blue-600 rounded-full" />}
            </>)}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
