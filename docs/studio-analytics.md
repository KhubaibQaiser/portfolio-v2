# Studio launch analytics

Use a private PostHog dashboard for this report. Keep the public site independent of PostHog read credentials.

## Links to share

- [LinkedIn](https://khubaibqaiser.com/?utm_source=linkedin&utm_medium=social&utm_campaign=studio_launch)
- [Instagram](https://khubaibqaiser.com/?utm_source=instagram&utm_medium=social&utm_campaign=studio_launch)
- [X](https://khubaibqaiser.com/?utm_source=x&utm_medium=social&utm_campaign=studio_launch)
- [YouTube](https://khubaibqaiser.com/?utm_source=youtube&utm_medium=social&utm_campaign=studio_launch)

The browser sets `studio_launch_source` for the tab session when a page loads with one of these campaign sources. The earlier `?ref=linkedin-studio` link also works. A new tagged visit can replace the source. Untagged visits may still have a referrer. Keep query strings free of personal information as pageviews include the URL.

## Which channel brings engaged visitors?

Run this in the [PostHog SQL editor](https://posthog.com/docs/sql/expressions). It counts distinct sessions at each outcome, so one person taking 20 shots adds one playing session. The columns are independent. A visitor can go straight to Contact without exploring the room.

```sql
SELECT
    properties.studio_launch_source AS channel,
    uniqExactIf(properties.$session_id, event = '$pageview') AS visits,
    uniqExactIf(properties.$session_id, event = 'portfolio_studio_interaction') AS explored,
    uniqExactIf(properties.$session_id,
        event = 'portfolio_basketball_shot' OR
        (event = 'portfolio_arcade_round' AND properties.phase = 'started')) AS played,
    uniqExactIf(properties.$session_id, event = 'portfolio_role_viewed') AS roles,
    uniqExactIf(properties.$session_id, event = 'portfolio_project_viewed') AS projects,
    uniqExactIf(properties.$session_id, event = 'portfolio_chat_message_sent') AS asked,
    uniqExactIf(properties.$session_id, event = 'portfolio_resume_pdf_download') AS downloads,
    uniqExactIf(properties.$session_id, event = 'portfolio_contact_intent') AS email_actions,
    uniqExactIf(properties.$session_id,
        event = 'portfolio_contact_submit' AND properties.result = 'success') AS leads
FROM events
WHERE timestamp >= now() - INTERVAL 30 DAY
    AND properties.$host = 'khubaibqaiser.com'
    AND properties.$session_id IS NOT NULL
    AND properties.studio_launch_source IN ('linkedin', 'instagram', 'x', 'youtube')
GROUP BY channel
ORDER BY visits DESC
```

For an ordered funnel, start with a homepage `$pageview`, then `portfolio_project_viewed`, then `portfolio_contact_submit` with `result = success`. Count within a session and break down by launch source. Compare with a separate funnel ending at `portfolio_resume_pdf_download`. A mailto click or address copy indicates intent only.

## What do visitors explore?

Filter to the production host. Use these event breakdowns alongside the channel report.

| Question                       | Event and properties                                                                                                                                                                                           |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where do people navigate?      | `portfolio_primary_nav_click` by `location` and `label`, `portfolio_studio_panel` by `panel`                                                                                                                   |
| Which projects and roles?      | `portfolio_project_filter` by `type`, `portfolio_project_selected` by `slug` and `filter`, `portfolio_role_viewed` by `company` and `view`                                                                     |
| Which room controls?           | `portfolio_studio_interaction` by `action` and `target`. Automatic routines and camera movements are excluded. Rotate and zoom count once each per renderer.                                                   |
| How do people play?            | `portfolio_basketball_shot` by `method`, `portfolio_basketball_scored` by event count. Its score is cumulative. `portfolio_arcade_round` by `phase` and `score`. Resuming and the autonomous TV add no starts. |
| Do visitors use the assistant? | Compare `portfolio_chat_opened` with `portfolio_chat_message_sent`. Only message length buckets are needed.                                                                                                    |

## Where does 3D struggle?

- Break down `portfolio_studio_renderer` by device type and `mode`. Compare median and 95th percentile `ready_ms` separately for standard and lite. Timing starts when the renderer is requested. A visitor may change modes in a single session.
- Separate `fallback` from `invite`. An invitation can reflect reduced motion, connection preferences, a WebGL performance caveat or a visitor disabling 3D. Use `reason` to distinguish them.
- Filter `portfolio_studio_performance` to `phase = sample`. Compare median `fps` and `slow_frame_percent` by device type within each mode. Lite intentionally renders less often. A slow interval exceeds 74 ms. Each renderer reports once after five active seconds. Short visits can have no sample.
- Count distinct sessions with `phase = resolution_reduced` to see how often the renderer adapts. A single renderer may step down more than once.

## Verify after deploying

Open a tagged link, explore the room, visit a project and download the resume. Check the event sequence and source in the private project. Test contact and chat with local fixtures to avoid creating real enquiries or model calls. Keep autocapture, heatmaps and session recording disabled. Never include chat text, form values or credentials in custom event properties.
