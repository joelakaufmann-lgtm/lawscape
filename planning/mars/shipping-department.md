# Shipping Department at QuickShip

## What a player should see

Open the Shipping Depot and see one line telling you what to do next on shipment QS-17. Beneath it, choose **Dispatch**, **Home deliveries**, **Equipment**, or **Collections**. Keep **Talk to Bobby** on the driver. A player who wants a fishing rod should be able to find its price and buy it without opening a furniture catalog.

The current nine-by-seven room has a single counter, two freight crates, a driver and eight station buttons. Home deliveries and equipment repeat the same collection links. The change can fit the existing room and preserve every save.

| Station | Where to put it | First view | Next action |
| --- | --- | --- | --- |
| Dispatch | Counter at the back | QS-17 status, cargo, recipient and next stop | Accept the sealed part, find Mara, or file her receipt |
| Home deliveries | Left wall, sample furniture | Home upgrades grouped by room, with a filter for items within budget | Preview installation at The Tudor or check Redacre eligibility |
| Equipment | Right wall by the crates | Fishing rod, hoverboard and headphones with prices or ownership | Buy once and show where each item works |
| Collections | Wall display beside the entrance | Paintings, collectibles, wishlist and receipts in one panel | Check progress, select a goal, or view an owned item |

Keep the center aisle clear from the entrance at (4, 6) to the counter at (4, 3). Make each station reachable from the floor and the keyboard. Put a **Back to Shipping** control in every panel. Clothing cards can point to Hem’s shop. The wardrobe stays at home and at the tailor.

## First change to ship

1. Replace duplicated links with a shared station list in `js/main.js`. Retain the current purchase actions and costs. Preserve the existing return destination after viewing a painting or receipt.
2. Add a manifest strip that reads the current `shipment` value. Stage 0 offers pickup from Bobby. Stage 1 directs the player to Mara Calder at the Data Center. Stage 2 points back to Bobby with the signed receipt. Stage 3 shows the completed delivery. Reuse `dispatch_parcel` and the existing route marker.
3. Make the cargo descriptions agree. The current conversation mentions two teeth and peaches while QS-17 covers one replacement tooth. Label one sealed spare as the player’s parcel and leave the other goods on Bobby’s rover.
4. Attach the four actions to fixtures in `js/world/zones.js`. Keep Bobby at (6, 3). Recheck walkability and hit targets after adding the display, then update the guide and travel search terms.

## Verification before release

- Start at the doorway on a phone and on desktop. Reach all four stations, speak to Bobby and leave without walking through cargo. Check keyboard controls and reduced motion.
- Save and reload at each QS-17 stage. Reconnect after Mara signs. A repeated click or retried network request must never deliver the parcel or grant credit twice.
- Buy one furnishing and one piece of equipment. Check the balance, ownership and installation after returning home. Test insufficient gold, a full wishlist, a sold painting and a visitor in someone else’s apartment.
- Ask a new player to find a fishing rod, locate a painting receipt and finish QS-17. Record which label or turn causes a wrong choice. Adjust those signs before adding a second route.

Future routes can reuse the same handoff once the first one is easy to follow. Extra floors, timers, delivery fees and a new inventory system are outside this first change.
