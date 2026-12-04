'use client';

import { type FormEvent, useState } from 'react';
import type { Language } from '@backend/services/access';
import type { Answer } from '@backend/services/answer';
import { Button } from '@/components/ui/button';
import { SPEECH_LOCALE } from '@/hooks/use-speech';
import { AnswerCard } from './answer-card';
import { MicButton } from './mic-button';

interface Exchange {
  question: string;
  answer: Answer;
}

const EXAMPLE_QUESTIONS = [
  'What is the onion price in my mandi today?',
  'When will my order be delivered?',
  'When is my next loan installment due?',
  'Which schemes can I apply for?',
  'My wheat leaves have yellow spots. What should I do?',
];

export function Assistant({ language }: { language: Language }) {
  const [question, setQuestion] = useState('');
  const [inputMode, setInputMode] = useState<'text' | 'voice'>('text');
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!text || pending) return;

    setPending(true);
    setError(null);
    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question: text, inputMode }),
      });
      if (!response.ok) throw new Error(`Status ${response.status}`);
      const answer = (await response.json()) as Answer;
      setExchanges((previous) => [{ question: text, answer }, ...previous]);
      setQuestion('');
      setInputMode('text');
    } catch {
      setError('Could not get an answer. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="assistant-heading" className="grid gap-8 lg:grid-cols-[.72fr_1.28fr]">
      <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 border-b border-border pb-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#a27bff]">Advisory terminal</p>
        <h2 id="assistant-heading" className="text-3xl font-semibold tracking-tight">
          Ask KisanVaani
        </h2>
        <p className="text-pretty text-sm text-muted-foreground">
          Prices, orders, loans, schemes, crop care and weather. Each answer names the records it used.
          {language !== 'en' && language !== 'hi' && language !== 'mr'
            ? ' Telugu and Tamil answers are shown in English for now.'
            : ''}
        </p>
      </div>

      <form onSubmit={ask} className="flex flex-col gap-3">
        <label htmlFor="question" className="text-sm font-medium">
          Your question
        </label>
        <textarea
          id="question"
          value={question}
          onChange={(event) => {
            setQuestion(event.target.value);
            setInputMode('text');
          }}
          rows={3}
          maxLength={1000}
          placeholder="Type or speak your question"
          className="w-full resize-y rounded-none border border-input bg-[#0b0820]/70 px-4 py-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
        />
        <div className="flex flex-wrap items-center gap-3">
          <MicButton
            locale={SPEECH_LOCALE[language]}
            onTranscript={(text) => {
              setQuestion(text);
              setInputMode('voice');
            }}
          />
          <Button type="submit" disabled={pending || question.trim().length === 0} className="rounded-none bg-[#f4f2ff] text-[#080511] hover:bg-[#b9a6ff]">
            {pending ? 'Checking records...' : 'Ask'}
          </Button>
        </div>
      </form>

      {exchanges.length === 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Try asking</p>
          <ul className="flex flex-wrap gap-2">
            {EXAMPLE_QUESTIONS.map((example) => (
              <li key={example}>
                <button
                  type="button"
                  onClick={() => {
                    setQuestion(example);
                    setInputMode('text');
                  }}
                  className="min-h-11 rounded-none border border-border px-4 py-2 text-left text-sm transition-colors hover:border-[#a27bff]/60 hover:bg-[#a27bff]/5"
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      </div>
      <div className="min-w-0 border-t border-border pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
      <ol aria-live="polite" className="flex flex-col gap-4">
        {exchanges.map((exchange, index) => (
          <li key={`${index}-${exchange.question}`}>
            <AnswerCard question={exchange.question} answer={exchange.answer} />
          </li>
        ))}
      </ol>
      </div>
    </section>
  );
}
