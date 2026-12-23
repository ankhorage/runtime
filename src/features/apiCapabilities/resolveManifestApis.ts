import type { ApiDefinitionRegistry, AppManifest } from '@ankhorage/contracts';

/***
 * Returns the API operations a manifest declares. Hosts may hand over a manifest without
 * infrastructure, which declares none.
 */
export function resolveManifestApis(
  manifest: Partial<Pick<AppManifest, 'infra'>> | undefined,
): ApiDefinitionRegistry | undefined {
  return manifest?.infra?.apis;
}
