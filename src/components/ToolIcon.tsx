import React from 'react';
import {
  Activity,
  ArrowLeftRight,
  Calendar,
  FileImage,
  FileText,
  Hash,
  Maximize2,
  Merge,
  Minimize2,
  Percent,
  QrCode,
  Scissors,
} from 'lucide-react';
import { ToolDefinition } from '../types/tools';

interface ToolIconProps {
  name: ToolDefinition['iconName'];
  className?: string;
}

export function ToolIcon({ name, className = 'h-5 w-5' }: ToolIconProps) {
  switch (name) {
    case 'merge':
      return <Merge className={className} aria-hidden="true" />;
    case 'scissors':
      return <Scissors className={className} aria-hidden="true" />;
    case 'file-image':
      return <FileImage className={className} aria-hidden="true" />;
    case 'minimize':
      return <Minimize2 className={className} aria-hidden="true" />;
    case 'maximize':
      return <Maximize2 className={className} aria-hidden="true" />;
    case 'qr-code':
      return <QrCode className={className} aria-hidden="true" />;
    case 'file-text':
      return <FileText className={className} aria-hidden="true" />;
    case 'hash':
      return <Hash className={className} aria-hidden="true" />;
    case 'calendar':
      return <Calendar className={className} aria-hidden="true" />;
    case 'percent':
      return <Percent className={className} aria-hidden="true" />;
    case 'activity':
      return <Activity className={className} aria-hidden="true" />;
    case 'arrow-left-right':
      return <ArrowLeftRight className={className} aria-hidden="true" />;
  }
}
