// Full-screen modal on mobile, centered on desktop
export default function Modal({ title, onClose, children, footer }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-50">
      <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b flex-shrink-0">
          <h3 className="font-bold text-gray-800 text-base">{title}</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 text-lg">×</button>
        </div>
        {/* Body */}
        <div className="overflow-y-auto flex-1 px-4 py-4">{children}</div>
        {/* Footer */}
        {footer && <div className="px-4 py-3 border-t flex-shrink-0">{footer}</div>}
      </div>
    </div>
  )
}
