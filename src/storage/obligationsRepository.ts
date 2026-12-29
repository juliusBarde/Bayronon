import type { NewObligation, Obligation } from '../models';

function unsupportedPlatformError(): Error {
  return new Error('Obligation persistence is currently available on Android and iOS only.');
}

export async function listObligations(): Promise<Obligation[]> {
  throw unsupportedPlatformError();
}

export async function createObligation(_input: NewObligation): Promise<Obligation> {
  throw unsupportedPlatformError();
}
