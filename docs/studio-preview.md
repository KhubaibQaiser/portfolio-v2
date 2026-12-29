# Studio preview

The preview runs at `/studio` in the public Next.js app. Anyone with the URL can open it. The sitemap and main navigation omit it, its robots metadata requests no indexing, and the canonical URL stays at `/`. Only public CMS data belongs here.

## Local review

Run `DATA_BACKEND=fixture SEED_SOURCE=committed AUTH_MODE=dev MEDIA_PUBLIC_BASE_URL=https://cdn.example.com pnpm --filter @portfolio/web dev`, then open `/studio`. Committed data uses a demo identity. The miniature, home base, working hours and fallback AI product headline are specific to Khubaib. Published experience controls the company list. A role without a recognized city is still available in the timeline and company list. Add known city coordinates and a time zone in `apps/web/src/features/studio/data.ts` when adding a new location.

## Phase 2 routes and interaction

The unlisted layout serves `/studio`, `/studio/projects`, `/studio/projects/[slug]`, `/studio/resume` and `/studio/contact`. All routes share the portfolio assistant and the Experience dialog. A draft question survives navigation within the layout. Résumé uses the existing public résumé loader and PDF service. Contact uses the existing form, validation and Turnstile configuration. The main site URLs stay unchanged.

The room renders a poster immediately. On capable devices the 3D scene loads automatically. Screen width affects the camera and poster size. Automatic rendering uses Lite for a single reported logical processor, at most 2 GB of reported memory, or at most 4 GB together with four or fewer logical processors. Otherwise the room starts at full detail. Slow frames can lower the rendering resolution without restarting the scene. The Lite toggle saves the visitor’s choice locally. Data saver, 2G, reduced motion or a major WebGL performance caveat leave 3D opt-in. With reduced motion, manual entry starts paused. Without WebGL the poster still opens chat, the AI team, experience and the game. Selecting a glowing dot reveals contextual actions. Room controls contains the map, routine, lights, game, camera and quality settings. Exit 3D releases scene resources. Opening Experience can load Three.js separately for the globe. The four desktop companions offer prompts for the same portfolio assistant. Read aloud uses browser speech synthesis when available. Expand chat fills the visible viewport and keeps the conversation and composer mounted.

Coffee runs through brewing, a seated coffee break and work, both automatically and when selected manually. The table opens a close-up of the break. The TV starts in standby. Enter the play area, then tap the screen or select Turn TV on. The screen and media wall glow have separate power from the floor lamp. With power on, the TV runs the same Neon Rally simulation while Mini Khubaib holds the controller. Select the controller or Start game to play. The treadmill console starts or ends a run, with the belt and elapsed time tied to the room clock.

Hold the play or pause control, press Arrow Up on it, or use Room controls to choose 1×, 1.25× or 1.5×. This speeds up the routine, leaving orbit and visitor games unchanged. At work the desk companions act out scripted engineering decisions. Khubaib sets the task and reviews the suggestion. Paused visitors can select Next line. No model requests run during this demo.

Drag the basketball to aim at the rim, or open Basketball from the map for a closer view, a keyboard shot and automatic ball return. A downward pass through the rim counts once per throw. The score lasts for the mounted scene.

Sound effects and haptics start off. The speaker button toggles sound in the 3D room. Room controls and Neon rally expose both settings where supported. Preferences are saved locally when storage is available. After sound is enabled, the browser fetches one 115 KB mono MP3 with original foley for wooden footsteps, keyboard switches, espresso, ball bounces and arcade hits. Web Audio slices it into individual cues and synthesizes other short effects. The room and game trigger them from animation and collision events. Test vibration on a physical device since browser support alone does not guarantee a vibration motor. Reduced motion removes the ball trail, sparks and landing ripple.

## Editing a project

In Admin → Projects, the Studio case study fields are optional. The original description remains the overview. Add up to ten ordered chapters with a heading, plain text and an optional media-library image. Add up to six ordered videos with a title and optional media-library poster. YouTube and Vimeo links become inline players on demand. Direct HTTPS MP4 and WebM files use native controls. Use permanent links that allow embedding and playback on the portfolio domain. No provider player loads until Play is pressed.

The gallery starts with videos and continues with the cover, gallery images and chapter illustrations. Shared images appear once in the gallery. Cards prefer the cover, first gallery image, video poster, then a chapter illustration. An optional highlight supplies the fallback text. Existing records can display a metric from their published summaries or their project type. The project MCP cannot edit these fields.

The original GymOS entry is matched by slug and repository URL. Its default video is the [walkthrough](https://youtu.be/3KDY6SXwLZM). The poster and four diagrams under `apps/web/src/features/studio/assets/gymos` come from the walkthrough and [project README](https://github.com/KhubaibQaiser/fitness-app). The diagram associations use the existing paragraph headings. CMS video and chapter arrays override these defaults independently, including when those arrays are explicitly cleared.

The preview uses the public data loaders and the existing cache purge described in [ADR 0008](adr/0008-on-demand-content-invalidation.md). No new persistence, model credentials or AWS resources are required. The icon files carry the LobeHub MIT license in the assets folder. Land geometry is simplified from public domain Natural Earth data. Both preview images are renders of the scene.

## Release

1. Run the repository checks and Playwright suite. Verify a production build on desktop and mobile, including WebGL loss, keyboard controls, a company detail, chat, contact and the résumé. Check frame pacing after entering the world separately from page load.
2. After review and CI, merging the preview to main uses the existing AWS deployment. Verify the published data, Islamabad marker, CDN assets, assistant, contact and current homepage on the deployed site. Check a physical lower-end phone before promoting the preview.
3. Keep the homepage unchanged until sign-off. In a separate change, promote the studio to the indexable root, keep existing project and résumé URLs, update the site frame and metadata, and run the existing homepage Lighthouse gates. Roll back by reverting that promotion through the same pipeline. A preview-only problem can be rolled back by reverting the preview change.
