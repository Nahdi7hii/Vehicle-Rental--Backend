export default function Spinner({ label = 'Loading...', fullPage = false }) {
  return (
    <div className={`flex items-center justify-center gap-3 text-slate-500 ${fullPage ? 'min-h-[60vh]' : 'py-10'}`}>
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
