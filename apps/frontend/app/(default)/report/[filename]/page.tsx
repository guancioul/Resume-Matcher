'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import ArrowLeft from 'lucide-react/dist/esm/icons/arrow-left';
import { Button } from '@/components/ui/button';

export default function ReportPage() {
  const { filename } = useParams<{ filename: string }>();
  const router = useRouter();
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!filename) return;
    fetch(`/api/v1/reports/${encodeURIComponent(filename)}`)
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.text();
      })
      .then(setContent)
      .catch(() => setError(true));
  }, [filename]);

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <div className="mb-6">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      </div>

      {error ? (
        <p className="font-mono text-sm text-destructive">Report not found: {filename}</p>
      ) : content === null ? (
        <p className="font-mono text-sm text-steel-grey">Loading…</p>
      ) : (
        <article className="prose prose-sm max-w-none dark:prose-invert
          prose-headings:font-mono prose-headings:font-bold
          prose-h1:text-2xl prose-h2:text-lg prose-h2:border-b prose-h2:border-border prose-h2:pb-1
          prose-strong:font-semibold prose-code:text-xs prose-code:bg-muted prose-code:px-1 prose-code:rounded
          prose-ul:list-disc prose-ol:list-decimal">
          <ReactMarkdown>{content}</ReactMarkdown>
        </article>
      )}
    </div>
  );
}
