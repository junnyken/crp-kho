// ═══════════════════════════════════════════════════════════
// StockMate Pro — Gemini AI Pricing Analysis Service
// ═══════════════════════════════════════════════════════════

import { GoogleGenerativeAI } from '@google/generative-ai';

export interface PricingAnalysisInput {
  productName?: string;
  category?: string;
  costPrice: number;
  salePrice: number;
  channel: string;
  adsRate: number;
  margin: number;
  returnRate: number;
  packagingCost: number;
}

export interface PricingAnalysisResult {
  status: 'good' | 'warning' | 'danger';
  summary: string;
  insights: string[];
  suggestions: string[];
  optimal_price: number | null;
  optimal_margin_pct: number | null;
}

const FALLBACK_RESULT: PricingAnalysisResult = {
  status: 'warning',
  summary: 'Không thể phân tích AI lúc này',
  insights: ['Vui lòng thử lại sau hoặc kiểm tra API key'],
  suggestions: [],
  optimal_price: null,
  optimal_margin_pct: null,
};

export async function analyzePricing(data: PricingAnalysisInput): Promise<PricingAnalysisResult> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return {
      ...FALLBACK_RESULT,
      summary: 'Chưa cấu hình Gemini API Key',
      insights: ['Thêm VITE_GEMINI_API_KEY vào file .env để sử dụng tính năng AI'],
    };
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 500,
    },
    systemInstruction: `Bạn là chuyên gia định giá sản phẩm thương mại điện tử Việt Nam. Phân tích cấu trúc chi phí và đưa ra lời khuyên thực tế, ngắn gọn bằng tiếng Việt. Trả lời dạng JSON với structure được chỉ định.`,
  });

  const prompt = `
Phân tích định giá sản phẩm sau:
- Tên/Loại: ${data.productName || 'Chưa có tên'}
- Danh mục: ${data.category || 'Chung'}
- Giá vốn: ${data.costPrice.toLocaleString('vi-VN')}₫
- Giá bán: ${data.salePrice.toLocaleString('vi-VN')}₫
- Kênh bán: ${data.channel}
- Chi phí quảng cáo: ${data.adsRate}%
- Margin hiện tại: ${(data.margin * 100).toFixed(1)}%
- Tỷ lệ hoàn hàng: ${(data.returnRate * 100).toFixed(1)}%
- Chi phí đóng gói: ${data.packagingCost.toLocaleString('vi-VN')}₫

Trả về JSON đúng format sau (không thêm text bên ngoài):
{
  "status": "good" | "warning" | "danger",
  "summary": "1 câu tóm tắt tình trạng (max 20 từ)",
  "insights": [
    "Nhận xét 1 (cụ thể, có số liệu)",
    "Nhận xét 2",
    "Nhận xét 3"
  ],
  "suggestions": [
    "Gợi ý cải thiện 1 (actionable)",
    "Gợi ý cải thiện 2"
  ],
  "optimal_price": 000000,
  "optimal_margin_pct": 00.0
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    // Parse JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid JSON response');

    const parsed = JSON.parse(jsonMatch[0]);

    // Validate & normalize
    return {
      status: (['good', 'warning', 'danger'].includes(parsed.status) ? parsed.status : 'warning') as PricingAnalysisResult['status'],
      summary: String(parsed.summary || ''),
      insights: Array.isArray(parsed.insights) ? parsed.insights.map(String) : [],
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.map(String) : [],
      optimal_price: typeof parsed.optimal_price === 'number' ? parsed.optimal_price : null,
      optimal_margin_pct: typeof parsed.optimal_margin_pct === 'number' ? parsed.optimal_margin_pct : null,
    };
  } catch (error) {
    console.error('[AI Service] Gemini error:', error);
    return FALLBACK_RESULT;
  }
}
