import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, ChevronDown, Check } from 'lucide-react';

export const TranslateBtn = () => {
  const { i18n, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const languages = [
    { code: 'uk', label: 'UA', full: t('languages.uk') },
    { code: 'en', label: 'EN', full: t('languages.en') },
  ];

  if (!sessionStorage.getItem('lang'))
    sessionStorage.setItem('lang', i18n.resolvedLanguage || 'uk');

  const currentLang = sessionStorage.getItem('lang') || i18n.resolvedLanguage || 'uk';

  useEffect(() => {
    if (i18n.language !== currentLang) {
      i18n.changeLanguage(currentLang);
    }
  }, [i18n, currentLang]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleLanguage = (code: string) => {
    i18n.changeLanguage(code);
    sessionStorage.setItem('lang', code);
    setIsOpen(false);
  };

  return (
    <div className='relative' ref={dropdownRef}>
      <button
        type='button'
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-2 bg-[var(--color-surface-elevated)] hover:bg-[var(--color-hover-surface)] border border-[var(--color-border)] hover:border-blue-300 dark:hover:border-blue-500/50 rounded-lg transition-colors text-sm font-medium ${
          isOpen ? 'border-blue-300 dark:border-blue-500/50 bg-[var(--color-accent-soft)]' : ''
        }`}
      >
        <Globe size={16} className='text-blue-600 dark:text-blue-400' />
        <span className='text-slate-700 dark:text-slate-200'>
          {languages.find((l) => l.code === currentLang)?.label}
        </span>
        <ChevronDown
          size={14}
          className={`text-slate-400 dark:text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen ? (
        <div className='absolute right-0 mt-2 w-40 bg-[var(--color-surface-elevated)] border border-[var(--color-border)] rounded-lg shadow-lg dark:shadow-slate-950/50 overflow-hidden z-[100]'>
          {languages.map((lang) => (
            <button
              key={lang.code}
              type='button'
              onClick={() => toggleLanguage(lang.code)}
              className={`w-full flex items-center justify-between px-4 py-2.5 text-sm transition-colors ${
                i18n.language === lang.code
                  ? 'text-blue-700 dark:text-blue-300 bg-[var(--color-accent-soft)]'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-hover-surface)]'
              }`}
            >
              <div className='flex flex-col items-start'>
                <span className='font-semibold leading-tight'>{lang.label}</span>
                <span className='text-xs text-slate-400 dark:text-slate-500'>{lang.full}</span>
              </div>
              {i18n.language === lang.code ? (
                <Check size={14} className='text-blue-600 dark:text-blue-400' />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};
