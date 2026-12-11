# Juris Avenue under a lunar dome

Keep the name **Juris Avenue** on the street signs and the existing `street` zone in saves. From the Data Center, a player should be able to walk next door for a haircut, cross the road into the park, and watch a cab round the bend and come back. Zooming out should reveal how the storefronts, road and park fit under one translucent dome on the Moon.

### Walk east to the District Court

The District Court is the last public building before the **east turnaround**. Walking east, the player passes the Supreme Court plaza, Shannon’s and the steakhouse, reaches the **Data Center**, passes the **barber shop**, then walks a full block to the **District Court**. Give that last stretch a long sightline. From the barber pole, the player can spot the courthouse lettering across a tree-lined forecourt.

| Landmark | Proposed placement on the street grid | What the player finds |
| --- | --- | --- |
| Supreme Court, Shannon’s and steakhouse | Keep the existing plaza entrance at `(21, 1)` and Shannon’s at `(29, 5)`. Use the decorative frontage around `x = 36` for the steakhouse. | The plaza steps still lead to the Great Hall. The restaurant has its own door facing the avenue. |
| Data Center and barber | Keep the Data Center door at `(46, 5)`. Put the barber door at about `(51, 5)`, opposite the existing eastern crosswalk. | The striped pole marks the first public door after the Data Center. Both entrances and the crossing stay clear. |
| Approach to District Court | Extend the current 56-tile-wide map east. Reserve roughly `x = 55–63` for pavement, lamps and a bench. | A sidewalk sign past the barber points east to District Court. A player can walk the approach without entering traffic. |
| District Court and turnaround | Target `(68, 5)` for the public door, about 22 tiles east of the Data Center. Reserve the space beyond the court frontage for the bend and dome rim. | A diagram beside the doors serves arriving visitors. Exiting returns the player to this forecourt. |

Block out these approximate coordinates with plain tiles first. Set the final map width after driving the longest van around the east bend and walking from the barber to the court sign. Extend the park border and the dome foundation to enclose the added block.

## 1. Close the road loop and put the park under glass

Keep the long storefront walk and both crosswalks. Join the eastbound and westbound lanes with a paved U-turn at each end, widening the ends enough for the longest vehicle to turn. Run a sidewalk around each bend so a pedestrian can walk a full circuit. Keep the park on the **outside** of the road loop and **inside** the dome, with its pond, gazebo, paths and Holmes Lake. Place raised beds of leafy greens and trellised beans along the south lawn path, where players can see the crops without losing the walk around the lake.

Replace the distant towers with a low lunar horizon, crater rims and dark sky. Anchor the dome ribs to a visible foundation beyond the park and storefronts. At walking zoom, keep the near glass faint enough to read door signs. At the widest street zoom, frame the whole enclosure, including both turns and a strip of lunar ground outside the glass. The current camera follows the player and stops at 60% zoom. Add a street overview that fits the dome to the viewport, including on a phone.

Drive each car along one continuous route through both straightaways and both bends. Use distance along that route for spacing and its direction for the car's heading. The current traffic code wraps a car's horizontal position beyond the map edge. The new route should carry the same car visibly through the turn, with its headlights leading. Keep the existing behavior of yielding at occupied crosswalks and queuing behind a stopped car.

Draw the asphalt, curbs and vehicle paths from the same bend geometry. At the point where the last segment rejoins the first, measure the gap to the next car across that join so a queue can extend around a bend. Keep the crosswalks opposite the Supreme Court plaza and the barber. A pedestrian waiting on either curb should be able to stop traffic from either direction.

At close zoom, let the player see individual bean poles, rows of greens and soil between them. Leave a walkable strip beside the beds for inspection. In overview, those beds should read as cultivated rectangles between the lake path and the dome foundation. On returning to walking zoom, center the camera on the player and restore ordinary click-to-walk targeting.

**Playtest.** Follow a yellow cab for two circuits. Watch it return in the opposite lane, queue at each occupied crossing and resume when the pedestrian clears it. Walk the sidewalk circuit, visit the beds and circle Holmes Lake. From the widest zoom, both turns and the dome rim should be in view.

## 2. Open an old-fashioned barber shop after the Data Center

Give the first storefront east of the Data Center to the barber. The Data Center door is at tile `(46, 5)`, and the decorative stationer starts at `(50, 4)`. Use that frontage so the barber is the next door a player actually reaches. A striped pole marks the entrance. Inside, face a leather chair toward a mirror so the seated haircut preview feels like part of the shop.

