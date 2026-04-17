import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidth?: string;
}

export default function Modal({ open, onClose, title, children, maxWidth = 'max-w-2xl' }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  useEffect(() => {
    if (open && panelRef.current) {
      const el = panelRef.current.querySelector<HTMLElement>('input, textarea, select, button[type="submit"]');
      el?.focus({ preventScroll: true });
      // Ensure scrollable content starts at top
      const scrollArea = panelRef.current.querySelector('.overflow-y-auto');
      if (scrollArea) scrollArea.scrollTop = 0;
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" onClick={onClose} />

      {/* Scroll wrapper — ensures modal is always fully visible */}
      <div className="min-h-full flex justify-center p-4 sm:p-6">
        <div 
          ref={panelRef} 
          className={`relative bg-white border border-border-muted rounded-2xl shadow-2xl ${maxWidth} w-full animate-scale-in my-4 m-auto`}
        >
          {/* Header — always visible */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border-muted bg-gray-50/50 rounded-t-2xl">
            <h2 className="text-lg font-semibold text-text-main">{title}</h2>
            <button onClick={onClose} className="p-1.5 rounded-lg text-text-muted hover:bg-gray-100 transition-colors cursor-pointer">
              <X size={18} />
            </button>
          </div>
          {/* Body */}
          <div className="px-6 py-5">{children}</div>
        </div>
      </div>
    </div>
  );
}
