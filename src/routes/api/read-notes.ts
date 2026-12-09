import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/api/read-notes')({
  server: { handlers: { POST: async ({ request }) => {
    const { studyResponse } = await import('@/lib/study-ai.server');
    return studyResponse(request, 'read');
  } } },
});
