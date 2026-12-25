import { useToast } from '../store/toast'
export function Toasts() {
  const { toasts, dismiss } = useToast()
  return (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-[calc(6rem+env(safe-area-inset-bottom))] lg:bottom-6 z-50 flex flex-col gap-2 items-center" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="bg-[#232323] text-[#F2F2EE] rounded-full pl-5 pr-2 h-12 flex items-center gap-3 shadow-xl text-sm font-bold">
          {t.msg}
          {t.undo && <button onClick={() => { t.undo!(); dismiss(t.id) }} className="h-9 px-4 rounded-full btn-primary font-extrabold">Undo</button>}
        </div>
      ))}
    </div>
  )
}
