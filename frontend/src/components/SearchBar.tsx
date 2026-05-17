'use client';

import { useState, KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { Search, Loader2, X, Sparkles } from 'lucide-react';

interface SearchBarProps {
  onAnalyze: (url: string) => void;
  isLoading: boolean;
}

export default function SearchBar({ onAnalyze, isLoading }: SearchBarProps) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  const exampleRepos = [
    'https://github.com/postcss/postcss',
    'https://github.com/avelino/awesome-go',
    'https://github.com/expressjs/express',
  ];

  const validateUrl = (inputUrl: string): boolean => {
    const githubUrlPattern = /^https?:\/\/(www\.)?github\.com\/[\w-]+\/[\w.-]+\/?$/;
    return githubUrlPattern.test(inputUrl);
  };

  const handleAnalyze = () => {
    setError('');
    
    if (!url.trim()) {
      setError('Please enter a GitHub repository URL');
      return;
    }

    if (!validateUrl(url.trim())) {
      setError('Please enter a valid GitHub repository URL (e.g., https://github.com/username/repo)');
      return;
    }

    onAnalyze(url.trim());
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isLoading) {
      handleAnalyze();
    }
  };

  const handleClear = () => {
    setUrl('');
    setError('');
  };

  const handleExampleClick = (exampleUrl: string) => {
    setUrl(exampleUrl);
    setError('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="max-w-4xl mx-auto px-4 mb-12"
    >
      <div className="glass rounded-2xl p-8 shadow-2xl">
        <div className="relative">
          <div className="relative flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Enter GitHub repository URL (e.g., https://github.com/username/repo)"
                disabled={isLoading}
                className="w-full pl-12 pr-12 py-4 bg-surface/50 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              />
              {url && !isLoading && (
                <button
                  onClick={handleClear}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <motion.button
              onClick={handleAnalyze}
              disabled={isLoading || !url.trim()}
              whileHover={{ scale: isLoading ? 1 : 1.05 }}
              whileTap={{ scale: isLoading ? 1 : 0.95 }}
              className="px-8 py-4 bg-gradient-to-r from-primary via-secondary to-accent rounded-xl font-semibold text-white shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:shadow-primary/50 flex items-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Analyze</span>
                </>
              )}
            </motion.button>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 text-error text-sm flex items-center gap-2"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-error" />
              {error}
            </motion.div>
          )}
        </div>

        <div className="mt-6 pt-6 border-t border-white/10">
          <p className="text-sm text-gray-400 mb-3">Try an example:</p>
          <div className="flex flex-wrap gap-2">
            {exampleRepos.map((repo, index) => (
              <motion.button
                key={index}
                onClick={() => handleExampleClick(repo)}
                disabled={isLoading}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-4 py-2 bg-surface/50 hover:bg-surface border border-white/10 hover:border-primary/50 rounded-lg text-sm text-gray-300 hover:text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {repo.replace('https://github.com/', '')}
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// Made with Bob
