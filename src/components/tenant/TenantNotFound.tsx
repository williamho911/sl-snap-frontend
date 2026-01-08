/**
 * Custom 404 page for invalid tenant subdomains
 */

interface TenantNotFoundProps {
  subdomain: string | null
}

export function TenantNotFound({ subdomain }: TenantNotFoundProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full px-6 py-12 text-center">
        <h1 className="text-8xl font-bold text-gray-300 mb-4">
          404
        </h1>

        <h2 className="text-2xl font-semibold text-gray-900 mb-2">
          URL Not Found
        </h2>

        <p className="text-gray-500 mb-4">
          {subdomain ? (
            <>
              The subdomain <span className="font-medium text-gray-700">"{subdomain}"</span> does not exist.
            </>
          ) : (
            'The requested page could not be found.'
          )}
        </p>

        <p className="text-sm text-gray-400">
          Please contact your CMRS administrator for assistance.
        </p>
      </div>
    </div>
  )
}
