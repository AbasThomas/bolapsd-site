# Skills and tools

## Inspected

| Resource | Verdict |
| --- | --- |
| [anthropics/skills: frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | Read and used. Drove the plan-then-critique pass and the list of defaults to avoid (all-caps eyebrows, mono labels, rounded cards, fade-up entrances). |
| [greensock/gsap-skills](https://github.com/greensock/gsap-skills) (react, scrolltrigger, performance) | Read and used: `useGSAP` with scope and revert, `quickTo` for frequent values, transforms over layout, cleanup of handlers. |
| [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills), [ibelick/prompt-kit](https://github.com/ibelick/prompt-kit), [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | Reached, nothing taken. |
| [Lenis](https://github.com/darkroomengineering/lenis) | Used. |

No third-party skill was installed into the project; their guidance was applied directly.

## Stack

| Choice | Why |
| --- | --- |
| **Vite + React 19 + TypeScript** (kept) | It is what the project already was. Moving to Next.js would mean replacing the setup for a catalogue that is static. Per-route HTML for SEO is written after the build instead. |
| **GSAP + ScrollTrigger**, `@gsap/react` | One animation clock for timelines, scroll scenes, the light and the tape. |
| **Lenis** | Smooth wheel on desktop only. Phones keep native scrolling. |
| **react-router** | Real URLs, back button, shareable filters. |
| **Anybody Variable** | The width axis runs 50 to 150, so type can stretch like tape. Closest open licence match to the wordmark's proportions. |
| **Instrument Sans Variable** | Body text. |

## Considered and left out

- **Motion**: does the same job as GSAP. One library is enough.
- **Three.js / React Three Fiber**: there are no 3D garment files, and faking them would break the "authentic only" rule. The clothes turn using the real front and back photographs. The opening, the studio light and the lookbook viewer are three small plain-WebGL shaders.
- **Tailwind**: the layouts are one-off compositions, so plain CSS stays shorter.
- **A state library**: the bag is about 40 lines on `useSyncExternalStore`.
