import { CategoryMeta, ToolDefinition, ToolId } from '../types/tools';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'all',
    label: 'All Tools',
    navLabel: 'All Tools',
    seoTitle: 'FormatForge – Free Online PDF, Image, QR & Calculator Utilities',
    seoDescription:
      'Convert and merge PDFs, compress and resize images, generate QR codes, analyze text, and run fast calculations locally in your browser.',
  },
  {
    id: 'pdf',
    label: 'PDF Tools',
    navLabel: 'PDF',
    seoTitle: 'Free Online PDF Tools – Merge, Split & Convert | FormatForge',
    seoDescription:
      'Merge multiple PDFs, split pages into separate files, and convert images to PDF directly in your browser without uploading files.',
  },
  {
    id: 'image',
    label: 'Image Tools',
    navLabel: 'Image',
    seoTitle: 'Free Online Image Compressor & Resizer | FormatForge',
    seoDescription:
      'Compress JPEG, PNG, and WebP photos or resize images to exact pixel dimensions locally in your browser with instant previews.',
  },
  {
    id: 'qr-text',
    label: 'QR & Text',
    navLabel: 'QR & Text',
    seoTitle: 'QR Code Generator, Word & Character Counter | FormatForge',
    seoDescription:
      'Generate customizable QR codes in PNG or SVG, count words and reading time, and track character limits across social platforms.',
  },
  {
    id: 'calculators',
    label: 'Calculators',
    navLabel: 'Calculators',
    seoTitle: 'Everyday Online Calculators & Unit Converter | FormatForge',
    seoDescription:
      'Calculate exact age, percentages, BMI health metrics, and convert length, weight, temperature, and data units instantaneously.',
  },
];

