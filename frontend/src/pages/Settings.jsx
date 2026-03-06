import { useEffect, useState } from 'react'
import api from '../api/axios'
import { Input, Select } from '../components/Field'

export default function Settings() {
  const [props, setProps] = useState([])
  const [selectedProp, setSelectedProp] = useState('')
  const [config, setConfig] = useState({
    water_price: 15000, water_mode: 'usage', laundry_price: 5000,
    effective_date: new Date().toISOString().split('T')[0],
    elec_tiers: [
      { from:0, to:50, price:1728 }, { from:50, to:100, price:1786 },
      { from:100, to:200, price:2074 }, { from:200, to:300, price:2612 },
      { from:300, to:999999, price:2919 },
    ]
  })
  const [saved, setSaved] = useState(false)

  useEffect(() => { api.get('/properties').then(r => setProps(r.data)) }, [])
  useEffect(() => {
    if (!selectedProp) return
    api.get(`/utilities?property_id=${selectedProp}`).then(r => { if (r.data) setConfig({ ...r.data }) }).catch(()=>{})
  }, [selectedProp])

  const updateTier = (i, k, v) => {
    const t = [...config.elec_tiers]; t[i] = { ...t[i], [k]: Number(v) }; setConfig({ ...config, elec_tiers: t })
  }

  const handleSave = async () => {
    if (!selectedProp) return alert('Chọn bất động sản trước')
    await api.post('/utilities', { ...config, property_id: selectedProp })
    setSaved(true); setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="px-4 pt-4 pb-8">
      <h2 className="text-lg font-bold text-gray-800 mb-4">⚙️ Cấu hình đơn giá</h2>

      <div className="bg-white rounded-2xl p-4 shadow-sm mb-3">
        <Select label="Áp dụng cho BĐS" value={selectedProp} onChange={e => setSelectedProp(e.target.value)}>
          <option value="">-- Chọn bất động sản</option>
          {props.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm mb-3">
        <div className="flex items-center justify-between mb-3">
          <p className="font-semibold text-gray-700 text-sm">⚡ Điện — Bậc thang</p>
          <button onClick={() => setConfig({...config, elec_tiers:[...config.elec_tiers,{from:0,to:0,price:0}]})}
            className="text-xs text-blue-600 bg-blue-50 px-3 py-1 rounded-lg">+ Thêm bậc</button>
        </div>
        <div className="space-y-2">
          {config.elec_tiers.map((t, i) => (
            <div key={i} className="bg-gray-50 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs text-gray-500 w-8">Từ</span>
                <input className="flex-1 border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-center bg-white outline-none" type="number" value={t.from} onChange={e => updateTier(i,'from',e.target.value)} />
                <span className="text-xs text-gray-400">→</span>
                <input className="flex-1 border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-center bg-white outline-none" type="number" value={t.to} onChange={e => updateTier(i,'to',e.target.value)} />
                <span className="text-xs text-gray-400 w-8">kWh</span>
                <button onClick={() => setConfig({...config, elec_tiers: config.elec_tiers.filter((_,j)=>j!==i)})} className="text-red-400 text-xl leading-none">×</button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 w-8">Giá</span>
                <input className="flex-1 border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-white outline-none" type="number" value={t.price} onChange={e => updateTier(i,'price',e.target.value)} />
                <span className="text-xs text-gray-400">đ/kWh</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm mb-3">
        <p className="font-semibold text-gray-700 text-sm mb-3">💧 Nước & 🫧 Máy giặt</p>
        <Input label="Đơn giá nước (đ/m³ hoặc đ/người)" type="number" value={config.water_price} onChange={e => setConfig({...config, water_price: Number(e.target.value)})} />
        <Select label="Cách tính nước" value={config.water_mode} onChange={e => setConfig({...config, water_mode: e.target.value})}>
          <option value="usage">Theo số sử dụng (m³)</option>
          <option value="person">Theo đầu người</option>
        </Select>
        <Input label="Giá máy giặt / lượt (đ)" type="number" value={config.laundry_price} onChange={e => setConfig({...config, laundry_price: Number(e.target.value)})} />
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
        <Input label="Ngày áp dụng" type="date" value={config.effective_date} onChange={e => setConfig({...config, effective_date: e.target.value})} />
      </div>

      <button onClick={handleSave}
        className={`w-full py-4 rounded-2xl font-semibold text-sm transition-all active:scale-95 ${saved ? 'bg-green-500 text-white' : 'bg-blue-600 text-white'}`}>
        {saved ? '✅ Đã lưu thành công!' : 'Lưu cấu hình'}
      </button>
    </div>
  )
}
