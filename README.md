# Relay Social Desktop

Standalone static desktop web client, built from published Relay Social 0.5 build 16. Same existing Supabase backend, same account and chat data, separate browser origin. Deploy the docs directory with a static host. The service worker checks the official cashhwocky/RelaySocial GitHub release API, caches all verified public assets by exact commit and serves a new release on reload; it never caches private messages or API responses. The original iOS website and Android main branch remain unchanged.
