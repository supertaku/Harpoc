# Phase 3 baseline evaluation

## Method

GPT-6.3 Astra with persistent reasoning directly inspected five application-only screenshots from the isolated `com.harpoc.app.uievaluation` build on the authorized Android phone. The captures use the same 1220 x 2712 portrait display at 480 logical dpi. All displayed account and service labels are fictional. Astra did not claim human usability evidence.

Private images are retained in the Git-ignored `.tmp/phase3/evidence/baseline/` directory: `first-launch.png`, `search.png`, `search-results.png`, `search-no-results.png`, and `shared-home.png`. A sixth capture, `selected-community.png`, was gathered while confirming the selected-resident badge issue after the review.

## Observations

- **First launch:** the fountain dominates the viewport; no resident or doorway is visible. The Credits action is clipped to “Cre…”, and the title nearly meets the demo-pack badge.
- **Search:** the title, field and Close action are readable. Similar search instructions repeat. With three results and the keyboard open, the bottom of the result area sits close to the keyboard. Between the result and no-match states, the centered card moves the field and Close action about 207 physical pixels (69 dp).
- **No match:** the entered synthetic query and explicit empty-state response are shown; there is no visible clear-query control.
- **Selected resident:** the service shortcut and selection ring identify Example Mail, but the badge above the character is a blank cream pill. Astra sampled its center as a flat `#F3EBD2` region, 167 x 82 px.
- **Shared home:** the room has a visible resident and an exit action, but open flooring dominates and the hint strip crosses the lower doorway.

## Evidence-limited rubric

The evaluator found only five dimensions sufficiently evidenced. Scores below are specific to the supplied screenshots; unavailable journeys are not scored.

| Dimension | Weight | Score | Evidence |
| --- | ---: | ---: | --- |
| Visual identity and artistic cohesion | 15% | 5/10 | Dark, mint and amber surfaces are consistent; clipping, repeated pills and a blank badge weaken polish. |
| Community composition and character readability | 15% | 3/10 | The fountain and selection ring read clearly, but residents are absent from the launch view, the home is sparse and the badge is blank. |
| Credential retrieval efficiency | 15% | Not Evaluated | No credential dialogue, reveal or copy journey exists. |
| Navigation and discoverability | 10% | 4/10 | Search, Close and Outside are visible; a header action is clipped and the instructed doorway is not in the launch capture. |
| Gesture quality and responsiveness | 10% | Not Evaluated | No gesture sequence or timing evidence was captured. |
| Character customization experience | 10% | Not Evaluated | Only the entry button was present in evidence. |
| Accessibility and readability | 10% | 5/10 | Text contrast sampled adequately on visible surfaces, but clipping, small controls and a blank badge remain. TalkBack, touch bounds and scaling were not checked. |
| Motion and perceived performance | 10% | Not Evaluated | No recording, frame sequence or measurements were captured. |
| Security communication and trust | 5% | Not Evaluated | The prototype disclosure is visible; masked/revealed credentials, locking and protected lifecycle are absent. |

The five evaluated dimensions contribute 2.10 points out of a possible 5.00 weighted points. Astra correctly declined to calculate an overall score or claim acceptance. This review is **not scoreable overall**. None of journeys A-H is verified end to end. B, C and F have partial screen evidence only.

## Evaluation limitation

The available demo has three fictional in-memory residents, a community, a shared home and partial label search/summoning. It has no vault, account/credential screens, password reveal/copy, Family/SSO, custom identity media, settings or lock lifecycle. Those required states remain unevaluated rather than being represented with invented evidence.
