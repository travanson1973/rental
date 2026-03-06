import { useEffect, useState } from 'react'
import api from '../api/axios'
import Modal from '../components/Modal'
import { Input, Textarea } from '../components/Field'

const EMPTY = { name: '', id_card: '', phone: '', email: '', address: '' }

export default function Tenants() {
  const [list, setList] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [files, setFiles] = useState([])
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')

  const load = () => api.get('/tenants').then(r => setList(r.data))
  useEffect(() => { load() }, [])

  const f = k => e => setForm({ ...form, [k]: e.target.value })

  const handleSubmit = async () => {
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => fd.append(k, v))
    files.forEach(f => fd.append('documents', f))
    if (editing) await api.put(`/tenants/${editing}`, fd)
    else await api.post('/tenants', fd)
    setShowForm(false); setEditing(null); setForm(EMPTY); setFiles([]); load()
  }

  const handleEdit = t => { setForm({ name: t.name, id_card: t.id_card||'', phone: t.phone||'', email: t.email||'', address: t.address||'' }); setEditing(t.id); setShowForm(true) }
  const handleDelete = async id => { if (!confirm('Xóa người thuê này?')) return; await api.delete(`/tenants/${id}`); load() }

  const filtered = list.filter(t => !search || t.name.toLowerCase().includes(search.toLowerCase()) || (t.phone||'').includes(search) || (t.id_card||'').includes(search))

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-gray-800">👤 Người thuê</h2>
        <button onClick={() => { setForm(EMPTY); setFiles([]); setEditing(null); setShowForm(true) }}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium active:scale-95 transition-transform">
          + Thêm
        </button>
      </div>

      <div className="relative mb-4">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
        <input className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm outline-none focus:border-blue-400"
          placeholder="Tìm theo tên, SĐT, CCCD..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="space-y-3 pb-4">
        {filtered.map(t => (
          <div key={t.id} className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm flex-shrink-0">
                  {t.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-bold text-gray-800">{t.name}</p>
                  <p className="text-xs text-gray-400">{t.phone || '—'} {t.id_card ? `· ${t.id_card}` : ''}</p>
                </div>
              </div>
            </div>

            {t.documents?.length > 0 && (
              <div className="flex gap-1.5 flex-wrap mt-3">
                {t.documents.map((doc, i) => (
                  <a key={i} href={`/uploads/${doc}`} target="_blank" rel="noreferrer"
                    className="text-xs bg-blue-50 text-blue-600 px-3 py-1 rounded-lg">
                    📎 File {i+1}
                  </a>
                ))}
              </div>
            )}

            <div className="flex gap-2 mt-3">
              <button onClick={() => handleEdit(t)} className="flex-1 py-2 bg-gray-100 rounded-xl text-xs font-medium active:scale-95 transition-transform">✏️ Sửa</button>
              <button onClick={() => handleDelete(t.id)} className="py-2 px-4 bg-red-50 text-red-400 rounded-xl text-xs active:scale-95 transition-transform">Xóa</button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">👤</p>
            <p className="text-sm">{search ? 'Không tìm thấy kết quả' : 'Chưa có người thuê nào'}</p>
          </div>
        )}
      </div>

      {showForm && (
        <Modal title={editing ? 'Sửa người thuê' : 'Thêm người thuê'} onClose={() => setShowForm(false)}
          footer={<div className="flex gap-2">
            <button onClick={() => setShowForm(false)} className="flex-1 py-3 bg-gray-100 rounded-xl text-sm">Hủy</button>
            <button onClick={handleSubmit} className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-sm font-medium">Lưu</button>
          </div>}>
          <Input label="Họ tên *" value={form.name} onChange={f('name')} placeholder="Nguyễn Văn A" />
          <Input label="Số CCCD" value={form.id_card} onChange={f('id_card')} placeholder="012345678901" />
          <Input label="Số điện thoại" type="tel" value={form.phone} onChange={f('phone')} placeholder="0901234567" />
          <Input label="Email" type="email" value={form.email} onChange={f('email')} placeholder="example@email.com" />
          <Textarea label="Địa chỉ thường trú" value={form.address} onChange={f('address')} rows={2} />
          <div>
            <label className="text-xs font-medium text-gray-500 block mb-1">📎 Tải lên giấy tờ (CCCD, hợp đồng...)</label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl py-4 cursor-pointer active:bg-gray-50">
              <span className="text-2xl mb-1">📁</span>
              <span className="text-xs text-gray-400">{files.length > 0 ? `${files.length} file đã chọn` : 'Chọn ảnh hoặc PDF'}</span>
              <input type="file" multiple accept="image/*,.pdf" className="hidden" onChange={e => setFiles([...e.target.files])} />
            </label>
          </div>
        </Modal>
      )}
    </div>
  )
}
