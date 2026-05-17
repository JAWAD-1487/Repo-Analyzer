'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle, AlertTriangle } from 'lucide-react';
import { ApiError } from '@/types';

interface ErrorModalProps {
  error: ApiError | null;
  onClose: () => void;
}

export default function ErrorModal({ error, onClose }: ErrorModalProps) {
  if (!error) return null;

  const is20MBError = error.message.includes('20MB') || error.message.includes('too large');
  const isServerError = error.statusCode === 0 || error.statusCode >= 500;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: 'spring', duration: 0.5 }}
          className="glass rounded-2xl p-8 max-w-md w-full shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              {is20MBError ? (
                <div className="p-3 bg-warning/20 rounded-xl">
                  <AlertTriangle className="w-6 h-6 text-warning" />
                </div>
              ) : (
                <div className="p-3 bg-error/20 rounded-xl">
                  <AlertCircle className="w-6 h-6 text-error" />
                </div>
              )}
              <div>
                <h3 className="text-xl font-bold text-white">
                  {is20MBError ? 'Repository Too Large' : 'Error'}
                </h3>
                <p className="text-sm text-gray-400">
                  Status Code: {error.statusCode || 'Unknown'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-surface/50 rounded-xl border border-white/10">
              <p className="text-white leading-relaxed">
                {error.message}
              </p>
            </div>

            {is20MBError && (
              <div className="p-4 bg-warning/10 border border-warning/20 rounded-xl">
                <p className="text-sm text-warning leading-relaxed">
                  <strong>Note:</strong> This is a demo application with a 20MB repository size limit. 
                  For production use, this limit can be increased or removed.
                </p>
              </div>
            )}

            {isServerError && (
              <div className="p-4 bg-error/10 border border-error/20 rounded-xl">
                <p className="text-sm text-error leading-relaxed">
                  <strong>Server Error:</strong> Please ensure the backend server is running on port 5000.
                </p>
              </div>
            )}

            {error.details && (
              <div className="p-4 bg-surface/30 rounded-xl border border-white/5">
                <p className="text-xs text-gray-500 font-mono">
                  {error.details}
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 flex gap-3">
            <motion.button
              onClick={onClose}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-primary to-secondary rounded-xl font-semibold text-white shadow-lg hover:shadow-primary/50 transition-all"
            >
              Got it
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// Made with Bob