export const TOOLS: ToolDefinition[] = [
  {
    id: 'pdf-merger',
    name: 'PDF Merger',
    category: 'pdf',
    categoryLabel: 'PDF Tools',
    processingLabel: 'Local processing',
    description:
      'Combine two or more PDF documents into one ordered file directly in your browser.',
    seoTitle: 'PDF Merger – Combine PDF Files Online Free | FormatForge',
    seoDescription:
      'Merge multiple PDF documents in any order directly in your browser. Fast, private, and free with zero server uploads.',
    keywords: ['pdf', 'merge', 'combine', 'join', 'documents'],
    iconName: 'merge',
  },
  {
    id: 'pdf-splitter',
    name: 'PDF Splitter',
    category: 'pdf',
    categoryLabel: 'PDF Tools',
    processingLabel: 'Local processing',
    description:
      'Extract specific page ranges or split every page into separate downloadable PDFs.',
    seoTitle: 'PDF Splitter – Extract & Split PDF Pages | FormatForge',
    seoDescription:
      'Split a PDF into individual pages or extract custom page ranges locally in your browser. Download single files or a ZIP archive.',
    keywords: ['pdf', 'split', 'extract', 'pages', 'separate', 'zip'],
    iconName: 'scissors',
  },
  {
    id: 'image-to-pdf',
    name: 'Image to PDF',
    category: 'pdf',
    categoryLabel: 'PDF Tools',
    processingLabel: 'Local processing',
    description:
      'Turn JPG, PNG, and WebP images into a clean, print-ready PDF with custom layout.',
    seoTitle: 'Image to PDF Converter – JPG & PNG to PDF | FormatForge',
    seoDescription:
      'Convert multiple JPG, PNG, or WebP images into a single PDF document with customizable page size, orientation, and margins.',
    keywords: ['image', 'jpg', 'png', 'webp', 'pdf', 'convert'],
    iconName: 'file-image',
  },
  {
    id: 'image-compressor',
    name: 'Image Compressor',
    category: 'image',
    categoryLabel: 'Image Tools',
    processingLabel: 'Local processing',
    description:
      'Reduce image file size while preserving sharp visual detail and comparing savings.',
    seoTitle: 'Image Compressor – Reduce Image Size Online | FormatForge',
    seoDescription:
      'Compress JPEG, PNG, and WebP images locally in your browser. Preview before-and-after quality and see exact byte savings.',
    keywords: ['image', 'compress', 'optimize', 'shrink', 'jpg', 'png', 'webp'],
    iconName: 'minimize',
  },
  {
    id: 'image-resizer',
    name: 'Image Resizer',
    category: 'image',
    categoryLabel: 'Image Tools',
    processingLabel: 'Local processing',
    description:
      'Resize images to exact pixel dimensions or percentages with aspect-ratio lock.',
    seoTitle: 'Image Resizer – Resize Photos by Pixels Free | FormatForge',
    seoDescription:
      'Resize JPG, PNG, and WebP photos to exact dimensions or social presets locally in your browser with instant preview and download.',
    keywords: ['image', 'resize', 'dimensions', 'pixels', 'scale', 'crop'],
    iconName: 'maximize',
  },
  {
    id: 'qr-generator',
    name: 'QR Code Generator',
    category: 'qr-text',
    categoryLabel: 'QR & Text',
    processingLabel: 'Instant export',
    description:
      'Create scannable QR codes for links, Wi-Fi, email, and text with PNG & SVG download.',
    seoTitle: 'QR Code Generator – Free PNG & SVG QR Codes | FormatForge',
    seoDescription:
      'Generate custom QR codes for URLs, Wi-Fi networks, email, and text. Customize colors, error correction, and export PNG or SVG.',
    keywords: ['qr', 'barcode', 'wifi', 'link', 'svg', 'png'],
    iconName: 'qr-code',
  },
  {
    id: 'word-counter',
    name: 'Word Counter',
    category: 'qr-text',
    categoryLabel: 'QR & Text',
    processingLabel: 'Real-time stats',
    description:
      'Count words, sentences, paragraphs, reading time, and top repeated keywords.',
    seoTitle: 'Word Counter – Reading Time & Keyword Density | FormatForge',
    seoDescription:
      'Count words, sentences, paragraphs, estimated reading time, and top keywords in real time with our free browser word counter.',
    keywords: ['word', 'count', 'text', 'reading time', 'keywords', 'writing'],
    iconName: 'file-text',
  },
  {
    id: 'character-counter',
    name: 'Character Counter',
    category: 'qr-text',
    categoryLabel: 'QR & Text',
    processingLabel: 'Real-time stats',
    description:
      'Measure character counts, byte size, and live limits for SEO titles, SMS, and social.',
    seoTitle: 'Character Counter – Live Length & Limit Check | FormatForge',
    seoDescription:
      'Check character counts with and without spaces, UTF-8 byte size, and live length limits for SEO meta tags, X, SMS, and LinkedIn.',
    keywords: ['character', 'length', 'limit', 'twitter', 'seo', 'bytes'],
    iconName: 'hash',
  },
  {
    id: 'age-calculator',
    name: 'Age Calculator',
    category: 'calculators',
    categoryLabel: 'Calculators',
    processingLabel: 'Instant result',
    description:
      'Find exact age in years, months, and days plus total days lived and next birthday.',
    seoTitle: 'Age Calculator – Exact Years, Months & Days | FormatForge',
    seoDescription:
      'Calculate exact chronological age in years, months, and days, total weeks and hours lived, and days until your next birthday.',
    keywords: ['age', 'birthday', 'date', 'years', 'days', 'chronological'],
    iconName: 'calendar',
  },
  {
    id: 'percentage-calculator',
    name: 'Percentage Calculator',
    category: 'calculators',
    categoryLabel: 'Calculators',
    processingLabel: 'Instant result',
    description:
      'Compute percentage of a value, ratio percentages, and percentage increase or decrease.',
    seoTitle: 'Percentage Calculator – Ratios & % Change | FormatForge',
    seoDescription:
      'Solve percentage of a number, find what percent one value is of another, and compute percentage increase or decrease instantly.',
    keywords: ['percentage', 'percent', 'discount', 'increase', 'decrease', 'math'],
    iconName: 'percent',
  },
  {
    id: 'bmi-calculator',
    name: 'BMI Calculator',
    category: 'calculators',
    categoryLabel: 'Calculators',
    processingLabel: 'Metric & Imperial',
    description:
      'Calculate Body Mass Index with metric or imperial units and healthy weight range.',
    seoTitle: 'BMI Calculator – Body Mass Index & Healthy Range | FormatForge',
    seoDescription:
      'Calculate your Body Mass Index using metric or imperial units, view WHO weight categories, and check your healthy weight range.',
    keywords: ['bmi', 'body mass index', 'weight', 'height', 'health', 'fitness'],
    iconName: 'activity',
  },
  {
    id: 'unit-converter',
    name: 'Unit Converter',
    category: 'calculators',
    categoryLabel: 'Calculators',
    processingLabel: '8 unit systems',
    description:
      'Convert length, weight, temperature, area, volume, speed, storage, and time.',
    seoTitle: 'Unit Converter – Length, Weight, Temp & More | FormatForge',
    seoDescription:
      'Convert units across length, mass, temperature, area, volume, speed, digital storage, and time with live multi-unit tables.',
    keywords: ['unit', 'convert', 'length', 'weight', 'temperature', 'metric', 'imperial'],
    iconName: 'arrow-left-right',
  },
];

export const TOOL_BY_ID: Record<ToolId, ToolDefinition> = TOOLS.reduce(
  (acc, tool) => {
    acc[tool.id] = tool;
    return acc;
  },
  {} as Record<ToolId, ToolDefinition>
);
