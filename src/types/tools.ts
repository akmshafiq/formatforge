export type ToolCategoryId = 'all' | 'pdf' | 'image' | 'qr-text' | 'calculators';

export type ToolId =
  | 'pdf-merger'
  | 'pdf-splitter'
  | 'image-to-pdf'
  | 'image-compressor'
  | 'image-resizer'
  | 'qr-generator'
  | 'word-counter'
  | 'character-counter'
  | 'age-calculator'
  | 'percentage-calculator'
  | 'bmi-calculator'
  | 'unit-converter';

export interface ToolDefinition {
  id: ToolId;
  name: string;
  category: Exclude<ToolCategoryId, 'all'>;
  categoryLabel: string;
  processingLabel: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  iconName:
    | 'merge'
    | 'scissors'
    | 'file-image'
    | 'minimize'
    | 'maximize'
    | 'qr-code'
    | 'file-text'
    | 'hash'
    | 'calendar'
    | 'percent'
    | 'activity'
    | 'arrow-left-right';
}

export interface CategoryMeta {
  id: ToolCategoryId;
  label: string;
  navLabel: string;
  seoTitle: string;
  seoDescription: string;
}
