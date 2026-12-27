'use client';

export default function PrintButton({ label }: { label: string }) {
  return (
    <button onClick={() => window.print()} className="btn-deep !py-2.5 text-xs">
      🖨️ {label}
    </button>
  );
}
