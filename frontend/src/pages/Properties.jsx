import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import Modal from '../components/Modal'
import { Input, Select, Textarea } from '../components/Field'

const EMPTY = { name: '', address: '', type: 'room', description: '' }

export default function Properties() {
  const [list, setList] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')

  const load = () => api.get('/properties').then(r => setList(r.data))
  useEffect(() => { load() }, [])

  const f = k => e => setForm({ ...form, [k]: e.target.value })

  const handleSubmit = async () => {
    setError('')
    try {
      if (editing) await api.put(`/properties/${editing}`, form)
      else await api.post('/properties', form)
      setShowForm(false); setEditing(null); setForm(EMPTY); load()
    } catch (e) { setError(e.message) }
  }

  const handleEdit = p => { setForm({ name: p.name, address: p.address||'', type: p.type, description: p.description||'' }); setEditing(p.id); setShowForm(true) }
  const handleDelete = async id => { if (!confirm('Xóa bất động sản này?')) return; await api.delete(`/properties/${id}`); load() }

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-800">🏠 Bất động sản</h2>
        <button onClick={() => { setForm(EMPTY); setEditing(null); setShowForm(true) }}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium active:scale-95 transition-transform">
          + Thêm
        </button>
      </div>

      <div className="space-y-3 pb-4">
        {list.map(p => (
          <div key={p.id} className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-gray-800 truncate">{p.name}</h3>
                {p.address && <p className="text-xs text-gray-400 truncate mt-0.5">{p.address}</p>}
              </div>
              <span className={`ml-2 flex-shrink-0 text-xs px-2 py-0.5 rounded-full ${p.type === 'room' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                {p.type === 'room' ? 'Theo phòng' : 'Nguyên căn'}
              </span>
            </div>

            {p.type === 'room' && (
              <div className="flex gap-3 text-xs text-gray-500 mb-3">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400 inline-block" />{p.available_rooms ?? (p.total_rooms - p.occupied_rooms)} trống</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400 inline-block" />{p.occupied_rooms} đang thuê</span>
                <span className="text-gray-300">|</span>
                <span>Tổng {p.total_rooms} phòng</span>
              </div>
            )}

            <div className="flex gap-2">
              {p.type === 'room' && (
                <Link to={`/properties/${p.id}/rooms`}
                  className="flex-1 text-center text-sm py-2 bg-blue-50 text-blue-700 rounded-xl font-medium active:scale-95 transition-transform">
                  🚪 Quản lý phòng
                </Link>
              )}
              <button onClick={() => handleEdit(p)} className="px-4 py-2 bg-gray-100 rounded-xl text-sm active:scale-95 transition-transform">Sửa</button>
              <button onClick={() => handleDelete(p.id)} className="px-4 py-2 bg-red-50 text-red-500 rounded-xl text-sm active:scale-95 transition-transform">Xóa</button>
            </div>
          </div>
        ))}
        {list.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">🏠</p>
            <p className="text-sm">Chưa có bất động sản nào</p>
            <button onClick={() => setShowForm(true)} className="mt-3 text-blue-600 text-sm underline">Thêm ngay</button>
          </div>
        )}
      </div>

      {showForm && (
        <Modal title={editing ? 'Sửa bất động sản' : 'Thêm bất động sản'}
          onClose={() => setShowForm(false)}
          footer={
            <div className="flex gap-2">
              <button onClick={() => setShowForm(false)} className="flex-1 py-3 bg-gray-100 rounded-xl text-sm font-medium">Hủy</button>
              <button onClick={handleSubmit} className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-sm font-medium">Lưu</button>
            </div>
          }>
          {error && <p className="text-red-500 text-sm mb-3 bg-red-50 p-3 rounded-xl">{error}</p>}
          <Input label="Tên bất động sản *" value={form.name} onChange={f('name')} placeholder="VD: Nhà trọ Bình Thạnh" />
          <Input label="Địa chỉ" value={form.address} onChange={f('address')} placeholder="Số nhà, đường, phường..." />
          <Select label="Loại hình" value={form.type} onChange={f('type')}>
            <option value="room">Cho thuê theo phòng</option>
            <option value="whole">Cho thuê nguyên căn</option>
          </Select>
          <Textarea label="Ghi chú" value={form.description} onChange={f('description')} rows={3} placeholder="Mô tả, tiện ích..." />
        </Modal>
      )}
    </div>
  )
}
