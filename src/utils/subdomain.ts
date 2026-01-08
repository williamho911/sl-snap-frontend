/**
 * Subdomain utility functions for tenant routing
 */

/**
 * Extract subdomain from current URL
 * Example: For "acme.domain.com", returns "acme"
 * Example: For "localhost:5173" or "domain.com", returns null
 */
export function getSubdomain(): string | null {
  const hostname = window.location.hostname

  // Handle localhost (no subdomain)
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return null
  }

  // Split hostname by dots
  const parts = hostname.split('.')

  // If we have more than 2 parts (e.g., "acme.domain.com"), first part is subdomain
  // Skip common subdomains like "www"
  if (parts.length > 2) {
    const subdomain = parts[0]
    // Ignore common non-tenant subdomains
    if (['www', 'api', 'app', 'admin', 'mail', 'ftp'].includes(subdomain)) {
      return null
    }
    return subdomain
  }

  // For development with custom hosts (e.g., "acme.localhost")
  if (parts.length === 2 && parts[1] === 'localhost') {
    return parts[0]
  }

  return null
}

/**
 * Check if current URL has a subdomain
 */
export function hasSubdomain(): boolean {
  return getSubdomain() !== null
}

/**
 * Build URL with subdomain
 * @param subdomain - The tenant slug to use as subdomain
 * @param path - Optional path to append
 */
export function buildSubdomainUrl(subdomain: string, path: string = '/'): string {
  const { protocol, hostname, port } = window.location

  // Get the base domain (remove any existing subdomain)
  const parts = hostname.split('.')
  let baseDomain: string

  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    // For localhost, use subdomain.localhost
    baseDomain = 'localhost'
  } else if (parts.length > 2) {
    // Remove existing subdomain
    baseDomain = parts.slice(1).join('.')
  } else {
    baseDomain = hostname
  }

  const portSuffix = port ? `:${port}` : ''
  return `${protocol}//${subdomain}.${baseDomain}${portSuffix}${path}`
}
