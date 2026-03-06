import { useEffect, useState } from 'react'
import api from '../api/axios'
import Modal from '../components/Modal'
import { Input, Select, Textarea } from '../components/Field'

const EMPTY = { contract_id:'', bill_month: new Date().toISOString().slice(0,7), elec_start:'', elec_end:'', water_start:'', water_end:'', laundry_count:0, discount:0, notes:'' }

export default function Bills() {
  const [bills, setBills] = useState([])
  const [contracts, setContracts] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [showForm, setShowForm] = useState(false)
  const [preview, setPreview] = useState(null)
  const [filterMonth, setFilterMonth] = useState(new Date().toISOString().slice(0,7))

  const load = () => api.get(`/bills?month=${filterMonth}`).then(r => setBills(r.data))
  useEffect(() => { load() }, [filterMonth])
  useEffect(() => { api.get('/contracts?status=active').then(r => setContracts(r.data)) }, [])

  const f = k => e => setForm({ ...form, [k]: e.target.value })
  const fmt = n => Number(n||0).toLocaleString('vi-VN')

  const totalRevenue = bills.filter(b=>b.is_paid).reduce((s,b)=>s+b.total,0)
  const totalPending = bills.filter(b=>!b.is_paid).reduce((s,b)=>s+b.total,0)

  const handleCalc = async () => {
    try { const r = await api.post('/bills', form); setPreview(r.data) }
    catch (e) { alert(e.message) }
  }
  const handleSave = async () => {
    try { await api.post('/bills', form); setForm(EMPTY); setShowForm(false); setPreview(null); load() }
    catch (e) { alert(e.message) }
  }
  const handlePay = async id => { await api.put(`/bills/${id}/pay`); load() }
  const handleDelete = async id => { if (!confirm('Xóa hóa đơn này?')) return; await api.delete(`/bills/${id}`); load() }

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-gray-800">💰 Hóa đơn</h2>
        <button onClick={() => { setForm(EMPTY); setPreview(null); setShowForm(true) }}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium active:scale-95 transition-transform">
          + Lập HĐ
        </button>
      </div>

      {/* Month selector */}
      <div className="flex items-center gap-2 mb-4">
        <input type="month" value={filterMonth} onChange={e => setFilterMonth(e.target.value)}
          className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white outline-none focus:border-blue-400" />
      </div>

      {/* Summary */}
      {bills.length > 0 && (
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-green-50 rounded-2xl p-3 text-center">
            <p className="text-xs text-green-600 mb-1">Đã thu</p>
            <p className="font-bold text-green-700">{fmt(totalRevenue)}đ</p>
            <p className="text-xs text-gray-400">{bills.filter(b=>b.is_paid).length} hóa đơn</p>
          </div>
          <div className="bg-orange-50 rounded-2xl p-3 text-center">
            <p className="text-xs text-orange-600 mb-1">Chưa thu</p>
            <p className="font-bold text-orange-600">{fmt(totalPending)}đ</p>
            <p className="text-xs text-gray-400">{bills.filter(b=>!b.is_paid).length} hóa đơn</p>
          </div>
        </div>
      )}

      {/* Bill list */}
      <div className="space-y-3 pb-4">
        {bills.map(b => (
          <div key={b.id} className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="font-bold text-gray-800">{b.tenant_name}</p>
                <p className="text-xs text-gray-400">{b.property_name}{b.room_number ? ` · P.${b.room_number}` : ''}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-blue-700 text-lg">{fmt(b.total)}đ</p>
                {b.is_paid
                  ? <span className="text-xs text-green-600 font-medium">✅ Đã thu</span>
                  : <span className="text-xs text-orange-500 font-medium">⏳ Chưa thu</span>}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs text-gray-500 bg-gray-50 rounded-xl p-2 mb-3">
              <div className="text-center"><p className="text-gray-400">Tiền nhà</p><p className="font-medium text-gray-700">{fmt(b.rent_price)}đ</p></div>
              <div className="text-center"><p className="text-gray-400">Điện</p><p className="font-medium text-gray-700">{fmt(b.elec_amount)}đ</p></div>
              <div className="text-center"><p className="text-gray-400">Nước</p><p className="font-medium text-gray-700">{fmt(b.water_amount)}đ</p></div>
            </div>

            <div className="flex gap-2">
              {!b.is_paid && (
                <button onClick={() => handlePay(b.id)} className="flex-1 py-2 bg-green-50 text-green-600 rounded-xl text-xs font-medium active:scale-95 transition-transform">
                  ✅ Đánh dấu đã thu
                </button>
              )}
              <button onClick={() => handleDelete(b.id)} className={`py-2 px-4 bg-red-50 text-red-400 rounded-xl text-xs active:scale-95 transition-transform ${b.is_paid ? 'flex-1' : ''}`}>
                Xóa
              </button>
            </div>
          </div>
        ))}
        {bills.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">💰</p>
            <p className="text-sm">Chưa có hóa đơn tháng {filterMonth}</p>
          </div>
        )}
      </div>

      {/* Form lập hóa đơn */}
      {showForm && (
        <Modal title="Lập hóa đơn tháng" onClose={() => setShowForm(false)}
          footer={
            <div className="flex gap-2">
              <button onClick={handleCalc} className="flex-1 py-3 bg-gray-100 rounded-xl text-sm">🧮 Tính trước</button>
              <button onClick={handleSave} className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-sm font-medium">Lưu</button>
            </div>
          }>
          <Select label="Hợp đồng *" value={form.contract_id} onChange={f('contract_id')}>
            <option value="">-- Chọn hợp đồng</option>
            {contracts.map(c => <option key={c.id} value={c.id}>{c.tenant_name} — {c.property_name}{c.room_number?` P.${c.room_number}`:''}</option>)}
          </Select>
          <Input label="Tháng" type="month" value={form.bill_month} onChange={f('bill_month')} />

          <p className="text-xs font-semibold text-gray-500 mb-2 mt-1">⚡ Điện (kWh)</p>
          <div className="grid grid-cols-2 gap-2">
            <Input label="Chỉ số đầu kỳ" type="number" value={form.elec_start} onChange={f('elec_start')} placeholder="0" />
            <Input label="Chỉ số cuối kỳ" type="number" value={form.elec_end} onChange={f('elec_end')} placeholder="0" />
          </div>

          <p className="text-xs font-semibold text-gray-500 mb-2">💧 Nước (m³)</p>
          <div className="grid grid-cols-2 gap-2">
            <Input label="Chỉ số đầu kỳ" type="number" value={form.water_start} onChange={f('water_start')} placeholder="0" />
            <Input label="Chỉ số cuối kỳ" type="number" value={form.water_end} onChange={f('water_end')} placeholder="0" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Input label="🫧 Máy giặt (lượt)" type="number" min="0" value={form.laundry_count} onChange={f('laundry_count')} />
            <Input label="Giảm trừ (đ)" type="number" min="0" value={form.discount} onChange={f('discount')} />
          </div>

          {preview && (
            <div className="bg-blue-50 rounded-2xl p-4 mt-2">
              <p className="text-sm font-bold text-blue-800 mb-2">Kết quả tính:</p>
              <div className="space-y-1.5 text-sm">
                {[
                  ['⚡ Điện', preview.elec_amount],
                  ['💧 Nước', preview.water_amount],
                  ['🫧 Máy giặt', preview.laundry_amount],
                ].map(([label, val]) => (
                  <div key={label} className="flex justify-between text-gray-600">
                    <span>{label}</span><span>{fmt(val)}đ</span>
                  </div>
                ))}
                <div className="flex justify-between font-bold text-blue-700 border-t border-blue-200 pt-1.5 mt-1.5 text-base">
                  <span>Tổng cộng</span><span>{fmt(preview.total)}đ</span>
                </div>
              </div>
            </div>
          )}
          <Textarea label="Ghi chú" value={form.notes} onChange={f('notes')} rows={2} />
        </Modal>
      )}
    </div>
  )
}
