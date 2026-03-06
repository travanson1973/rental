import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'

function StatCard({ icon, label, value, sub, color, to }) {
  const card = (
    <div className={`bg-white rounded-2xl p-4 shadow-sm border-l-4 ${color} active:scale-95 transition-transform`}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-2xl">{icon}</span>
        {sub && <span className="text-xs text-gray-400">{sub}</span>}
      </div>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  )
  return to ? <Link to={to}>{card}</Link> : card
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const month = new Date().toISOString().slice(0, 7)

  useEffect(() => {
    api.get(`/bills/stats/summary?month=${month}`).then(r => setStats(r.data)).catch(() => {})
  }, [])

  if (!stats) return (
    <div className="flex items-center justify-center h-48">
      <div className="flex flex-col items-center gap-2 text-gray-400">
        <div className="w-8 h-8 border-2 border-blue-300 border-t-blue-600 rounded-full animate-spin" />
        <span className="text-sm">Đang tải...</span>
      </div>
    </div>
  )

  const fmt = n => Number(n||0).toLocaleString('vi-VN')
  const now = new Date()
  const monthLabel = `Tháng ${now.getMonth()+1}/${now.getFullYear()}`

  return (
    <div className="px-4 pt-4 pb-2">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Xin chào! 👋</h2>
          <p className="text-xs text-gray-400">{monthLabel}</p>
        </div>
        <div className="bg-blue-50 rounded-xl px-3 py-1.5 text-center">
          <p className="text-xs text-blue-600 font-medium">Tỷ lệ lấp đầy</p>
          <p className="text-xl font-bold text-blue-700">
            {stats.totalRooms ? Math.round(stats.occupied/stats.totalRooms*100) : 0}%
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <StatCard icon="🏠" label="Tổng phòng" value={stats.totalRooms} color="border-blue-400" to="/properties" />
        <StatCard icon="✅" label="Đang thuê" value={stats.occupied} color="border-green-400" to="/contracts" />
        <StatCard icon="🔓" label="Còn trống" value={stats.available} color="border-yellow-400" to="/properties" />
        <StatCard icon="💳" label="Chưa thu" value={`${fmt(stats.pending)}đ`} sub={monthLabel} color="border-red-300" to="/bills" />
      </div>

      {/* Revenue Card */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-500 rounded-2xl p-4 text-white mb-4 shadow">
        <p className="text-blue-200 text-xs mb-1">Doanh thu đã thu — {monthLabel}</p>
        <p className="text-3xl font-bold">{fmt(stats.revenue)}<span className="text-lg font-normal">đ</span></p>
        <div className="mt-2 bg-white bg-opacity-20 rounded-full h-1.5">
          <div className="bg-white rounded-full h-1.5 transition-all"
            style={{ width: `${Math.min(100, stats.revenue / Math.max(stats.revenue + stats.pending, 1) * 100)}%` }} />
        </div>
        <p className="text-blue-200 text-xs mt-1">Còn {fmt(stats.pending)}đ chưa thu</p>
      </div>

      {/* Expiring Contracts */}
      {stats.expiringContracts?.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-orange-500">🔔</span>
            <p className="font-semibold text-orange-700 text-sm">Hợp đồng sắp hết hạn</p>
            <span className="ml-auto bg-orange-200 text-orange-700 text-xs px-2 py-0.5 rounded-full">{stats.expiringContracts.length}</span>
          </div>
          <div className="space-y-2">
            {stats.expiringContracts.map(c => (
              <div key={c.id} className="bg-white rounded-xl p-3 flex justify-between items-center">
                <div>
                  <p className="font-medium text-sm text-gray-800">{c.tenant_name}</p>
                  <p className="text-xs text-gray-400">{c.property_name}{c.room_number ? ` · P.${c.room_number}` : ''}</p>
                </div>
                <span className="text-red-500 text-xs font-semibold">{c.end_date}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Thao tác nhanh</p>
      <div className="grid grid-cols-3 gap-2 mb-4">
        {[
          { to: '/contracts', icon: '📄', label: 'Tạo HĐ' },
          { to: '/bills', icon: '💰', label: 'Lập HĐ' },
          { to: '/tenants', icon: '👤', label: 'Thêm KH' },
        ].map(a => (
          <Link key={a.to} to={a.to}
            className="bg-white rounded-2xl py-3 flex flex-col items-center gap-1 shadow-sm active:scale-95 transition-transform">
            <span className="text-2xl">{a.icon}</span>
            <span className="text-xs text-gray-600">{a.label}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
