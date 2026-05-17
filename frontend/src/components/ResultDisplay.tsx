'use client';

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check, AlertTriangle, Sparkles, BarChart3 } from 'lucide-react';
import { AnalysisData } from '@/types';
import TreeView from './TreeView';

interface ResultDisplayProps {
  result: AnalysisData;
}

export default function ResultDisplay({ result }: ResultDisplayProps) {
  const [copied, setCopied] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  const handleCopy = async () => {
    try {
      const treeText = JSON.stringify(result.treeStructure, null, 2);
      await navigator.clipboard.writeText(treeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <motion.div
      ref={resultRef}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="max-w-6xl mx-auto px-4 mb-12"
    >
      <div className="glass rounded-2xl p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6 pb-6 border-b border-white/10">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-2xl font-bold text-white">
                Repository Structure
              </h2>
              {result.aiGenerated ? (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="flex items-center gap-1.5 px-3 py-1 bg-success/20 border border-success/30 rounded-full"
                >
                  <Sparkles className="w-3.5 h-3.5 text-success" />
                  <span className="text-xs font-semibold text-success">AI Generated</span>
                </motion.div>
              ) : null}
            </div>
            {result.repository?.url && (
              <p className="text-sm text-gray-400 font-mono break-all">
                {result.repository.url}
              </p>
            )}
            {result.projectSummary && (
              <p className="text-sm text-gray-300 mt-2 leading-relaxed">
                {result.projectSummary}
              </p>
            )}
          </div>
          
          <motion.button
            onClick={handleCopy}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 px-4 py-2 bg-surface/50 hover:bg-surface border border-white/10 hover:border-primary/50 rounded-lg transition-all ml-4"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-success" />
                <span className="text-sm text-success">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-300">Copy JSON</span>
              </>
            )}
          </motion.button>
        </div>

        {!result.aiGenerated && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-warning/10 border border-warning/20 rounded-xl flex items-start gap-3"
          >
            <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-warning font-semibold mb-1">
                AI Analysis Failed
              </p>
              <p className="text-sm text-warning/80">
                Tree was generated manually by backend. AI-powered insights are not available.
              </p>
            </div>
          </motion.div>
        )}

        {result.statistics && (
          <div className="mb-6 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass-hover p-4 rounded-xl">
              <div className="flex items-center gap-2 mb-1">
                <BarChart3 className="w-4 h-4 text-primary" />
                <p className="text-xs text-gray-400">Files</p>
              </div>
              <p className="text-2xl font-bold text-white">{result.statistics.totalFiles}</p>
            </div>
            <div className="glass-hover p-4 rounded-xl">
              <div className="flex items-center gap-2 mb-1">
                <BarChart3 className="w-4 h-4 text-secondary" />
                <p className="text-xs text-gray-400">Folders</p>
              </div>
              <p className="text-2xl font-bold text-white">{result.statistics.totalFolders}</p>
            </div>
            <div className="glass-hover p-4 rounded-xl">
              <div className="flex items-center gap-2 mb-1">
                <BarChart3 className="w-4 h-4 text-accent" />
                <p className="text-xs text-gray-400">Languages</p>
              </div>
              <p className="text-2xl font-bold text-white">{result.statistics.languages.length}</p>
            </div>
            <div className="glass-hover p-4 rounded-xl">
              <div className="flex items-center gap-2 mb-1">
                <BarChart3 className="w-4 h-4 text-success" />
                <p className="text-xs text-gray-400">Size</p>
              </div>
              <p className="text-2xl font-bold text-white">
                {(result.statistics.totalSize / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          </div>
        )}

        <div className="bg-surface/30 rounded-xl p-6 border border-white/5 max-h-[600px] overflow-y-auto scrollbar-thin">
          <TreeView nodes={result.treeStructure} />
        </div>

        {result.warning && (
          <div className="mt-6 p-3 bg-warning/10 border border-warning/20 rounded-lg">
            <p className="text-xs text-warning">{result.warning}</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// Made with Bob
