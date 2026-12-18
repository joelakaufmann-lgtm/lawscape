# In-House · General Counsel at Widget, Inc.

**Invitation.** Would you like to be Widget’s General Counsel (GC) in LawScape? You could write the GC’s dialogue, shape the In-House path or opt into a credited character. You can also contribute the exercise under a fictional title. The role and any public credit are separate decisions.

## What the player does

Choose **In-House** and visit Widget. The existing lobby exercise introduces Order 018. The new assignment asks the player to brief the GC on a shipment that almost went out at ten times the intended quantity.

1. **Legal, floor 3.** Compare the signed order for 120 mugs with the loading slip for 120 crates. Check the packing note and select the fact Dispatch needs to verify. The corrected load is 12 crates of 10 mugs.
2. **Executive offices, floor 4.** Visit **General Counsel**. Propose shipping on the phone request, holding for a corrected slip, or cancelling the entire order. The GC asks what evidence would change the answer. Offer a retry with the revised slip.
3. **Boardroom, floor 5.** Choose a short briefing covering the discrepancy, correction and a check for future orders. A reporter asks for the board memo. Practice a public update that leaves the private advice with the board. Offer directions to the existing MBC interview.

## First pull request

Start with the GC desk and one complete briefing. Let players open a fictional recap if they skipped the lobby preview. Keep other careers and elevator stops available. The exercise is session-only. The existing press activity retains its own Ethics consequences.

## Copy into your coding agent

```text
Read CONTRIBUTING.md and docs/contributing/widget-gc.md in LawScape.
Extend the existing in-house career in js/data/careers.js. Inspect
js/ui/widget.js for Order 018 and js/world/east.js for widget_legal,
widget_exec and widget_board. Use these existing floors. Wire stations
in js/main.js and build a private GC briefing panel. Preserve the
standalone lobby preview, shipping desks, executive NPCs and MBC press
scoring. Use General Counsel as the only identity. Offer a recap,
decision, retry, board summary and exit. Test both slips, direct entry,
elevator return, a different career and unchanged scores. Run the
contribution checks. Return screenshots and results. Do not publish,
contact anyone, change a real account or deploy.
```

[Back to the contribution guide](../../CONTRIBUTING.md)
