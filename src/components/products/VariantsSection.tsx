import { useState } from 'react';
import { Plus, Trash2, Layers } from 'lucide-react';
import { formatVND } from '../../utils/format';

export interface ProductVariant {
  id: string;
  name: string;
  sale_price: number;
  cost_price: number;
  stock: number;
}

interface VariantsSectionProps {
  enabled: boolean;
  onToggle: (v: boolean) => void;
  variantLabel: string;
  onLabelChange: (v: string) => void;
  variants: ProductVariant[];
  onChange: (v: ProductVariant[]) => void;
  errors?: string[];
}

function uid() {
  return `var_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const HINT_ROWS: ProductVariant[] = [
  { id: uid(), name: '500g', sale_price: 150000, cost_price: 90000, stock: 10 },
  { id: uid(), name: '1kg', sale_price: 280000, cost_price: 170000, stock: 8 },
  { id: uid(), name: '2kg', sale_price: 520000, cost_price: 320000, stock: 5 },
];

export default function VariantsSection({
  enabled,
  onToggle,
  variantLabel,
  onLabelChange,
  variants,
  onChange,
  errors,
}: VariantsSectionProps) {

  const handleToggle = () => {
    const next = !enabled;
    onToggle(next);
    if (next && variants.length === 0) {
      onChange(HINT_ROWS.map(r => ({ ...r, id: uid() })));
      if (!variantLabel) onLabelChange('Trọng lượng');
    }
  };

  const addRow = () => {
    onChange([...variants, { id: uid(), name: '', sale_price: 0, cost_price: 0, stock: 0 }]);
  };

  const removeRow = (id: string) => {
    onChange(variants.filter(v => v.id !== id));
  };

  const updateRow = (id: string, field: keyof ProductVariant, value: string | number) => {
    onChange(variants.map(v => v.id === id ? { ...v, [field]: value } : v));
  };

  return (
    <div className="space-y-4 border border-border-muted rounded-xl p-4 bg-bg-app/30">
      {/* Toggle row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Layers size={18} className="text-primary" />
          <div>
            <p className="text-sm font-medium text-text-main">Sản phẩm có nhiều phân loại?</p>
            <p className="text-xs text-text-muted">VD: nhiều size, màu sắc, trọng lượng...</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleToggle}
          className={`relative w-11 h-6 rounded-full transition-colors duration-200 cursor-pointer ${enabled ? 'bg-primary' : 'bg-border-muted'}`}
        >
          <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
      </div>

      {enabled && (
        <div className="space-y-3 animate-fade-in">
          {/* Note */}
          <div className="px-3 py-2 bg-primary/10 border border-primary/20 rounded-lg">
            <p className="text-xs text-primary">💡 Giá & tồn kho sẽ được quản lý theo từng phân loại</p>
          </div>

          {/* Variant label */}
          <input
            type="text"
            value={variantLabel}
            onChange={(e) => onLabelChange(e.target.value)}
            placeholder="Tên phân loại (VD: Trọng lượng, Màu sắc, Size)"
            className="w-full px-3 py-2 bg-bg-app border border-border-muted rounded-xl focus:outline-none focus:border-primary text-sm text-text-main"
          />

          {/* Variants table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-text-muted border-b border-border-muted">
                  <th className="text-left py-2 pr-2 font-medium">Tên biến thể *</th>
                  <th className="text-left py-2 px-2 font-medium">Giá bán (₫)</th>
                  <th className="text-left py-2 px-2 font-medium">Giá vốn (₫)</th>
                  <th className="text-left py-2 px-2 font-medium">Tồn kho</th>
                  <th className="w-8"></th>
                </tr>
              </thead>
              <tbody>
                {variants.map((v) => (
                  <tr key={v.id} className="border-b border-border-muted/50 group">
                    <td className="py-2 pr-2">
                      <input
                        value={v.name}
                        onChange={(e) => updateRow(v.id, 'name', e.target.value)}
                        placeholder="Tên..."
                        className="w-full px-2 py-1.5 bg-bg-card border border-border-muted rounded-lg text-sm text-text-main focus:outline-none focus:border-primary"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        value={v.sale_price || ''}
                        onChange={(e) => updateRow(v.id, 'sale_price', Number(e.target.value))}
                        className="w-full px-2 py-1.5 bg-bg-card border border-border-muted rounded-lg text-sm text-text-main focus:outline-none focus:border-primary"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        value={v.cost_price || ''}
                        onChange={(e) => updateRow(v.id, 'cost_price', Number(e.target.value))}
                        className="w-full px-2 py-1.5 bg-bg-card border border-border-muted rounded-lg text-sm text-text-main focus:outline-none focus:border-primary"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        value={v.stock || ''}
                        onChange={(e) => updateRow(v.id, 'stock', Number(e.target.value))}
                        className="w-full px-2 py-1.5 bg-bg-card border border-border-muted rounded-lg text-sm text-text-main focus:outline-none focus:border-primary"
                      />
                    </td>
                    <td className="py-2 pl-1">
                      <button
                        type="button"
                        onClick={() => removeRow(v.id)}
                        className="p-1.5 text-text-muted hover:text-danger rounded-lg hover:bg-danger/10 transition-colors cursor-pointer opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add row button */}
          <button
            type="button"
            onClick={addRow}
            className="w-full py-2 border-2 border-dashed border-border-muted rounded-xl text-sm font-medium text-primary hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <Plus size={14} /> Thêm phân loại
          </button>

          {/* Validation errors */}
          {errors && errors.length > 0 && (
            <div className="space-y-1">
              {errors.map((err, i) => (
                <p key={i} className="text-xs text-danger">{err}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
