# Studio preview

The preview runs at `/studio` in the public Next.js app. Anyone with the URL can open it. The sitemap and main navigation omit it, its robots metadata requests no indexing, and the canonical URL stays at `/`. Only public CMS data belongs here.

## Local review

Run `DATA_BACKEND=fixture SEED_SOURCE=committed AUTH_MODE=dev MEDIA_PUBLIC_BASE_URL=https://cdn.example.com pnpm --filter @portfolio/web dev`, then open `/studio`. Committed data uses a demo identity. The miniature, home base, working hours and fallback AI product headline are specific to Khubaib. Published experience controls the company list. A role without a recognized city is still available in the timeline and company list. Add known city coordinates and a time zone in `apps/web/src/features/studio/data.ts` when adding a new location.

The poster links open chat, products, experience and the game. Entering the room loads the simulation. Opening Experience can load Three.js separately for the globe. Lite mode defaults on narrow screens and devices reporting four or fewer logical processors. Reduced motion starts the simulation paused. Exit 3D releases scene resources. The four desktop companions offer prompts for the existing portfolio assistant. Read aloud uses the browser's speech synthesis when available.

The preview uses the public data loaders and the existing cache purge described in [ADR 0008](adr/0008-on-demand-content-invalidation.md). No new persistence, model credentials or AWS resources are required. The icon files carry the LobeHub MIT license in the assets folder. Land geometry is simplified from public domain Natural Earth data. Both preview images are renders of the scene.

## Release

1. Run the repository checks and Playwright suite. Verify a production build on desktop and mobile, including WebGL loss, keyboard controls, a company detail, chat, contact and the résumé. Check frame pacing after entering the world separately from page load.
2. After review and CI, merging the preview to main uses the existing AWS deployment. Verify the published data, Islamabad marker, CDN assets, assistant, contact and current homepage on the deployed site. Check a physical lower-end phone before promoting the preview.
3. Keep the homepage unchanged until sign-off. In a separate change, promote the studio to the indexable root, keep existing project and résumé URLs, update the site frame and metadata, and run the existing homepage Lighthouse gates. Roll back by reverting that promotion through the same pipeline. A preview-only problem can be rolled back by reverting the preview change.
