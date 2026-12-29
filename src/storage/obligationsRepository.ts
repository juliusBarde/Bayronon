import type { Bill, NewObligation, Obligation, ResolvedStatus, SavedOccurrence } from '../models';

function unsupportedPlatformError(): Error {
  return new Error('Obligation persistence is currently available on Android and iOS only.');
}

export async function listObligations(): Promise<Obligation[]> {
  throw unsupportedPlatformError();
}

export async function createObligation(_input: NewObligation): Promise<Obligation> {
  throw unsupportedPlatformError();
}

export async function updateObligation(_obligation: Obligation, _input: NewObligation): Promise<Obligation> {
  throw unsupportedPlatformError();
}

export async function deleteObligation(_id: number): Promise<void> {
  throw unsupportedPlatformError();
}

export async function listOccurrences(): Promise<SavedOccurrence[]> {
  throw unsupportedPlatformError();
}

export async function saveOccurrence(_bill: Bill, _status: ResolvedStatus): Promise<SavedOccurrence> {
  throw unsupportedPlatformError();
}
