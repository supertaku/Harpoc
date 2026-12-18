# Harpoc 0.3 design review

I reviewed the lock, town, lighting previews, search, resident card and Style on a physical Android phone. These are design observations. No user study or timed usability test was run.

## Keep the town easy to read

The orange and locked book make Pip recognizable even with a crowd behind him. The unlabelled lock has enough space around it to stand out on the wooden pier. In the town, the large search action, consistent service marks and matching character portrait help you follow a resident from the street to the card. The strongest moment is watching a search result appear on the pad while its password stays masked.

People can cluster over a service mark, particularly when a family passes a resident. Earlier builds also put three snippets of conversation on the same screen. This revision lets only one character speak at a time and keeps the plaza silent except for Pip. Evening preserves button colors while the background cools. Softer shop lights keep the roofs and doors legible.

## Next design priorities

1. **Explain what survives before someone writes.** Settings explains that the session clears. A person tapping a passerby can miss that. Show a short line on the first note and login forms, “Practice only. Clears when you leave.” Keep it next to Save. Check whether first-time users can predict what will happen before they switch apps.
2. **Separate repeated accounts at a glance.** Two matching Gmail badges looked identical while moving. Offer an optional tiny color tab or personal symbol next to each badge. Keep email addresses off the map. Test finding work and home accounts twice, swapping their positions between attempts.
3. **Protect the space around the selected resident.** Give bystanders a small detour around the arrival pad and the selected badge. Let the search result settle for a moment before other residents cross it. Check for unobstructed taps at minimum and maximum zoom.
4. **Make quiet use a first-class option.** Test a single quiet mode that suppresses ambient dialogue and tap sounds while preserving intentional drag reactions, the arrival animation and visible confirmations. Respect existing reduced-motion settings. Compare repeat lookup time and accidental taps with the default town.

## Suggested usability test

Give someone two fictional accounts with the same service. Ask them to find the correct one, show its masked card, customize its outfit and find it again after hiding badges. Then ask them to leave a note and predict what happens on lock. Record wrong selections, time to the right card and whether the person understood the session limit. Use no real credentials.
