import { motion, AnimatePresence } from 'framer-motion';

export default function SourceTag({ source }) {
  const isLlm = source === 'llm';
  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={source}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.15 }}
        className={`inline-flex items-center gap-gutter-xs px-2.5 py-0.5 rounded-full border font-label text-label-md ${
          isLlm
            ? 'bg-success-container border-success text-on-success-container'
            : 'bg-warning-container border-warning text-on-warning-container'
        }`}
      >
        <span className="material-symbols-outlined text-[14px]">{isLlm ? 'check_circle' : 'bolt'}</span>
        {isLlm ? 'Live LLM call' : 'Template fallback'}
      </motion.span>
    </AnimatePresence>
  );
}
