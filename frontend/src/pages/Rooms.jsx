import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../api/axios'
import Modal from '../components/Modal'
import { Input, Select, Textarea } from '../components/Field'

const EMPTY = { room_number: '', floor: '', area: '', base_price: '', status: 'available', description: '' }

export default function Rooms() {
  const { id } = useParams()
  const [property, setProperty] = useState(null)
  const [rooms, setRooms] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [tiers, setTiers] = useState([{ num_persons: 1, price: '' }])
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [showPriceModal, setShowPriceModal] = useState(false)
  const [priceForm, setPriceForm] = useState({ tiers: [{ num_persons: 1, price: '' }], effective_date: '', reason: '' })
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [history, setHistory] = useState([])
  const [showHistory, setShowHistory] = useState(false)

  const load = () => {
    api.get(`/properties/${id}`).then(r => setProperty(r.data))
    api.get(`/rooms?property_id=${id}`).then(r => setRooms(r.data))
  }
  useEffect(() => { load() }, [id])

  const f = k => e => setForm({ ...form, [k]: e.target.value })

  const handleSubmit = async () => {
    const payload = { ...form, property_id: id, price_tiers: tiers.filter(t => t.num_persons && t.price) }
    if (editing) await api.put(`/rooms/${editing}`, payload)
    else await api.post('/rooms', payload)
    setShowForm(false); setEditing(null); setForm(EMPTY); setTiers([{ num_persons: 1, price: '' }]); load()
  }

  const handleEdit = r => {
    setForm({ room_number: r.room_number, floor: r.floor||'', area: r.area||'', base_price: r.base_price, status: r.status, description: r.description||'' })
    setTiers(r.price_tiers?.length ? r.price_tiers.map(t => ({ num_persons: t.num_persons, price: t.price })) : [{ num_persons: 1, price: r.base_price }])
    setEditing(r.id); setShowForm(true)
  }

  const handleDelete = async rid => { if (!confirm('Xóa phòng này?')) return; await api.delete(`/rooms/${rid}`); load() }

  const openPrice = room => {
    setSelectedRoom(room)
    setPriceForm({
      tiers: room.price_tiers?.length ? room.price_tiers.map(t => ({ num_persons: t.num_persons, price: t.price })) : [{ num_persons: 1, price: room.base_price }],
      effective_date: new Date().toISOString().split('T')[0],
      reason: ''
    })
    setHistory([]); setShowHistory(false); setShowPriceModal(true)
  }

  const loadHistory = async () => {
    const r = await api.get(`/rooms/${selectedRoom.id}/price-history`)
    setHistory(r.data); setShowHistory(true)
  }

  const handleSavePrice = async () => {
    await api.post(`/rooms/${selectedRoom.id}/price-tiers`, priceForm)
    setShowPriceModal(false); load()
  }

  const fmt = n => Number(n||0).toLocaleString('vi-VN')
  const statusInfo = {
    available: { label: 'Trống', cls: 'bg-green-100 text-green-700' },
    occupied: { label: 'Đang thuê', cls: 'bg-red-100 text-red-700' },
    maintenance: { label: 'Bảo trì', cls: 'bg-yellow-100 text-yellow-700' }
  }

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center gap-2 mb-4">
        <Link to="/properties" className="p-2 bg-gray-100 rounded-xl text-gray-600 active:scale-95 transition-transform">←</Link>
        <div className="flex-1 min-w-0">
          <h2 className="font-bold text-gray-800 truncate">{property?.name}</h2>
          <p className="text-xs text-gray-400">{rooms.length} phòng · {rooms.filter(r=>r.status==='occupied').length} đang thuê</p>
        </div>
        <button onClick={() => { setForm(EMPTY); setTiers([{num_persons:1,price:''}]); setEditing(null); setShowForm(true) }}
          className="bg-blue-600 text-white px-3 py-2 rounded-xl text-sm font-medium active:scale-95 transition-transform flex-shrink-0">
          + Thêm
        </button>
      </div>

      <div className="space-y-3 pb-4">
        {rooms.map(r => (
          <div key={r.id} className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-start justify-between mb-2">
              <div>
                <span className="font-bold text-lg text-gray-800">Phòng {r.room_number}</span>
                {(r.floor || r.area) && <p className="text-xs text-gray-400">{r.floor ? `Tầng ${r.floor}` : ''}{r.floor&&r.area?' · ':''}{r.area ? `${r.area}m²` : ''}</p>}
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusInfo[r.status].cls}`}>{statusInfo[r.status].label}</span>
            </div>

            {/* Price tiers */}
            {r.price_tiers?.length > 0 ? (
              <div className="bg-gray-50 rounded-xl p-3 mb-3">
                <p className="text-xs text-gray-400 mb-1.5">Đơn giá theo số người:</p>
                <div className="grid grid-cols-2 gap-1">
                  {r.price_tiers.map(t => (
                    <div key={t.id} className={`flex justify-between items-center rounded-lg px-2 py-1 text-sm ${t.num_persons === r.current_occupants ? 'bg-blue-100 text-blue-700 font-semibold' : 'text-gray-600'}`}>
                      <span>{t.num_persons} người{t.num_persons===r.current_occupants?' ✓':''}</span>
                      <span>{fmt(t.price)}đ</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-blue-700 font-bold mb-3">{fmt(r.base_price)}đ<span className="text-xs font-normal text-gray-400">/tháng</span></p>
            )}

            {r.tenant_name && (
              <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-3">
                <span>👤</span><span>{r.tenant_name}</span>
                <span className="text-gray-300">·</span>
                <span>{r.current_occupants} người</span>
              </div>
            )}

            <div className="flex gap-2">
              <button onClick={() => handleEdit(r)} className="flex-1 py-2 bg-gray-100 rounded-xl text-xs font-medium active:scale-95 transition-transform">✏️ Sửa</button>
              <button onClick={() => openPrice(r)} className="flex-1 py-2 bg-blue-50 text-blue-600 rounded-xl text-xs font-medium active:scale-95 transition-transform">📈 Điều chỉnh giá</button>
              <button onClick={() => handleDelete(r.id)} className="py-2 px-3 bg-red-50 text-red-400 rounded-xl text-xs active:scale-95 transition-transform">🗑️</button>
            </div>
          </div>
        ))}
        {rooms.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">🚪</p>
            <p className="text-sm">Chưa có phòng nào</p>
          </div>
        )}
      </div>

      {/* Form thêm/sửa phòng */}
      {showForm && (
        <Modal title={editing ? 'Sửa phòng' : 'Thêm phòng'} onClose={() => setShowForm(false)}
          footer={<div className="flex gap-2">
            <button onClick={() => setShowForm(false)} className="flex-1 py-3 bg-gray-100 rounded-xl text-sm">Hủy</button>
            <button onClick={handleSubmit} className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-sm font-medium">Lưu</button>
          </div>}>
          <div className="grid grid-cols-2 gap-2">
            <Input label="Số phòng *" value={form.room_number} onChange={f('room_number')} placeholder="101" />
            <Input label="Tầng" type="number" value={form.floor} onChange={f('floor')} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input label="Diện tích (m²)" type="number" value={form.area} onChange={f('area')} />
            <Select label="Trạng thái" value={form.status} onChange={f('status')}>
              <option value="available">Trống</option>
              <option value="occupied">Đang thuê</option>
              <option value="maintenance">Bảo trì</option>
            </Select>
          </div>
          <Input label="Giá mặc định (đ)" type="number" value={form.base_price} onChange={f('base_price')} placeholder="0" />

          <div className="mb-3">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-500">📋 Đơn giá theo số người</label>
              <button onClick={() => setTiers([...tiers, { num_persons: tiers.length+1, price: '' }])} className="text-xs text-blue-600">+ Thêm mức</button>
            </div>
            <div className="space-y-2">
              {tiers.map((t, i) => (
                <div key={i} className="flex gap-2 items-center bg-gray-50 rounded-xl p-2">
                  <input className="w-14 border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-center bg-white outline-none" type="number" min="1" value={t.num_persons}
                    onChange={e => { const a=[...tiers]; a[i]={...a[i],num_persons:Number(e.target.value)}; setTiers(a) }} />
                  <span className="text-gray-400 text-xs">người</span>
                  <input className="flex-1 border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-white outline-none" type="number" placeholder="Giá/tháng" value={t.price}
                    onChange={e => { const a=[...tiers]; a[i]={...a[i],price:e.target.value}; setTiers(a) }} />
                  <span className="text-xs text-gray-400">đ</span>
                  {tiers.length > 1 && <button onClick={() => setTiers(tiers.filter((_,j)=>j!==i))} className="text-red-400 text-lg leading-none px-1">×</button>}
                </div>
              ))}
            </div>
          </div>
          <Textarea label="Ghi chú" value={form.description} onChange={f('description')} rows={2} />
        </Modal>
      )}

      {/* Modal điều chỉnh giá */}
      {showPriceModal && (
        <Modal title={`📈 Điều chỉnh giá — P.${selectedRoom?.room_number}`} onClose={() => setShowPriceModal(false)}
          footer={<div className="flex gap-2">
            <button onClick={() => setShowPriceModal(false)} className="flex-1 py-3 bg-gray-100 rounded-xl text-sm">Hủy</button>
            <button onClick={handleSavePrice} className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-sm font-medium">Lưu điều chỉnh</button>
          </div>}>
          <div className="mb-3">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-500">Bảng giá mới</label>
              <button onClick={() => setPriceForm(f => ({...f, tiers:[...f.tiers,{num_persons:f.tiers.length+1,price:''}]}))} className="text-xs text-blue-600">+ Thêm mức</button>
            </div>
            <div className="space-y-2">
              {priceForm.tiers.map((t, i) => (
                <div key={i} className="flex gap-2 items-center bg-blue-50 rounded-xl p-2">
                  <input className="w-14 border border-blue-200 rounded-lg px-2 py-1.5 text-sm text-center bg-white outline-none" type="number" min="1" value={t.num_persons}
                    onChange={e => { const a=[...priceForm.tiers]; a[i]={...a[i],num_persons:Number(e.target.value)}; setPriceForm(f=>({...f,tiers:a})) }} />
                  <span className="text-gray-400 text-xs">người</span>
                  <input className="flex-1 border border-blue-200 rounded-lg px-2 py-1.5 text-sm bg-white outline-none" type="number" placeholder="Giá mới" value={t.price}
                    onChange={e => { const a=[...priceForm.tiers]; a[i]={...a[i],price:e.target.value}; setPriceForm(f=>({...f,tiers:a})) }} />
                  <span className="text-xs text-gray-400">đ</span>
                  {priceForm.tiers.length > 1 && <button onClick={() => setPriceForm(f=>({...f,tiers:f.tiers.filter((_,j)=>j!==i)}))} className="text-red-400 text-lg px-1">×</button>}
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input label="Ngày hiệu lực" type="date" value={priceForm.effective_date} onChange={e => setPriceForm({...priceForm, effective_date: e.target.value})} />
            <Input label="Lý do" value={priceForm.reason} onChange={e => setPriceForm({...priceForm, reason: e.target.value})} placeholder="Tăng theo CPI..." />
          </div>
          <button onClick={() => showHistory ? setShowHistory(false) : loadHistory()} className="text-sm text-blue-600 mb-2">
            {showHistory ? '▲ Ẩn lịch sử' : '▼ Lịch sử điều chỉnh giá'}
          </button>
          {showHistory && (
            <div className="rounded-xl overflow-hidden border border-gray-100">
              {history.map(h => (
                <div key={h.id} className="flex justify-between items-center px-3 py-2 border-b last:border-0 text-sm">
                  <div><p className="font-medium">{h.num_persons} người → {Number(h.price).toLocaleString('vi-VN')}đ</p><p className="text-xs text-gray-400">{h.reason||'—'}</p></div>
                  <span className="text-xs text-gray-400">{h.effective_date}</span>
                </div>
              ))}
              {history.length === 0 && <p className="text-center text-xs text-gray-400 py-4">Chưa có lịch sử</p>}
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
