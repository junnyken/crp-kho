import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title, description }: {
  icon?: any; title: string; description?: string;
}) {
  return (
    <div className="py-16 flex flex-col items-center text-center animate-fade-in">
      <Icon size={48} className="text-text-muted/30 mb-4" />
      <p className="text-text-muted font-semibold">{title}</p>
      {description && <p className="text-sm text-text-muted/60 mt-1 max-w-sm">{description}</p>}
    </div>
  );
}
