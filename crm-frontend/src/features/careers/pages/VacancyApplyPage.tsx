import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, CheckCircle2, FileUp } from 'lucide-react';
import { TranslateBtn } from '@/components/TranslateBtn';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { submitJobApplication } from '@/lib/http/careers';
import { usePublishedVacancy } from '@/hooks/queries/usePublishedVacancies';
import { getApiErrorMessage } from '@/errors';
import { btnPrimary, card, input, label, page, pageSubtitle, pageTitle } from '@/styles/theme';

export default function VacancyApplyPage() {
  const { vacancyId } = useParams();
  const id = Number(vacancyId);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: vacancy, isLoading, isError } = usePublishedVacancy(id);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!cvFile || !vacancy) return;

    setError('');
    setIsSubmitting(true);

    try {
      const result = await submitJobApplication(vacancy.id, {
        name,
        email,
        phone,
        cover_letter: coverLetter,
        cv: cvFile,
      });
      setSuccessMessage(result.message);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('Careers.applyFailed')));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (successMessage) {
    return (
      <div className={`${page} flex min-h-screen items-center justify-center px-4`}>
        <div className={`${card} w-full max-w-md p-8 text-center`}>
          <CheckCircle2 className='mx-auto mb-4 text-emerald-600' size={40} />
          <h2 className='text-xl font-bold text-[var(--color-text-primary)]'>
            {t('Careers.applySuccessTitle')}
          </h2>
          <p className='mt-2 text-sm text-[var(--color-text-muted)]'>{successMessage}</p>
          <button
            type='button'
            className={`${btnPrimary} mt-6 w-full`}
            onClick={() => navigate('/careers')}
          >
            {t('Careers.backToVacancies')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`${page} min-h-screen px-4 py-10`}>
      <div className='mx-auto max-w-2xl'>
        <div className='mb-6 flex items-center justify-between gap-4'>
          <Link to='/careers' className='inline-flex items-center gap-1 text-sm text-blue-600'>
            <ArrowLeft size={16} />
            {t('Careers.backToVacancies')}
          </Link>
          <div className='flex items-center gap-2'>
            <ThemeToggle />
            <TranslateBtn />
          </div>
        </div>

        {isLoading ? <SkeletonLayout variant='admin-table' /> : null}
        {isError || (!isLoading && !vacancy) ? (
          <div className={`${card} p-6 text-sm text-red-600`}>{t('Careers.vacancyNotFound')}</div>
        ) : null}

        {vacancy ? (
          <>
            <div className='mb-6'>
              <h1 className={pageTitle}>{vacancy.title}</h1>
              <p className={`${pageSubtitle} whitespace-pre-wrap`}>{vacancy.description}</p>
              {vacancy.requirements ? (
                <div
                  className={`${card} mt-4 p-4 text-sm whitespace-pre-wrap text-[var(--color-text-secondary)]`}
                >
                  <p className='mb-2 font-semibold'>{t('Careers.requirements')}</p>
                  {vacancy.requirements}
                </div>
              ) : null}
            </div>

            <form onSubmit={handleSubmit} className={`${card} space-y-5 p-6`}>
              <h2 className='text-lg font-semibold text-[var(--color-text-primary)]'>
                {t('Careers.applyFormTitle')}
              </h2>

              <div>
                <label className={label} htmlFor='apply-name'>
                  {t('Careers.name')}
                </label>
                <input
                  id='apply-name'
                  className={input}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className={label} htmlFor='apply-email'>
                  {t('Careers.email')}
                </label>
                <input
                  id='apply-email'
                  type='email'
                  className={input}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className={label} htmlFor='apply-phone'>
                  {t('Careers.phone')}
                </label>
                <input
                  id='apply-phone'
                  className={input}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder='+380...'
                />
              </div>

              <div>
                <label className={label} htmlFor='apply-cover'>
                  {t('Careers.coverLetter')}
                </label>
                <textarea
                  id='apply-cover'
                  className={`${input} min-h-32 resize-y`}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder={t('Careers.coverLetterPlaceholder')}
                  required
                />
              </div>

              <div>
                <label className={label} htmlFor='apply-cv'>
                  {t('Careers.cv')}
                </label>
                <label
                  htmlFor='apply-cv'
                  className='flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-surface-muted)] px-4 py-4 text-sm text-[var(--color-text-secondary)] hover:border-blue-300'
                >
                  <FileUp size={18} className='shrink-0 text-blue-600' />
                  <span>{cvFile ? cvFile.name : t('Careers.cvHint')}</span>
                </label>
                <input
                  id='apply-cv'
                  type='file'
                  accept='.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                  className='sr-only'
                  onChange={(e) => setCvFile(e.target.files?.[0] ?? null)}
                  required
                />
                <p className='mt-1 text-xs text-[var(--color-text-muted)]'>
                  {t('Careers.cvFormats')}
                </p>
              </div>

              {error ? (
                <div className='rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700'>
                  {error}
                </div>
              ) : null}

              <button
                type='submit'
                disabled={isSubmitting || !cvFile}
                className={`${btnPrimary} w-full py-3`}
              >
                {isSubmitting ? t('Careers.submitting') : t('Careers.submitApplication')}
              </button>
            </form>
          </>
        ) : null}
      </div>
    </div>
  );
}
