import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, BookOpen, CheckCircle2, Loader2, MessageSquare, Trash2, UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Page } from '@/components/layout/AppShell';
import { DocIcon } from '@/components/shared';
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, SkeletonList } from '@/components/ui';
import { qk, useDocuments } from '@/hooks/queries';
import { api, errorMessage } from '@/lib/api';
import { cn, formatBytes, timeAgo } from '@/lib/utils';
const MAX_MB = 15;
function StatusBadge({ doc }) {
  if (doc.status === 'ready')
    return (
      <Badge variant="success">
        <CheckCircle2 className="size-3" /> Ready
      </Badge>
    );
  if (doc.status === 'failed')
    return (
      <Badge variant="danger" title={doc.error}>
        <AlertCircle className="size-3" /> Failed
      </Badge>
    );
  return (
    <Badge variant="warning">
      <Loader2 className="size-3 animate-spin" /> Processing
    </Badge>
  );
}
export function LibraryPage() {
  const { data: docs, isLoading, error, refetch } = useDocuments();
  const queryClient = useQueryClient();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const upload = useMutation({
    mutationFn: (file) => {
      const form = new FormData();
      form.append('file', file);
      return api.upload('/documents', form);
    },
    onSuccess: ({ document }) => {
      toast.success(`Uploaded "${document.title}" — processing…`);
      void queryClient.invalidateQueries({ queryKey: qk.documents });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  const remove = useMutation({
    mutationFn: (id) => api.delete(`/documents/${id}`),
    onSuccess: () => {
      toast.success('Document deleted');
      void queryClient.invalidateQueries({ queryKey: qk.documents });
      void queryClient.invalidateQueries({ queryKey: qk.decks });
      void queryClient.invalidateQueries({ queryKey: qk.quizzes });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  // Client-side validation for fast feedback; the server re-validates everything.
  function handleFiles(files) {
    const file = files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      return toast.error('Only PDF files are supported');
    }
    if (file.size > MAX_MB * 1024 * 1024) return toast.error(`File is too large (max ${MAX_MB} MB)`);
    upload.mutate(file);
  }
  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  }
  return (
    <Page>
      <PageHeader
        title="Library"
        description="Your study material. Upload documentation, books or course notes as PDF."
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'mb-8 flex flex-col items-center justify-center rounded-xl border-2 border-dashed bg-white px-6 py-10 text-center transition-colors',
          dragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300',
        )}
      >
        <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
          {upload.isPending ? <Loader2 className="size-6 animate-spin" /> : <UploadCloud className="size-6" />}
        </div>
        <p className="font-medium text-slate-900">{upload.isPending ? 'Uploading…' : 'Drag & drop a PDF here'}</p>
        <p className="mt-1 text-sm text-slate-500">Text-based PDFs up to {MAX_MB} MB and 300 pages</p>
        <Button
          className="mt-4"
          variant="outline"
          onClick={() => inputRef.current?.click()}
          disabled={upload.isPending}
        >
          Choose file
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {isLoading ? (
        <SkeletonList rows={3} />
      ) : error ? (
        <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
      ) : !docs?.length ? (
        <EmptyState
          icon={<BookOpen />}
          title="Your library is empty"
          description="Upload your first PDF — for example the official docs of the framework you're learning — and DevMentor will index it for chat, flashcards and quizzes."
        />
      ) : (
        <div className="grid gap-3">
          {docs.map((doc) => (
            <Card key={doc._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <DocIcon />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-medium text-slate-900">{doc.title}</p>
                  <StatusBadge doc={doc} />
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatBytes(doc.sizeBytes)}
                  {doc.status === 'ready' && ` · ${doc.pageCount} pages · ${doc.chunkCount} chunks`} ·{' '}
                  {timeAgo(doc.createdAt)}
                </p>
                {doc.status === 'failed' && doc.error && <p className="mt-1 text-xs text-red-600">{doc.error}</p>}
              </div>
              <div className="flex gap-2">
                {doc.status === 'ready' && (
                  <Link to={`/chat?doc=${doc._id}`}>
                    <Button variant="outline" size="sm">
                      <MessageSquare /> Chat
                    </Button>
                  </Link>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${doc.title}`}
                  loading={remove.isPending && remove.variables === doc._id}
                  onClick={() => {
                    if (confirm(`Delete "${doc.title}"? Its flashcards and quizzes will be deleted too.`))
                      remove.mutate(doc._id);
                  }}
                >
                  <Trash2 className="text-red-600" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}
