export default function DomainsPage() {
  return (
    <div className="flex-1 bg-black relative overflow-hidden">
      {/* Subtle background grid for consistency */}
      <div className="absolute inset-0 opacity-2">
        <div className="absolute top-1/4 left-0 w-full h-px bg-gradient-to-r from-transparent via-orange-500/60 to-transparent"></div>
        <div className="absolute top-3/4 left-0 w-full h-px bg-gradient-to-r from-transparent via-red-500/40 to-transparent"></div>
        <div className="absolute top-0 left-1/4 w-px h-full bg-gradient-to-b from-transparent via-orange-400/40 to-transparent"></div>
        <div className="absolute top-0 right-1/4 w-px h-full bg-gradient-to-b from-transparent via-red-400/40 to-transparent"></div>
      </div>

      <div className="relative z-10">
        {/* Main Domains Content */}
        <main className="container mx-auto px-6 py-8 max-w-7xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Domains</h1>
            <p className="text-gray-400">Manage your custom domains and SSL certificates.</p>
          </div>

          <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-8 text-center">
            <h2 className="text-xl font-semibold text-white mb-4">No Custom Domains</h2>
            <p className="text-gray-400 mb-6">Connect your custom domain to your projects for a professional look.</p>
            <button className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-6 py-3 rounded-lg font-medium hover:from-orange-600 hover:to-red-600 transition-all">
              Add Custom Domain
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Domain Features</h3>
              <ul className="space-y-2 text-gray-400">
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Free SSL certificates
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Automatic HTTPS redirect
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Global CDN
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  DNS management
                </li>
              </ul>
            </div>

            <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Getting Started</h3>
              <ol className="space-y-2 text-gray-400">
                <li className="flex gap-3">
                  <span className="text-orange-500 font-medium">1.</span>
                  Add your custom domain
                </li>
                <li className="flex gap-3">
                  <span className="text-orange-500 font-medium">2.</span>
                  Update your DNS settings
                </li>
                <li className="flex gap-3">
                  <span className="text-orange-500 font-medium">3.</span>
                  Verify domain ownership
                </li>
                <li className="flex gap-3">
                  <span className="text-orange-500 font-medium">4.</span>
                  Deploy your project
                </li>
              </ol>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}