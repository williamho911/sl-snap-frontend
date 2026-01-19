/**
 * TenantValidator - Validates subdomain against tenant slugs
 * Wraps the app and shows 404 if subdomain is invalid
 */
import { useEffect, useState, ReactNode } from 'react'
import { getSubdomain, hasSubdomain } from '@/utils/subdomain'
import { tenantService } from '@/api/tenant'
import { useStore } from '@/store'
import { TenantNotFound } from './TenantNotFound'
import { Loader2 } from 'lucide-react'
import { useAuthTransfer } from '@/hooks/use-auth-transfer'

interface TenantValidatorProps {
  children: ReactNode
}

type ValidationState = 'loading' | 'valid' | 'invalid' | 'no-subdomain'

export function TenantValidator({ children }: TenantValidatorProps) {
  const [validationState, setValidationState] = useState<ValidationState>('loading')
  const [subdomain, setSubdomain] = useState<string | null>(null)
  const setTenant = useStore((state) => state.setTenant)

  // Restore auth session from URL hash if switching tenants
  useAuthTransfer()

  useEffect(() => {
    async function validateTenant() {
      const currentSubdomain = getSubdomain()
      setSubdomain(currentSubdomain)

      // If no subdomain, allow access (might be main domain or localhost)
      if (!currentSubdomain) {
        setValidationState('no-subdomain')
        return
      }

      try {
        // Validate subdomain against backend
        const tenant = await tenantService.validateTenantBySlug(currentSubdomain)

        if (tenant) {
          // Valid tenant - store in global state and allow access
          setTenant(tenant)
          setValidationState('valid')
        } else {
          // Invalid subdomain - show 404
          setValidationState('invalid')
        }
      } catch (error) {
        console.error('Tenant validation error:', error)
        // On error, show 404 to be safe
        setValidationState('invalid')
      }
    }

    validateTenant()
  }, [setTenant])

  // Show loading state while validating
  if (validationState === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-gray-600">Loading workspace...</p>
        </div>
      </div>
    )
  }

  // Show 404 for invalid subdomain
  if (validationState === 'invalid') {
    return <TenantNotFound subdomain={subdomain} />
  }

  // Valid tenant or no subdomain - render children
  return <>{children}</>
}
