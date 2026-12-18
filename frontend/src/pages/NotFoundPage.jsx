import { Compass } from 'lucide-react';
import { Link } from 'react-router';
import { Page } from '@/components/layout/AppShell';
import { Button, EmptyState } from '@/components/ui';
export function NotFoundPage() {
  return (
    <Page className="max-w-xl">
      <EmptyState
        icon={<Compass />}
        title="Page not found"
        description="This page doesn't exist, or it belongs to another account."
        action={
          <Link to="/dashboard">
            <Button>Back to dashboard</Button>
          </Link>
        }
      />
    </Page>
  );
}
