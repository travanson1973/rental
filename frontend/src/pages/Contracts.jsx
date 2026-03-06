import { useEffect, useState } from 'react'
import api from '../api/axios'
import Modal from '../components/Modal'
import { Input, Select, Textarea } from '../components/Field'

const EMPTY = { property_id:'', room_id:'', tenant_id:'', start_date:'', end_date:'', rent_price:'', payment_cycle:'monthly', deposit:'', num_occupants:1, notes:'' }

export default function Contracts() {
  const [list, setList] = useState([])
  const [props, setProps] = useState([])
  const [rooms, setRooms] = useState([])
  const [tenants, setTenants] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [tab, setTab] = useState('active')

  const load = () => api.get(`/contracts?status=${tab}`).then(r => setList(r.data))
  useEffect(() => { load() }, [tab])
  useEffect(() => {
    api.get('/properties').then(r => setProps(r.data))
    api.get('/tenants').then(r => setTenants(r.data))
  }, [])

  const f = k => e => setForm({ ...form, [k]: e.target.value })

  const onPropertyChange = async pid => {
    setForm(fr => ({ ...fr, property_id: pid, room_id: '' }))
    if (pid) {
      const p = props.find(x => x.id == pid)
      if (p?.type === 'room') {
        const r = await api.get(`/rooms?property_id=${pid}`)
        setRooms(r.data.filter(x => x.status === 'available'))
      } else setRooms([])
    }
  }

  const onRoomChange = async rid => {
    setForm(fr => ({ ...fr, room_id: rid }))
    if (rid && form.num_occupants) {
      const r = await api.get(`/rooms/${rid}/price?num_persons=${form.num_occupants}`)
      setForm(fr => ({ ...fr, room_id: rid, rent_price: r.data.price }))
    }
  }

  const handleSubmit = async () => {
    if (editing) await api.put(`/contracts/${editing}`, form)
    else await api.post('/contracts', form)
    setShowForm(false); setEditing(null); setForm(EMPTY); load()
  }

  const handleTerminate = async id => { if (!confirm('Kết thúc hợp đồng này?')) return; await api.put(`/contracts/${id}`, { status: 'terminated' }); load() }

  const cycleLabel = { monthly: 'Tháng', quarterly: 'Quý', yearly: 'Năm' }
  const fmt = n => Number(n||0).toLocaleString('vi-VN')

  const tabInfo = { active:'Đang thuê', expired:'Hết hạn', terminated:'Kết thúc' }

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-gray-800">📄 Hợp đồng</h2>
        <button onClick={() => { setForm(EMPTY); setEditing(null); setShowForm(true) }}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium active:scale-95 transition-transform">
          + Tạo HĐ
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-4">
        {Object.entries(tabInfo).map(([k, v]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${tab===k ? 'bg-white shadow text-blue-700' : 'text-gray-500'}`}>
            {v}
          </button>
        ))}
      </div>

      <div className="space-y-3 pb-4">
        {list.map(c => (
          <div key={c.id} className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="font-bold text-gray-800">{c.tenant_name}</p>
                <p className="text-xs text-gray-400">{c.tenant_phone}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-blue-700">{fmt(c.rent_price)}đ</p>
                <p className="text-xs text-gray-400">/{cycleLabel[c.payment_cycle]}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-3">
              <span>🏠 {c.property_name}</span>
              {c.room_number && <><span className="text-gray-300">·</span><span>P.{c.room_number}</span></>}
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-400 mb-3">
              <span>📅 {c.start_date}</span>
              {c.end_date && <><span>→</span><span className={tab==='active' ? 'text-orange-500 font-medium' : ''}>{c.end_date}</span></>}
            </div>
            {tab === 'active' && (
              <button onClick={() => handleTerminate(c.id)} className="w-full py-2 bg-red-50 text-red-500 rounded-xl text-xs font-medium active:scale-95 transition-transform">
                Kết thúc hợp đồng
              </button>
            )}
          </div>
        ))}
        {list.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">📄</p>
            <p className="text-sm">Không có hợp đồng {tabInfo[tab].toLowerCase()}</p>
          </div>
        )}
      </div>

      {showForm && (
        <Modal title="Tạo hợp đồng" onClose={() => setShowForm(false)}
          footer={<div className="flex gap-2">
            <button onClick={() => setShowForm(false)} className="flex-1 py-3 bg-gray-100 rounded-xl text-sm">Hủy</button>
            <button onClick={handleSubmit} className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-sm font-medium">Lưu hợp đồng</button>
          </div>}>
          <Select label="Bất động sản *" value={form.property_id} onChange={e => onPropertyChange(e.target.value)}>
            <option value="">-- Chọn BĐS</option>
            {props.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
          {rooms.length > 0 && (
            <Select label="Phòng" value={form.room_id} onChange={e => onRoomChange(e.target.value)}>
              <option value="">-- Chọn phòng</option>
              {rooms.map(r => <option key={r.id} value={r.id}>Phòng {r.room_number}</option>)}
            </Select>
          )}
          <Select label="Người thuê *" value={form.tenant_id} onChange={f('tenant_id')}>
            <option value="">-- Chọn người thuê</option>
            {tenants.map(t => <option key={t.id} value={t.id}>{t.name} · {t.phone}</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-2">
            <Input label="Từ ngày *" type="date" value={form.start_date} onChange={f('start_date')} />
            <Input label="Đến ngày" type="date" value={form.end_date} onChange={f('end_date')} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input label="Giá thuê (đ) *" type="number" value={form.rent_price} onChange={f('rent_price')} />
            <Select label="Chu kỳ" value={form.payment_cycle} onChange={f('payment_cycle')}>
              <option value="monthly">Tháng</option>
              <option value="quarterly">Quý</option>
              <option value="yearly">Năm</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input label="Tiền cọc (đ)" type="number" value={form.deposit} onChange={f('deposit')} />
            <Input label="Số người ở" type="number" min="1" value={form.num_occupants} onChange={f('num_occupants')} />
          </div>
          <Textarea label="Ghi chú / điều khoản" value={form.notes} onChange={f('notes')} rows={3} />
        </Modal>
      )}
    </div>
  )
}
