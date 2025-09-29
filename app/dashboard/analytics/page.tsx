export default function AnalyticsPage() {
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
        {/* Main Analytics Content */}
        <main className="container mx-auto px-6 py-8 max-w-7xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Analytics</h1>
            <p className="text-gray-400">Track your website performance and visitor insights.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-6">
              <h3 className="text-sm font-medium text-gray-400 mb-2">Total Visitors</h3>
              <p className="text-2xl font-bold text-white">0</p>
            </div>
            <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-6">
              <h3 className="text-sm font-medium text-gray-400 mb-2">Page Views</h3>
              <p className="text-2xl font-bold text-white">0</p>
            </div>
            <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-6">
              <h3 className="text-sm font-medium text-gray-400 mb-2">Bounce Rate</h3>
              <p className="text-2xl font-bold text-white">0%</p>
            </div>
            <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-6">
              <h3 className="text-sm font-medium text-gray-400 mb-2">Avg. Session</h3>
              <p className="text-2xl font-bold text-white">0m</p>
            </div>
          </div>

          <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-8 text-center">
            <h2 className="text-xl font-semibold text-white mb-4">No Analytics Data</h2>
            <p className="text-gray-400 mb-6">Deploy your first project to start collecting analytics data.</p>
          </div>
        </main>
      </div>
    </div>
  );
}