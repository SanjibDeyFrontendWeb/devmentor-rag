import { useState } from 'react';
import { DocumentSelect } from './shared';
import { Button, Dialog, Field, Input, Select } from './ui';
/** Shared "generate from a document" form for flashcards and quizzes. */
export function GenerateDialog({
  open,
  onClose,
  title,
  description,
  counts,
  defaultCount,
  withDifficulty,
  loading,
  onSubmit,
}) {
  const [documentId, setDocumentId] = useState('');
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(defaultCount);
  const [difficulty, setDifficulty] = useState('mixed');
  function submit(e) {
    e.preventDefault();
    if (!documentId) return;
    onSubmit({ documentId, topic: topic.trim() || null, count, difficulty });
  }
  return (
    <Dialog open={open} onClose={loading ? () => undefined : onClose} title={title} description={description}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Document" htmlFor="gen-doc">
          <DocumentSelect id="gen-doc" value={documentId} onChange={setDocumentId} />
        </Field>
        <Field
          label="Topic (optional)"
          htmlFor="gen-topic"
          hint='Focus on one area, e.g. "goroutines" or "React hooks". Leave empty to cover the whole document.'
        >
          <Input
            id="gen-topic"
            value={topic}
            maxLength={120}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. error handling"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="How many" htmlFor="gen-count">
            <Select id="gen-count" value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {counts.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </Field>
          {withDifficulty && (
            <Field label="Difficulty" htmlFor="gen-diff">
              <Select id="gen-diff" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                <option value="mixed">Mixed</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </Select>
            </Field>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading} disabled={!documentId}>
            {loading ? 'Generating… (~20s)' : 'Generate'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