At the chair, preview a cut, see the current gold balance, then choose **Get haircut · 100 gold** or **Cancel**. Proposed service scope is one style change, color change, or both for the same 100 gold. Initial hair selection stays free in character creation. After creation, direct hairstyle and hair-color changes from the wardrobe to the barber. Facial hair stays a separate wardrobe option.

Reuse the existing appearance catalog and preview. Keep the preview in a draft until confirmation. A single shared game action must check the shop location, chosen values and funds, then save the look and deduct exactly 100 gold together. Restrict the existing free `set_appearance` action for those two fields and update the wardrobe's “free” copy. Publish the confirmed look to other players and preserve existing characters' saved hair when they load.

Use the mirror to show the current look when the player sits down. With 99 gold, the player can still try every style and see “You need 1 more gold.” With a changed selection and sufficient funds, enable confirmation and show the balance that will remain. While a purchase is pending, disable a second confirmation. On success, update the seated sprite, wallet and wardrobe portrait together. If the session reconnects mid-purchase, read the saved look and balance before offering another cut.

**Playtest.** With 99 gold, preview and leave with the original look and balance. With exactly 100, confirm a new cut, reload, and see the new hair and zero gold. Canceling, confirming the current look or retrying the same purchase must cost nothing extra. Check what another player sees after the purchase.

## 3. Serve a sit-down meal at an old-school steakhouse

Use a decorative frontage near Shannon’s for a separate restaurant. Give it a gold-lettered window, dark wood booths, red leather, white tablecloths and shaded table lamps. Leave a service aisle from a visible kitchen pass to the tables. A bow-tied robot waiter carrying a silver tray should be recognizable from the doorway.

Let the player choose an open seat. The waiter approaches that table, offers a steak dinner with potatoes and greens, takes the order, returns to the pass and brings back a plated meal. Place the plate on the player's table and offer **Eat** and **Stand up**. For the first version, the proposed meal is complimentary and has no stat effect. The haircut is the only new purchase in this plan.

Reuse the seated actor pose, robot butler artwork and existing NPC walking behavior. Tie each order to its seat and visit. If the player leaves before service, clear the order and free the seat so the waiter can serve the next guest.

Start with two booths, each with a diner seat, a plate position and an adjacent walkable tile where the waiter can stop. In a shared room, reserve the seat when a player sits and give each order a table number. The waiter can finish one table's delivery while the other guest waits with an “Order received” message. Clear the plate when the guest finishes or leaves. Release the seat on departure or disconnect, and have the waiter skip any order whose guest has left.

**Playtest.** Order from two different tables in separate visits. The waiter must reach the correct table each time, deliver one plate, and leave the aisle clear. Stand up during service, then re-enter and complete a fresh meal.

## 4. Visit the District Court and find Judge GPT asleep

### Read the courtroom diagram at the entrance

Mount a framed copy of the **supplied labeled diagram** beside the public doors, under a lamp at pedestrian eye level. Give the frame and the doors separate interaction targets. From the forecourt, **View courtroom diagram** opens the image and **Enter District Court** leads to the rear gallery. Leaving the diagram returns focus to the board so the next action can be entering the court.

![Supplied District Court diagram. From the rear gallery, the jury box is on the left, the witness box on the right, and the judge is centered beyond the clerk and counsel tables.](district-court-entrance-reference.png)

Use the original image in the enlarged view, including the visible **Judge Denise D. Casper** label and the obscured regions as supplied. Add a caption outside the image explaining that the diagram gives the seating layout and **Judge GPT** occupies the bench in LawScape. A visitor should be able to look up a seat before walking inside. Use fit-to-screen as the initial view, offer magnification and panning on phones, and provide a keyboard-accessible text key with the visible labels in their spatial order. Ship the image with the game so the entrance board also works in the local build.

### Build the room from the gallery forward

Spawn the player just inside the rear public doors, looking toward the bench. Use the same orientation as the entrance diagram. “Left” and “right” below are from a spectator facing the judge.

