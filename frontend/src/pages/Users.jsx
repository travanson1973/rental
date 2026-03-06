import { useEffect, useState } from 'react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'
import { Input, Select } from '../components/Field'

const EMPTY = { username: '', password: '', full_name: '', role: 'viewer', is_active: 1 }
const ROLES = { admin: { label: 'Quản trị viên', color: 'bg-red-100 text-red-700', icon: '👑' }, manager: { label: 'Quản lý', color: 'bg-blue-100 text-blue-700', icon: '🔧' }, viewer: { label: 'Xem', color: 'bg-gray-100 text-gray-600', icon: '👁️' } }

export default function Users() {
  const { user: me } = useAuth()
  const [list, setList] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [showPwd, setShowPwd] = useState(null) // user id đang reset pwd
  const [newPwd, setNewPwd] = useState('')
  const [showChangePwd, setShowChangePwd] = useState(false)
  const [changePwdForm, setChangePwdForm] = useState({ old_password: '', new_password: '' })
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  const load = () => api.get('/users').then(r => setList(r.data))
  useEffect(() => { load() }, [])

  const f = k => e => setForm({ ...form, [k]: e.target.value })

  const handleSubmit = async () => {
    setError('')
    try {
      if (editing) {
        await api.put(`/users/${editing}`, { full_name: form.full_name, role: form.role, is_active: Number(form.is_active) })
      } else {
        await api.post('/users', form)
      }
      setShowForm(false); setEditing(null); setForm(EMPTY); load()
    } catch (e) { setError(e.message) }
  }

  const handleEdit = u => {
    setForm({ username: u.username, password: '', full_name: u.full_name, role: u.role, is_active: u.is_active })
    setEditing(u.id); setShowForm(true)
  }

  const handleDelete = async id => {
    if (!confirm('Xóa tài khoản này?')) return
    try { await api.delete(`/users/${id}`); load() } catch(e) { alert(e.message) }
  }

  const handleResetPwd = async () => {
    if (!newPwd || newPwd.length < 6) return setError('Mật khẩu tối thiểu 6 ký tự')
    try {
      await api.put(`/users/${showPwd}/reset-password`, { new_password: newPwd })
      setShowPwd(null); setNewPwd(''); setMsg('Đặt lại mật khẩu thành công')
      setTimeout(() => setMsg(''), 3000)
    } catch(e) { setError(e.message) }
  }

  const handleChangePwd = async () => {
    setError('')
    try {
      await api.put('/auth/change-password', changePwdForm)
      setShowChangePwd(false); setChangePwdForm({ old_password: '', new_password: '' })
      setMsg('Đổi mật khẩu thành công'); setTimeout(() => setMsg(''), 3000)
    } catch(e) { setError(e.message) }
  }

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-800">👥 Người dùng</h2>
        <div className="flex gap-2">
          <button onClick={() => setShowChangePwd(true)}
            className="bg-gray-100 text-gray-700 px-3 py-2 rounded-xl text-sm active:scale-95 transition-transform">
            🔑 Đổi mật khẩu
          </button>
          <button onClick={() => { setForm(EMPTY); setEditing(null); setShowForm(true) }}
            className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium active:scale-95 transition-transform">
            + Thêm
          </button>
        </div>
      </div>

      {msg && <div className="bg-green-50 text-green-700 text-sm rounded-xl px-4 py-3 mb-4">✅ {msg}</div>}

      {/* Phân quyền legend */}
      <div className="bg-blue-50 rounded-2xl p-3 mb-4">
        <p className="text-xs font-semibold text-blue-700 mb-2">Phân quyền:</p>
        <div className="space-y-1">
          {Object.entries(ROLES).map(([k, v]) => (
            <div key={k} className="flex items-center gap-2 text-xs text-gray-600">
              <span>{v.icon}</span>
              <span className={`px-2 py-0.5 rounded-full text-xs ${v.color}`}>{v.label}</span>
              <span>—</span>
              <span>{k === 'admin' ? 'Toàn quyền, quản lý người dùng' : k === 'manager' ? 'Xem + tạo/sửa/xóa dữ liệu' : 'Chỉ xem, không chỉnh sửa'}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3 pb-4">
        {list.map(u => {
          const role = ROLES[u.role]
          const isMe = u.id === me?.id
          return (
            <div key={u.id} className={`bg-white rounded-2xl p-4 shadow-sm ${!u.is_active ? 'opacity-60' : ''}`}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-lg flex-shrink-0">
                  {role.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-gray-800">{u.full_name}</p>
                    {isMe && <span className="text-xs bg-green-100 text-green-600 px-2 py-0.5 rounded-full">Bạn</span>}
                    {!u.is_active && <span className="text-xs bg-red-100 text-red-500 px-2 py-0.5 rounded-full">Đã khóa</span>}
                  </div>
                  <p className="text-xs text-gray-400">@{u.username}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium flex-shrink-0 ${role.color}`}>{role.label}</span>
              </div>

              {u.last_login && (
                <p className="text-xs text-gray-400 mb-3">
                  Đăng nhập lần cuối: {new Date(u.last_login).toLocaleString('vi-VN')}
                </p>
              )}

              <div className="flex gap-2">
                <button onClick={() => handleEdit(u)} className="flex-1 py-2 bg-gray-100 rounded-xl text-xs font-medium active:scale-95 transition-transform">✏️ Sửa</button>
                <button onClick={() => { setShowPwd(u.id); setNewPwd(''); setError('') }}
                  className="flex-1 py-2 bg-yellow-50 text-yellow-600 rounded-xl text-xs font-medium active:scale-95 transition-transform">🔑 Reset mật khẩu</button>
                {!isMe && (
                  <button onClick={() => handleDelete(u.id)} className="py-2 px-3 bg-red-50 text-red-400 rounded-xl text-xs active:scale-95 transition-transform">Xóa</button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Form thêm/sửa user */}
      {showForm && (
        <Modal title={editing ? 'Sửa người dùng' : 'Thêm người dùng'} onClose={() => { setShowForm(false); setError('') }}
          footer={<div className="flex gap-2">
            <button onClick={() => setShowForm(false)} className="flex-1 py-3 bg-gray-100 rounded-xl text-sm">Hủy</button>
            <button onClick={handleSubmit} className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-sm font-medium">Lưu</button>
          </div>}>
          {error && <div className="bg-red-50 text-red-600 text-sm rounded-xl px-4 py-3 mb-4">⚠️ {error}</div>}
          {!editing && <Input label="Tên đăng nhập *" value={form.username} onChange={f('username')} placeholder="vd: nguyen.van.a" autoCapitalize="none" />}
          {!editing && <Input label="Mật khẩu *" type="password" value={form.password} onChange={f('password')} placeholder="Tối thiểu 6 ký tự" />}
          <Input label="Họ tên *" value={form.full_name} onChange={f('full_name')} placeholder="Nguyễn Văn A" />
          <Select label="Quyền hạn" value={form.role} onChange={f('role')}>
            <option value="admin">👑 Quản trị viên — Toàn quyền</option>
            <option value="manager">🔧 Quản lý — Xem + chỉnh sửa</option>
            <option value="viewer">👁️ Xem — Chỉ đọc</option>
          </Select>
          {editing && (
            <Select label="Trạng thái" value={form.is_active} onChange={e => setForm({...form, is_active: Number(e.target.value)})}>
              <option value={1}>Hoạt động</option>
              <option value={0}>Khóa tài khoản</option>
            </Select>
          )}
        </Modal>
      )}

      {/* Modal reset password */}
      {showPwd && (
        <Modal title="🔑 Đặt lại mật khẩu" onClose={() => { setShowPwd(null); setError('') }}
          footer={<div className="flex gap-2">
            <button onClick={() => setShowPwd(null)} className="flex-1 py-3 bg-gray-100 rounded-xl text-sm">Hủy</button>
            <button onClick={handleResetPwd} className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-sm font-medium">Lưu</button>
          </div>}>
          {error && <div className="bg-red-50 text-red-600 text-sm rounded-xl px-4 py-3 mb-4">⚠️ {error}</div>}
          <Input label="Mật khẩu mới (tối thiểu 6 ký tự)" type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} placeholder="••••••" />
        </Modal>
      )}

      {/* Modal đổi mật khẩu cá nhân */}
      {showChangePwd && (
        <Modal title="🔑 Đổi mật khẩu của bạn" onClose={() => { setShowChangePwd(false); setError('') }}
          footer={<div className="flex gap-2">
            <button onClick={() => setShowChangePwd(false)} className="flex-1 py-3 bg-gray-100 rounded-xl text-sm">Hủy</button>
            <button onClick={handleChangePwd} className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-sm font-medium">Đổi mật khẩu</button>
          </div>}>
          {error && <div className="bg-red-50 text-red-600 text-sm rounded-xl px-4 py-3 mb-4">⚠️ {error}</div>}
          <Input label="Mật khẩu hiện tại" type="password" value={changePwdForm.old_password} onChange={e => setChangePwdForm({...changePwdForm, old_password: e.target.value})} />
          <Input label="Mật khẩu mới" type="password" value={changePwdForm.new_password} onChange={e => setChangePwdForm({...changePwdForm, new_password: e.target.value})} />
        </Modal>
      )}
    </div>
  )
}
