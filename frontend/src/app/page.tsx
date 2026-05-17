'use client';

import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import Header from '@/components/Header';
import SearchBar from '@/components/SearchBar';
import LoadingAnimation from '@/components/LoadingAnimation';
import ResultDisplay from '@/components/ResultDisplay';
import ErrorModal from '@/components/ErrorModal';
import { apiService } from '@/services/api.service';
import { AnalysisData, ApiError } from '@/types';

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AnalysisData | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const handleAnalyze = async (repoUrl: string) => {
    setIsLoading(true);
    setResult(null);
    setError(null);

    try {
      const response = await apiService.analyzeRepository(repoUrl);
      setResult(response);
      
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'start' 
        });
      }, 100);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloseError = () => {
    setError(null);
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 pointer-events-none" />
      
      <div className="relative z-10">
        <Header />
        
        <SearchBar onAnalyze={handleAnalyze} isLoading={isLoading} />

        {isLoading && <LoadingAnimation />}

        {result && !isLoading && (
          <div ref={resultRef}>
            <ResultDisplay result={result} />
          </div>
        )}

        <ErrorModal error={error} onClose={handleCloseError} />
      </div>

      <motion.div
        className="fixed bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent"
        animate={{
          opacity: [0.3, 0.6, 0.3],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <footer className="relative z-10 py-8 text-center text-gray-500 text-sm">
        {!error && <p>Built By Muhammad Jawad using NexTJs, TypeScript, Tailwind CSS, and Framer Motion</p>}
      </footer>
    </main>
  );
}

// Made with Bob