| Area | Placement and visible details |
| --- | --- |
| Front wall | Center one raised wooden bench and a single high-backed chair. Place the side door to its left and the U.S. flag to its right. The public entrance is at the rear of the modeled room. |
| Court staff | Set the clerk's desk immediately in front of the bench. Seat the court reporter to the clerk's right. Keep this row visibly separate from the two counsel tables. |
| Jury and witness | Run the enclosed jury box along the left wall, with its seats facing inward. Build a smaller witness box on the right, with one chair visible above the partition. |
| Counsel | Place Prosecution on the left and Defense on the right. Put counsel chairs on the gallery side of each table, facing the judge. Leave the opening between tables visible from the gallery rail. |
| Gallery | Face the benches toward the judge. Reading left to right, the first row is **Media / Victims / US Attorney’s Office / Family**. The next is **Media / Victims / Defense / Public**, then **Media / Victims / Agents / Public**. The last row has visible **Media** and **Public** labels at its outer ends. |

Carry the named locations into readable in-room signs. Leave a clear aisle from the public doors to the gallery rail, an opening to the front of the room, and a viewing spot beside each box. Check the isometric view with the player seated in the gallery and standing at the rail. The bench front should conceal the judge's lower body while leaving the sleeping face and nameplate visible.

### Put Judge GPT at the bench

Seat **Judge GPT** in a black robe, head tilted in the high-backed chair, with closed eyes and a dim standby light. Reuse the existing sleeping robot drawing, including its slow head movement and drifting Zs. Give this single-seat bench a brass **JUDGE GPT** nameplate. From the aisle, selecting **Inspect Judge GPT** shows “Judge GPT is asleep at the bench. Court is in recess.” Dismissing it returns the player to the same spot.

Give the District Court bench its own interaction and always render its sleeping pose in solo and online play. The existing Supreme Court bench reads the online Justice Holmes availability flag. Keep that flag scoped to Holmes so enabling his service, approaching the District Court bench or reconnecting leaves Judge GPT asleep.

**Playtest.**

1. Walk east from the Data Center, pass the barber pole and follow the full approach block. Open the board before entering the courthouse, then close it and use the adjacent door.
2. Read “Court reporter” and the gallery's “Agents” label on a phone. Compare the enlarged board with the supplied image, including its judge label. Use only the keyboard to open the diagram, read the text key, dismiss it and enter.
3. From the rear entry, identify both boxes, both counsel tables, the clerk, the reporter and each labeled gallery section. Walk to the rail, read **JUDGE GPT**, inspect the sleeping judge and walk back out onto the east forecourt.
4. Repeat the bench interaction in an online room where Justice Holmes is available. Judge GPT should sleep through inspection, re-entry and reconnect. Walk west to the Supreme Court and verify that its bench still offers the Holmes interaction.

## Build order

| Stage | Work and verification |
| --- | --- |
| Street footprint | In [zones.js](../js/world/zones.js), extend the east boundary, lay out the approach block and reserve the three entrances, both bends, crossings and garden beds. Add a world test that walks from the Data Center to the barber, then to the District Court board and door. Check each return tile and an existing save loaded on the avenue. |
| Traffic and dome | Implement the route in [vehicles.js](../js/entities/vehicles.js) and the lunar backdrop and glass in [renderer.js](../js/engine/renderer.js). Wire overview zoom into the existing controls. Update the [traffic tests](../tests/traffic.test.mjs) and [world tests](../tests/world-content.test.mjs) for continuous turns, yielding and walkable paths. |
| Barber and steakhouse | Build the facades and furniture with [buildings.js](../js/world/buildings.js) and [props.js](../js/world/props.js). Implement the haircut purchase through [actions.js](../js/actions.js) and [economy.js](../js/economy.js), and configure the [appearance editor](../js/ui/appearance.js) for the creator, wardrobe and barber. Exercise the two-table waiter route with one guest leaving mid-order. |
| District Court | Add a dedicated courtroom zone and single-seat bench. Call the sleeping pose in [robots.js](../js/entities/robots.js) and wire the bench and entrance-board actions in [main.js](../js/main.js). Include the entrance image in the [public file list](../scripts/site-files.mjs). Verify the packaged game opens the full diagram and every readable label matches the source. |
| Integrated playthrough | Run `npm run build` and `npm test`. Walk the complete avenue in solo play, then verify shared-room entry, the purchased look after reconnect, two diners receiving their own plates and Judge GPT asleep while Holmes is available. Check the dome, diagram and courtroom sightlines on desktop and phone. Update the [player guide](../docs/PLAYING.md) with the walking route, the haircut price and the diagram at the east courthouse doors. |
