import { MessageCircle, Globe, MapPin, ThumbsUp } from 'lucide-react';

const sourceConfig: Record<string, { icon: typeof ThumbsUp; text: string; style: string }> = {
  'Facebook':   { icon: ThumbsUp,       text: 'text-blue-400',   style: 'bg-blue-900/30 text-blue-400 border border-blue-500/30' },
  'Zalo':       { icon: MessageCircle,  text: 'text-green-400',  style: 'bg-green-900/30 text-green-400 border border-green-500/30' },
  'Website':    { icon: Globe,          text: 'text-purple-400', style: 'bg-purple-900/30 text-purple-400 border border-purple-500/30' },
  'Trực tiếp':  { icon: MapPin,         text: 'text-gray-400',   style: 'bg-gray-800 text-gray-400 border border-gray-600/30' },
};

export default function SourceBadge({ source }: { source: string }) {
  const cfg = sourceConfig[source] || sourceConfig['Trực tiếp'];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${cfg.style}`}>
      <Icon size={11} /> {source}
    </span>
  );
}

