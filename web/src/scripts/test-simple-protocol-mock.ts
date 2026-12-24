// Standalone, provider-free smoke test. See src/integration for assertions.
import { plan } from '../lib/journey';
import { models, sampleServices } from '../lib/sample';
plan(models[0], 80, sampleServices('Highland pass')).then(({ distanceKm, finalSoC, visits }) =>
  console.log({ distanceKm, finalSoC, visits }),
);
