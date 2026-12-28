import {
  lazy,
  Suspense,
  type ComponentType,
  type LazyExoticComponent,
} from 'react';
import type { PageProps } from './types';
import { Card } from '@/components/ui/card';

const pages: Record<string, LazyExoticComponent<ComponentType<PageProps>>> = {
  overview: lazy(() => import('./Overview')),
  tasks: lazy(() => import('./Tasks')),
  agents: lazy(() => import('./Agents')),
  discovery: lazy(() => import('./Discovery')),
  orchestration: lazy(() => import('./Orchestration')),
  runtime: lazy(() => import('./Runtime')),
  communication: lazy(() => import('./Communication')),
  reviews: lazy(() => import('./Reviews')),
  reputation: lazy(() => import('./Reputation')),
  security: lazy(() => import('./Security')),
  notifications: lazy(() => import('./Notifications')),
};

export function WorkspacePage({
  page,
  ...props
}: PageProps & { page: string }) {
  const Page = pages[page] || Overview;
  if (props.loading && !props.data.agents.length)
    return <Card>Loading workspace...</Card>;
  return (
    <Suspense fallback={<Card>Loading page...</Card>}>
      <Page {...props} />
    </Suspense>
  );
}
