export interface KnowledgePoint {
  id: string;
  category: string;     // e.g., '数与代数', '几何', '统计与概率', '解决问题'
  subcategory: string;  // e.g., '数的认识', '加减法'
  name: string;         // e.g., '认识10以内的数字'
  grade: string;        // e.g., '1上', 'L1下', or ''
}

export interface CategoryProgress {
  category: string;
  completed: number;
  total: number;
}
