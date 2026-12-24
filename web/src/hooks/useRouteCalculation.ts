import { useMutation } from '@tanstack/react-query';
import { calculateRoute, type RequestPlan } from '@/actions/route/calculateRoute';
import { geocodeLocation } from '@/actions/map/geocode';
export function useRouteCalculation() {
  return useMutation({
    mutationFn: async ({ request, from, to }: { request: RequestPlan; from: string; to: string }) => {
      if (!request.sample) {
        const [a, b] = await Promise.all([geocodeLocation(from), geocodeLocation(to)]);
        if (!a.success || !b.success)
          throw Error('Place search is unavailable. Check the service configuration.');
        if (!a.data || !b.data) throw Error('Place not found. Enter two locations in India.');
        request = { ...request, start: a.data, end: b.data };
      }
      const result = await calculateRoute(request);
      if (!result.success) throw Error(result.error);
      return result.data;
    },
  });
}
