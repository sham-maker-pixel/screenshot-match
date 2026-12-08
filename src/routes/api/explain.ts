import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/api/explain')({
  server: { handlers: { POST: async ({ request }) => {
    const { studyResponse } = await import('@/lib/study-ai.server');
    return studyResponse(request, 'explain');
  } } },
});
