'use client';

import { motion } from 'framer-motion';
import { File, FileCode, FileJson, FileText, Image, Package } from 'lucide-react';
import { TreeNode } from '@/types';

interface FileNodeProps {
  node: TreeNode;
  depth: number;
}

const getFileIcon = (fileName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase();
  
  switch (ext) {
    case 'js':
    case 'jsx':
    case 'ts':
    case 'tsx':
    case 'py':
    case 'java':
    case 'cpp':
    case 'c':
    case 'go':
    case 'rs':
      return FileCode;
    case 'json':
    case 'yaml':
    case 'yml':
    case 'toml':
      return FileJson;
    case 'md':
    case 'txt':
    case 'doc':
    case 'docx':
      return FileText;
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
    case 'svg':
    case 'webp':
      return Image;
    case 'lock':
    case 'sum':
      return Package;
    default:
      return File;
  }
};

export default function FileNode({ node, depth }: FileNodeProps) {
  const Icon = getFileIcon(node.name);
  const indentWidth = depth * 24;

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2 }}
      className="group"
      style={{ paddingLeft: `${indentWidth}px` }}
    >
      <div className="flex items-start gap-3 py-2 px-3 rounded-lg hover:bg-white/5 transition-colors">
        <div className="flex-shrink-0 mt-1">
          <Icon className="w-4 h-4 text-blue-400" />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-mono text-sm text-gray-300 break-all">
              {node.name}
            </span>
            <span className="text-xs text-gray-500">•</span>
            <span className="text-sm text-gray-400 leading-relaxed">
              {node.explanation}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// Made with Bob
