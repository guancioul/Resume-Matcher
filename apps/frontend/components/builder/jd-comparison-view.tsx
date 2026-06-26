'use client';

import { useMemo, useState, useEffect } from 'react';
import { type ResumeData } from '@/components/dashboard/resume-component';
import { extractKeywords, calculateMatchStats } from '@/lib/utils/keyword-matcher';
import { fetchJob, type JobKeywords } from '@/lib/api/resume';
import { JDDisplay } from './jd-display';
import { HighlightedResumeView } from './highlighted-resume-view';
import { CheckCircle, Target, Sparkles } from 'lucide-react';
import { useTranslations } from '@/lib/i18n';

interface JDComparisonViewProps {
  jobDescription: string;
  jobId?: string | null;
  resumeData: ResumeData;
}

/**
 * Split view comparing job description with resume.
 * Left: JD (read-only)
 * Right: Resume with matching keywords highlighted
 */
export function JDComparisonView({ jobDescription, jobId, resumeData }: JDComparisonViewProps) {
  const { t } = useTranslations();

  // If this job has already gone through an "Improve" call, the backend has a
  // cached, LLM-extracted job_keywords (required_skills/preferred_skills/keywords)
  // — far less noisy than splitting every non-stopword in the raw JD prose.
  // Falls back to null (and thus to raw-text extraction below) for jobs that
  // haven't been tailored yet, or if the fetch fails.
  const [jobKeywordsData, setJobKeywordsData] = useState<JobKeywords | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!jobId) {
      setJobKeywordsData(null);
      return;
    }
    fetchJob(jobId)
      .then((job) => {
        if (!cancelled) setJobKeywordsData(job.job_keywords ?? null);
      })
      .catch(() => {
        if (!cancelled) setJobKeywordsData(null);
      });
    return () => {
      cancelled = true;
    };
  }, [jobId]);

  // Prefer the curated skill/keyword phrases from the smart extraction over
  // the full JD prose — same tokenizer either way, just a cleaner input text.
  const usingSmartKeywords = jobKeywordsData != null;
  const keywordSourceText = useMemo(() => {
    if (!jobKeywordsData) return jobDescription;
    const curated = [
      ...(jobKeywordsData.required_skills ?? []),
      ...(jobKeywordsData.preferred_skills ?? []),
      ...(jobKeywordsData.keywords ?? []),
    ];
    return curated.length > 0 ? curated.join(', ') : jobDescription;
  }, [jobKeywordsData, jobDescription]);

  // Extract keywords from JD (or from the curated extraction, when available)
  const keywords = useMemo(() => extractKeywords(keywordSourceText), [keywordSourceText]);

  // Build full resume text for stats calculation
  const resumeText = useMemo(() => {
    const parts: string[] = [];

    if (resumeData.summary) parts.push(resumeData.summary);

    resumeData.workExperience?.forEach((exp) => {
      if (exp.title) parts.push(exp.title);
      if (exp.company) parts.push(exp.company);
      exp.description?.forEach((d) => parts.push(d));
    });

    resumeData.education?.forEach((edu) => {
      if (edu.degree) parts.push(edu.degree);
      if (edu.institution) parts.push(edu.institution);
    });

    resumeData.personalProjects?.forEach((proj) => {
      if (proj.name) parts.push(proj.name);
      if (proj.role) parts.push(proj.role);
      proj.description?.forEach((d) => parts.push(d));
    });

    if (resumeData.additional) {
      resumeData.additional.technicalSkills?.forEach((s) => parts.push(s));
      resumeData.additional.languages?.forEach((l) => parts.push(l));
      resumeData.additional.certificationsTraining?.forEach((c) => parts.push(c));
    }

    return parts.join(' ');
  }, [resumeData]);

  // Calculate match statistics
  const stats = useMemo(() => calculateMatchStats(resumeText, keywords), [resumeText, keywords]);

  return (
    <div className="h-full flex flex-col">
      {/* Stats Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-paper-tint">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-mono">
              {t('builder.jdMatch.stats.keywordsExtracted', { count: keywords.size })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span className="text-sm font-mono">
              {t('builder.jdMatch.stats.matchesFound', { count: stats.matchCount })}
            </span>
          </div>
          {usingSmartKeywords && (
            <div className="flex items-center gap-1.5" title="Using AI-extracted required/preferred skills instead of raw JD text">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              <span className="text-xs font-mono text-purple-600">smart keywords</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-mono text-ink-soft">
            {t('builder.jdMatch.stats.matchRateLabel')}
          </span>
          <span
            className={`text-lg font-bold ${
              stats.matchPercentage >= 50
                ? 'text-green-600'
                : stats.matchPercentage >= 30
                  ? 'text-yellow-600'
                  : 'text-red-600'
            }`}
          >
            {stats.matchPercentage}%
          </span>
        </div>
      </div>

      {/* Split View */}
      <div className="flex-1 grid grid-cols-2 min-h-0">
        {/* Left: JD */}
        <div className="border-r border-paper-tint overflow-hidden">
          <JDDisplay content={jobDescription} />
        </div>

        {/* Right: Resume with highlights */}
        <div className="overflow-hidden">
          <HighlightedResumeView resumeData={resumeData} keywords={keywords} />
        </div>
      </div>
    </div>
  );
}
