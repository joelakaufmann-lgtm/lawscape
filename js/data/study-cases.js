// Generated from content/questions/us by scripts/build-us-questions.mjs.
import { officeEmail } from './office-mail.js';
const offices = [
  ["al",1,"1.4","clients","The Birmingham kiln","The pottery studio needs a hearing update before renewing its lease. Our motion is still pending. What can I tell the owner?","Explain the pending motion and timing uncertainty today.","Wait until we win or lose.","Say the delay means approval.","A reasonable status request deserves an accurate response even when the court has not ruled."],
  ["al",2,"4.2","contact","A call from the landlord","The landlord has counsel on this lease dispute but called us directly to bargain. Can I negotiate now?","Route the proposal through the landlord’s lawyer.","Continue because the landlord called first.","Discuss price but avoid legal terms.","Who dialed first does not settle consent. Price is part of the represented matter."],
  ["al",3,"1.7","conflicts","Two sides of the eviction","The landlord now wants me to defend its counterclaim while I still represent the studio against it. Can I take both sides?","Decline the opposing engagement and document the conflict.","Open a separate billing number.","Ask only the landlord for a waiver.","Defending and prosecuting the same contested claim would put the lawyer directly against an existing client."],
  ["ak",1,"1.3","clients practice","Last flight to Nome","Weather may cancel tomorrow’s flight and the filing deadline is tomorrow. Is the ticket enough of a plan?","Arrange a permitted backup filing route now.","Count the flight delay as an extension.","Wait until the clerk asks for the papers.","Foreseeable travel trouble calls for a plan that protects the deadline or timely relief from it."],
  ["ak",2,"1.6","confidentiality","Radio check","A public radio producer wants the unfiled medical details behind our pilot’s claim. Our client has authorized no publicity. Reply?","Withhold the details and consult the pilot privately.","Share the diagnosis without the name.","Confirm the producer’s best guess.","A small group of pilots can make even an unnamed diagnosis identifying. A request for comment supplies no permission."],
  ["ak",3,"3.3","courts integrity","Yesterday’s flight log","Our court brief is due. A draft says no plane departed. The signed log proves one did. May I leave it if the argument still works?","Fix the factual statement before filing.","Keep it and attach the log.","Repeat the assertion as a footnote.","An exhibit cannot cure a factual statement the advocate already knows is false."],
  ["az",1,"ER 1.5(b)","fees clients","The Tucson rate change","We want to raise our hourly rate on a paid private matter next week. Can I wait for the next invoice to tell the client?","Communicate the rate change in writing before the higher charges accrue.","Mention it only in an internal entry.","Bill first and explain on request.","The Arizona extract addresses written notice of changed rates before work is billed at the higher rate."],
  ["az",2,"ER 1.15(c)","fees property","The survey advance","A client prepaid a survey expense. The surveyor has done no work and we have incurred no cost. Where does the money go?","Hold the advance in client trust until the expense is incurred.","Credit it against our office rent.","Recognize it as an earned fee.","The designated advance belongs in trust while the underlying survey expense remains unincurred."],
  ["az",3,"ER 1.15(e)","property","The disputed strip","The parties dispute $2,000 of $18,000 in cleared proceeds. The client is entitled to the rest without restriction. First transfer?","Deliver $16,000 promptly and safeguard the disputed $2,000.","Keep all $18,000 until both agree.","Transfer the disputed sum to operating.","The competing claims reach only part of the proceeds. Preserve that portion while following the local dispute process."],
  ["ar",1,"1.1","practice scope","A rice dryer appeal","We have never handled this technical appeal. A filing deadline is close. What should I assess before committing?","Check the preparation time and arrange qualified help if needed.","Accept because the client trusts us.","Promise success and research later.","A new subject may be manageable with preparation or experienced assistance. The time actually available matters."],
  ["ar",2,"4.3","contact integrity","Who represents the mill?","The unrepresented mill owner thinks I am the neutral appeal officer. I represent the grower against him. How do I begin?","Correct the misunderstanding and identify my client.","Let him assume I decide the case.","Give him advice on conceding the claim.","An adverse lawyer should correct a known misunderstanding about the lawyer’s role before discussing the dispute."],
  ["ar",3,"3.4","evidence courts","The burner readings","An inspection order covers the original temperature logs. Our client asks us to erase the worst day before production. What now?","Preserve the complete logs and address objections openly.","Produce a rewritten weekly average.","Have the client delete that day instead.","Removing responsive evidence to defeat lawful access is a fairness problem even if somebody else performs the deletion."],
  ["ca",1,"1.4.1","clients","The Oakland mural","A signed civil settlement offer arrived for the artist. It expires tonight and looks too low. May I file it away?","Promptly convey the written offer and its terms to the artist.","Wait for the next monthly meeting.","Send only the amount after expiration.","The written settlement terms matter even when counsel would recommend rejecting them."],
  ["ca",2,"1.2","clients scope","Paint over the wall?","The city will pay if the artist agrees to remove the mural. She expressly reserved settlement decisions. Who decides?","Explain the removal term and obtain the artist’s decision.","Accept because payment is guaranteed.","Have the studio manager approve for her.","Removing the work is a material concession. Counsel’s view of the economics does not confer settlement authority."],
  ["ca",3,"1.5.1","fees","An undisclosed split","Another firm wants a share of our fee. We have only an oral understanding and the artist knows nothing about it. First step?","Pause, document the firms’ agreement and obtain informed written client consent after the required disclosures.","Divide it privately if the total stays flat.","Identify the other firm only after payment.","California addresses a written agreement between lawyers and written client consent after disclosure of the division, participants and terms. Check the fee restrictions too."],
  ["co",1,"1.6","confidentiality","Avalanche briefing","The resort wants our injured client’s confidential interview for staff training. The client has not agreed. Can I send the recording?","Hold it while checking authority with the client.","Send it under a staff-only label.","Remove the filename and share the voice.","The audience and a recognizable voice can reveal protected information despite a training purpose."],
  ["co",2,"1.9","conflicts confidentiality","The same lift contract","I drafted the resort’s lift agreement as its lawyer. The skier wants me to attack it against my former client. Can I start?","Pause for former-client analysis before accepting.","Accept because the resort account is closed.","Start by reusing the resort’s private notes.","The same contract and adverse interests raise a substantial former-client concern. Check consent requirements before proceeding."],
  ["co",3,"5.3","practice confidentiality","The transcription portal","Our contractor’s default lets anyone with a link hear deposition audio. What should the supervising lawyer do before uploading?","Restrict access and verify the vendor’s handling controls.","Rely on the contractor’s job title.","Upload now and review permissions next quarter.","Outsourcing transcription calls for reasonable oversight of access, retention and confidentiality."],
  ["ct",1,"1.4","clients","The missed train","The hearing has moved to Hartford. The client is still planning to attend in New Haven. Should we wait for postal notice?","Call now and confirm the new location in writing.","Rely on the old calendar invite.","Tell the client after the hearing.","Information that affects attendance needs to reach the client in time to act."],
  ["ct",2,"4.1","integrity","A fictitious inspection","The other lawyer asks whether the building passed inspection. We know it failed. May I say it passed to improve our leverage?","Refuse the false statement and plan an accurate response.","Say yes because talks are informal.","Send the false answer through an assistant.","A known inspection result is a concrete material fact, unlike an estimate of bargaining position."],
  ["ct",3,"1.13","clients conflicts","The housing authority chair","Our engagement names the authority alone. Its chair now faces a personal claim and assumes we defend her too. What should I clarify?","Identify the authority as client and address the divergent interests.","Promise personal representation immediately.","Treat the chair as owner of the authority’s file.","Organizational counsel must distinguish the entity’s interests from those of a constituent whose position may conflict."],
  ["de",1,"1.2","clients","The Wilmington buyout","Our founder client said to explore numbers only. The buyer requests a binding acceptance before lunch. Can I sign?","Get express direction on the actual settlement terms.","Accept because negotiation was authorized.","Let the buyer define our authority.","Permission to explore a transaction does not decide whether to compromise the client’s claim."],
  ["de",2,"1.7","conflicts","Opposite sides of the vote","Two current clients demand that I advocate opposite outcomes in the same contested injunction hearing. What should I do?","Stop and address the conflict before advocating either position.","Alternate arguments for each side.","Keep separate notebooks and argue both.","A single advocate cannot provide undivided loyalty while pressing both sides of the same contested injunction. Protect both clients during any transition."],
  ["de",3,"3.5","courts","A private chambers pitch","A director suggests I email the judge alone with our merits argument. No rule or order permits it. Reply?","Use the authorized process with notice to the other side.","Send it privately as background.","Ask a director to deliver it for me.","A private approach on the merits risks an unauthorized communication with the decision-maker."],
  ["fl",1,"4-1.6","confidentiality","The marina newsletter","The marina wants to feature our client’s private settlement amount. The boat owner never authorized that. How should we respond?","Decline to confirm the amount without authority.","Offer a narrow dollar range.","Disclose it to members only.","Restricting readership does not establish permission to reveal a private recovery."],
  ["fl",2,"4-4.2","contact","The captain’s invitation","The opposing captain has counsel on this collision and invited us to discuss fault alone. Can we interview him?","Seek counsel’s consent or another valid authorization first.","Take an unsigned statement immediately.","Limit the interview to who caused the crash.","An invitation from the represented opponent does not itself authorize a merits interview."],
  ["fl",3,"4-5.3","practice","Dockside intake","Our intake assistant promised every passenger a six-figure result. The supervisor just learned of it. First response?","Stop the script, correct the assurances and supervise future calls.","Leave the promise in place for existing callers.","Add a disclaimer to next year’s brochure.","A supervisor who discovers harmful conduct should assess timely corrective measures and strengthen instructions."],
  ["ga",1,"1.3","clients practice","The Savannah bid","A protest is due while our lead lawyer is on vacation. Nobody has taken the file. What should I arrange?","Assign competent coverage and verify timely filing.","Let the deadline roll to the return date.","Assume a clerk will call us first.","An internal absence does not protect the client from an external deadline."],
  ["ga",2,"1.15(I)","property","The bid refund","A cleared refund belongs entirely to the contractor client. No lien or dispute exists. Can we use it for a week?","Keep it separate, notify the contractor and arrange prompt delivery.","Borrow it against our next invoice.","Count it as the firm’s operating reserve.","The firm holds the refund for its owner. Expected cash flow does not authorize a temporary loan."],
  ["ga",3,"3.3","courts integrity","The bid timestamp","A draft affidavit says we filed at noon. We know the actual timestamp is 4 p.m. Can I submit it to support timeliness?","Stop the filing and obtain an accurate account.","File and hope the timestamp goes unnoticed.","Omit the exhibit but retain the false affidavit.","Knowingly offering a false account to the court is a separate issue from how to handle a missed deadline."],
  ["hi",1,"1.6","confidentiality","The Hilo relief line","A donor wants the names and private loss estimates of families we advise. Nobody authorized the release. What can I offer?","Offer genuinely nonidentifying aggregate information after checking risk.","Send the family list to the largest donor.","Keep the addresses and remove first names.","Unique addresses or losses can identify families. A funding relationship supplies no automatic access to confidences."],
  ["hi",2,"1.4","clients","The relocation grant","A client asks what accepting the grant would do to her pending claim. The deadline is close. What should I send?","Explain the known tradeoffs and promptly investigate what remains unclear.","Forward a blank acceptance page only.","Decide for her to save time.","A client needs understandable consequences and uncertainties before making a time-sensitive choice."],
  ["hi",3,"4.3","contact","One lawyer at the table","The unrepresented adverse contractor thinks we advise every participant at the relief meeting. First words?","Explain whom we represent and suggest separate advice.","Recommend that he sign our release.","Describe ourselves as neutral meeting staff.","A community setting can obscure divided interests. Correct the misunderstanding before negotiating."],
  ["id",1,"1.1","practice","The seed patent","A Boise nursery asks us to handle a technical dispute outside our experience. Can we promise immediate trial readiness?","Assess the work and arrange suitable expertise before committing.","Accept on the strength of our gardening hobby.","Say we specialize to reassure the nursery.","Competence depends on preparation, skills and available support for the specific task."],
  ["id",2,"1.16A","property clients","The only signed original","The nursery requests its sole original signed supply agreement, entrusted to us for safekeeping. May we retain it for convenience?","Arrange a secure documented return of the original.","Withhold it until we close every file.","Destroy it after sending an unsigned draft.","Identify client property and distinguish an entrusted original from internal drafts when handling a file request."],
  ["id",3,"4.1","integrity","A second buyer","The nursery wants us to claim another grower signed a $90,000 purchase order. We know no such order exists. Reply?","Refuse to invent a completed sale.","Call it a signed order during oral talks only.","Send a fabricated confirmation without a signature.","The existence of a particular order is a verifiable material fact. Negotiation does not excuse fabricating it."],
  ["il",1,"1.4","clients","A new hearing link","Our Chicago client cannot open the remote hearing link and asks what to do. Can we leave it until after the hearing?","Help secure timely access and confirm the plan.","Assume the court will excuse absence.","Resend the same broken link without checking.","A reasonable request affecting participation calls for a practical, timely response."],
  ["il",2,"1.7","conflicts","Both tenants want the unit","Two tenants ask me to litigate against each other for the same unit in one action. Can one joint letter resolve it?","Decline the dual litigation role and address separate counsel.","Have both initial the same engagement.","Let the higher payer direct both cases.","Directly opposing claims in one proceeding cannot be solved by a shared fee arrangement or routine waiver."],
  ["il",3,"3.4","evidence","The lobby video","A preservation order covers lobby footage. The manager asks us to allow automatic deletion tonight. What next?","Stop deletion and document preservation of the original.","Allow the normal cycle to erase it.","Save a few favorable frames only.","The preservation obligation reaches the covered footage. A routine system setting cannot justify knowingly letting it disappear."],
  ["in",1,"1.2","clients scope","The factory release","Our machinist authorized a demand only. The factory sent a full release. May I bind the client because the amount matches?","Explain the release and ask the machinist to decide.","Sign because the dollar figure matches.","Let the employer’s lawyer accept for us.","The release may surrender additional rights. Authority to make a demand leaves the settlement decision with the client."],
  ["in",2,"1.6","confidentiality","At the union meeting","The shop steward asks me to recount a private medical consultation. I represent the worker alone. Who can authorize sharing?","Seek the worker’s informed direction before any disclosure.","Accept a vote of union members.","Read only the sensitive pages aloud.","The steward’s interest in the matter does not give the steward control over the worker’s information."],
  ["in",3,"3.3","courts integrity","The contrary holding","I found controlling authority directly adverse to our court position. Opposing counsel missed it. Should I ignore it?","Identify it for the court and explain our distinction.","Cite only a favorable dissent.","Wait for the judge to discover it.","The adverse-authority duty matters precisely when the opponent has left controlling law out of the presentation."],
  ["ia",1,"32:1.3","clients","A harvest deadline","Our client’s grain claim expires during harvest. The lead lawyer has no backup and will be offline. How do we protect the filing?","Confirm a responsible lawyer and calendar the filing now.","Rely on the client to remind us.","Assume harvest pauses the deadline.","Responsibility for timely action stays with counsel despite predictable seasonal absences."],
  ["ia",2,"32:1.9","conflicts","A familiar boundary","I represented a farmer in fixing a boundary. The neighbor now wants me to attack that very agreement against him. Can I proceed?","Pause and evaluate the former-client conflict and consent requirements.","Proceed because the deed is recorded.","Use the farmer’s old confidential strategy.","The prior representation concerns the same boundary. Public recording does not erase duties to the former client."],
  ["ia",3,"32:4.2","contact","A roadside discussion","The represented neighbor flags me down to negotiate the disputed line without counsel. What can I do?","Defer negotiations and contact the neighbor’s lawyer.","Take a roadside waiver from the neighbor alone.","Discuss concessions off the record.","A chance meeting does not supply permission to negotiate directly about the represented dispute."],
  ["ks",1,"KRPC 1.4","clients","The wind lease map","The client asks which acreage the proposed wind lease covers before signing. What should I explain?","Walk through the map and identify unresolved boundary questions.","Send only the signature page.","Tell her acreage never affects lease value.","Meaningful consultation includes the extent of the land affected and uncertainties that could change the decision."],
  ["ks",2,"KRPC 1.7","conflicts","A share in the developer","The lawyer advising the owner secretly holds a large stake in the developer. Should we issue an unqualified recommendation?","Stop and assess the financial conflict before giving advice.","Proceed if the fee is discounted.","Count silence as consent to the investment.","A significant personal stake may limit independent advice. Determine whether representation can continue and on what terms."],
  ["ks",3,"KRPC 3.4","evidence","Draft maps under order","A valid court order covers all draft maps. One undermines our theory. May I omit it from production?","Preserve it and comply or seek relief from the order.","Rename it as a personal sketch.","Supply only the most recent map.","A damaging draft remains within an order that expressly covers drafts. Seek protection through the tribunal."],
  ["ky",1,"SCR 3.130(1.4)","clients","The auction tomorrow","A horse owner asks whether the hearing will halt tomorrow’s auction. No stay has issued. What should we say?","Report the lack of a stay and discuss urgent options.","Say a hearing guarantees a pause.","Wait until after the auction.","The owner needs the actual procedural position while options remain. Verify the operative Kentucky rule."],
  ["ky",2,"SCR 3.130(1.6)","confidentiality","The barn group chat","The trainer asks for our client’s private financial records in a shared chat. No permission is on file. Reply?","Withhold them and seek instructions through a private channel.","Post them for one minute.","Share only the bank balances.","Even a brief post discloses sensitive details to others. Confirm both authority and recipients."],
  ["ky",3,"SCR 3.130(1.15)","property","Auction proceeds","The firm holds cleared sale proceeds belonging entirely to the client. Can we borrow against them for payroll?","Segregate the proceeds and arrange payment to the owner.","Use them until our next deposit.","Enter them as an advance to the firm.","Client proceeds cannot serve as payroll credit. The separate Kentucky safekeeping record is a dated quotation requiring an edition check."],
  ["la",1,"1.2","clients","The oyster lease","Our client told us to seek compensation for lost access. The offer also gives up the lease. May we accept now?","Get the client’s decision on the full bargain.","Accept because the cash amount is fair.","Approve the surrender as a drafting detail.","Surrender of the lease changes the client’s rights. An instruction to seek money does not authorize that concession."],
  ["la",2,"1.15","property","The settlement ledger","The client requests an accounting for money we received on the lease dispute. What should the team provide?","Promptly account for receipts, deductions and transfers.","Send only our final fee amount.","Withhold the ledger until another engagement.","An accounting lets the client trace funds received and disbursed on the client’s behalf."],
  ["la",3,"4.1","integrity","The missing permit","The opposing lawyer asks whether our permit was renewed. The agency denied it. Can we claim renewal to force a better offer?","Reject the false claim and consider an accurate authorized reply.","Describe the denial as a renewal.","Say it orally so no record remains.","A regulator’s actual decision is a material fact. The form of the communication does not excuse a false statement."],
  ["me",1,"1.3","clients practice","A snowbound hearing","A storm has shut down our road to court. The hearing is still scheduled. What should I do first?","Contact the court through proper channels and arrange coverage or relief.","Assume weather cancels the hearing.","Send apologies after the default.","A travel problem calls for active protection of the client’s appearance until the court confirms a change."],
  ["me",2,"1.6","confidentiality","An island anecdote","A local paper requests the details of our only island ferry injury case. Could I drop the name and tell the story?","Withhold identifying details unless disclosure is authorized.","Use initials and name the crossing.","Replace the name but give the exact date and injury.","A distinctive location and incident can identify the client even without a name."],
  ["me",3,"1.9","conflicts","The ferry sale returns","I advised a ferry operator on a sale. The buyer wants me to sue that former client over my own sale documents. How should I respond?","Stop for a former-client and personal-interest review.","Start suit before checking my prior file.","Accept because I no longer bill the seller.","Adversity on the very transaction previously handled raises continuing duties. The lawyer’s own drafting may create a second concern."],
  ["md",1,"Md. Rule 19-301.6","confidentiality","The port hearing","A shipping newsletter wants our private notes from a dockworker’s interview. The client has authorized no release. Can I send them after removing his name?","Withhold the notes and check authority before sharing anything.","Send them without his name.","Give the editor an off-record copy.","The details can still identify the worker. A request from the press supplies no permission to disclose information about the representation."],
  ["md",2,"Md. Rule 19-301.7","conflicts","Two bids for one berth","Our client seeks an injunction against a competing bidder whom we also represent. May I file first and check later?","Assess adversity and any limits on consent before filing.","Treat unrelated billing codes as consent.","Obtain permission only from the new client.","Litigation against a current client demands a conflict analysis even when the other engagement concerns different work."],
  ["md",3,"Md. Rule 19-301.15","property","A fee under protest","A client disputes $900 of our fee from settled proceeds. Everyone agrees the remaining $7,100 belongs to her. How do we disburse?","Safeguard $900 and promptly send her $7,100.","Take the disputed fee immediately.","Hold her entire balance as leverage.","Only the contested amount needs to remain protected while the fee dispute is resolved."],
  ["ma",1,"1.1","practice","The biotech injunction","The motion turns on a lab process none of us understands. What should we do before signing the technical argument?","Obtain qualified input and verify the argument ourselves.","Adopt the sales brochure as expert analysis.","Assume opposing counsel will correct errors.","Appropriate preparation may require specialized assistance. Counsel still needs a sound basis for the work submitted."],
  ["ma",2,"1.6","confidentiality","The conference slide","An associate wants to show our client’s secret formula at a conference using a blank company logo. Is that enough?","Keep the formula out of the presentation absent authority.","Show only the critical ratios.","Display it briefly without printed copies.","The formula itself is sensitive. Concealing the owner’s identity does not protect its substance."],
  ["ma",3,"3.3","courts integrity","The impossible test","Our draft tells the judge an experiment succeeded. The scientist confirms it never ran. May we describe it as a successful test?","Remove the claim and verify the scientific record.","Keep the statement because success was expected.","Attribute the imaginary result to the lab.","A prediction and an observed result have different evidentiary significance. Counsel cannot knowingly present one as the other."],
  ["mi",1,"1.4","clients","The parts recall","A supplier asks which claims remain open before deciding whether to stop shipping. The ruling is mixed. What should we send?","Explain both the surviving and dismissed claims promptly.","Mention only the dismissed claims.","Say everything ended because one count did.","A partial result requires enough context for the client to make a considered operational decision."],
  ["mi",2,"1.6","confidentiality","The supplier’s secret","A trade reporter asks about a damaging defect our client confidentially discussed while seeking advice. Can I confirm it for background?","Decline and assess any applicable disclosure duties privately.","Confirm it under an informal embargo.","Tell the reporter to omit our firm name.","An off-record label alone does not protect a client confidence or secret. Check any separate safety or reporting obligations."],
  ["mi",3,"3.4","evidence","The returned parts","An order requires us to preserve every returned part. Our warehouse wants to scrap the worst samples. Instructions?","Suspend disposal and inventory the covered samples.","Keep only photographs without approval.","Allow destruction during the ordinary recycling run.","A specific preservation order governs the objects themselves. Administrative convenience cannot displace it."],
  ["mn",1,"1.2","clients","The ice rink offer","The club offered cash and a public apology. The injured skater reserved all settlement decisions. Can I accept for her?","Present both terms and obtain her decision.","Accept because we demanded an apology.","Have the coach sign in her place.","Even a favorable nonfinancial term does not give counsel independent settlement authority."],
  ["mn",2,"4.2","contact","After practice","The opposing skater has a lawyer on the claim. Can we question him alone about liability after practice?","Approach his counsel for permission first.","Ask while he is away from the rink.","Call it an informal sports conversation.","The substance of the proposed interview controls. An informal setting does not remove counsel from the matter."],
  ["mn",3,"1.15","property","A check for the skater","A cleared payment belongs to our client and there are no competing claims. Can we delay delivery until next season?","Notify the skater and arrange prompt disbursement.","Hold the check for future legal work.","Invest it temporarily for the firm.","Once entitlement is clear, an unrelated future engagement supplies no reason to retain the money."],
  ["ms",1,"1.3","clients","The river filing","A flood claim must be filed today. The assigned lawyer is ill and the signed papers are ready. Who handles it?","Arrange authorized coverage and confirm timely submission.","Leave the papers on the lawyer’s chair.","Wait for a courtesy reminder.","A known filing deadline needs active follow-through when the original assignee becomes unavailable."],
  ["ms",2,"4.3","contact","A neighbor at mediation","An unrepresented adverse neighbor believes I am the mediator. I represent the homeowner. How should I proceed?","Explain my adverse role and suggest independent advice.","Advise the neighbor to waive damages.","Reinforce the misunderstanding to speed negotiations.","Clarifying the advocate’s role helps prevent reliance on an opponent’s lawyer as a neutral adviser."],
  ["ms",3,"4.1","integrity","A fabricated appraisal","The client wants us to report a nonexistent appraisal as support for the claimed loss. Can we present it as a completed valuation?","Refuse and distinguish our demand from any actual appraisal.","Name a fictitious appraiser.","Tell the adjuster a signed valuation exists.","The existence of an expert valuation is a factual representation separate from a negotiating demand."],
  ["mo",1,"4-1.4","clients","The permit expires","The restaurant asks whether its appeal automatically protects a permit. We have not confirmed that. What can we say?","Explain the uncertainty and investigate interim protection promptly.","Guarantee the permit stays active.","Ignore the inquiry until closing time.","A time-sensitive decision needs an honest account of what is known and what counsel is checking."],
  ["mo",2,"4-1.6","confidentiality","A private kitchen audit","A rival requests the restaurant’s confidential audit under a handshake promise of secrecy. May I send it?","Decline until authorized disclosure is established.","Accept the rival’s promise as client consent.","Share the most damaging findings alone.","A recipient’s promise addresses later use. It does not give counsel permission to disclose the report."],
  ["mo",3,"4-1.7","conflicts","The investor’s stake","I own a large share of a rival restaurant that benefits if our client loses. How do I handle the appeal?","Pause for a personal-interest conflict assessment and protect deadlines.","Proceed without disclosure because I own shares indirectly.","Ask my broker to approve the conflict.","A competing financial incentive may materially limit advice. Check whether continued representation is permissible."],
  ["mt",1,"1.2","clients","The grazing easement","The rancher wants seasonal access only. A settlement would permanently burden her land. Can I approve it myself?","Explain the permanent restriction and obtain her decision.","Sign because seasonal access is included.","Let the surveyor decide what to concede.","The proposed burden goes beyond the stated objective. The client decides whether to accept the settlement."],
  ["mt",2,"1.9","conflicts","A former ranch client","The proposed suit attacks an easement I negotiated for the adverse rancher last year. What comes before filing?","Examine the former-client restriction and any required consent.","Proceed if I remember no private facts.","Assume the end of billing ended all duties.","The same transaction and materially adverse interests create a former-client issue even without a plan to use confidences."],
  ["mt",3,"3.4","evidence","The original field book","A production order includes the original survey notebook. An assistant suggests removing two unfavorable pages. Your instruction?","Preserve the entire notebook and address any objection lawfully.","Tear out the pages before scanning.","Substitute a favorable summary without permission.","Altering an ordered record would impair access to evidence. Challenge scope through the court instead."],
  ["ne",1,"§ 3-501.4","clients","A grain elevator notice","A cooperative needs to know whether a hearing moved before chartering a bus. We have the new order. What now?","Give the authorized contact the updated time and place promptly.","Wait to see if members notice online.","Confirm the canceled date for now.","Timely status information lets the cooperative plan attendance and avoid needless cost."],
  ["ne",2,"§ 3-501.6","confidentiality","The cooperative bulletin","A member requests the cooperative’s private litigation strategy for a public bulletin. We represent the entity alone. Reply?","Withhold the strategy and verify authorization with the client.","Publish because a member asked.","Send the strategy without counsel’s name.","Membership alone does not establish authority to release the organization’s confidential strategy."],
  ["ne",3,"§ 3-504.2","contact","A call to the rival","The opposing owner has counsel for the grain dispute. Can I have my assistant negotiate a concession by phone?","Work through opposing counsel or establish proper permission.","Have the assistant call from home.","Ask for concessions by text instead.","Delegating the same merits contact does not resolve the represented-party concern."],
  ["nv",1,"NRPC 1.3","clients","The Reno convention","The conference runs through our response deadline. The client expects us to defend. What should I arrange before leaving?","Complete the response or secure reliable filing coverage.","Assume the conference extends court time.","Let the client handle service without discussion.","A planned absence should not jeopardize an accepted task. Verify completion of any delegated filing."],
  ["nv",2,"NRPC 1.6","confidentiality","The casino camera","A documentary crew requests a private client interview recorded in our office. No release exists. Can they preview it?","Decline access pending a check of authority and safeguards.","Allow viewing if nobody takes notes.","Play the audio but hide the client’s face.","A preview can itself reveal the communication. Hiding an image does not protect the spoken contents."],
  ["nv",3,"NRPC 1.15","property","The disputed jackpot","We hold $40,000. A genuine fee dispute covers $4,000 only. The remaining funds belong outright to the client. What do I release?","Deliver $36,000 and keep $4,000 separate pending resolution.","Move the disputed fee into operating.","Hold all proceeds until the client yields.","Safeguard the precise sum in dispute and avoid using the undisputed balance to pressure the client."],
  ["nh",1,"1.1","practice","A mountain rescue claim","The rescue claim requires technical navigation evidence. We lack the expertise to evaluate it today. Can we sign a detailed conclusion now?","Obtain qualified help and verify the navigation analysis first.","Treat an online comment as an expert report.","Certify the result before examining the data.","Competent preparation includes recognizing when specialized analysis is needed."],
  ["nh",2,"1.4","clients","A hearing on the trail","The hiker asks whether she must attend a hearing while she is out of reach next week. The notice is ambiguous. Reply?","Clarify the requirement promptly and arrange a reliable update.","Assume attendance is optional.","Wait until she is unreachable.","A known communications gap makes prompt clarification especially important for client participation."],
  ["nh",3,"3.3","courts integrity","The altered coordinates","Our draft map labels a guessed location as a verified GPS fix. We know the device was off. Can we file it that way?","Correct the label and disclose the limits of the estimate.","Retain the label because the guess is close.","Remove the device log and call the map verified.","Counsel cannot knowingly pass off an inference as a measurement to the tribunal."],
  ["nj",1,"RPC 1.2","clients","The boardwalk kiosk","A concessionaire authorized us to explore settlement, but the offer requires abandoning the kiosk. Who can accept?","Take the full offer to the client for a decision.","Accept because we received negotiating authority.","Let the opposing manager bind both parties.","Losing the kiosk is a substantive concession that calls for the client’s settlement decision."],
  ["nj",2,"RPC 1.7","conflicts","Two tenants, one stall","Two existing clients want me to sue each other over exclusive rights to the stall. Can I file both claims?","Stop and address the direct conflict before taking sides.","Promise to alternate which client goes first.","Open two separate digital folders.","Opposing claims in the same dispute put the advocate’s loyalties in direct collision. Confirm local limits on consent."],
  ["nj",3,"RPC 4.1","integrity","An invented cash offer","A bidder asks if another buyer actually delivered a deposit. Nobody has. May I say a deposit cleared?","Refuse to invent a payment and plan an accurate response.","Confirm receipt because another bid is likely.","Claim only the bank has the evidence.","A cleared deposit is a specific verifiable event. An expected future transaction cannot establish it."],
  ["nm",1,"16-104 NMRA","clients","The gallery deadline","A Santa Fe painter needs to understand a proposed exclusivity period before tonight’s show. What should we send?","Explain the duration, affected work and remaining choices.","Send only a link to the signature tool.","Say exclusivity has no practical effect.","An explanation tailored to the artist’s decision is more useful than an unexplained request to sign."],
  ["nm",2,"16-106 NMRA","confidentiality","The gallery mailing list","A curator wants private pricing instructions the artist gave us as counsel. She never authorized disclosure. What should I do?","Keep the instructions confidential and seek direction if needed.","Share the minimum acceptable price privately.","Forward them after removing our letterhead.","Negotiating limits entrusted to counsel can be sensitive even when the artwork is on public display."],
  ["nm",3,"16-102 NMRA","clients scope","Rights to future paintings","The artist asked us to negotiate over one painting. The settlement adds rights to future work. Can I approve it?","Seek specific client approval for the expanded terms.","Accept because the first painting is covered.","Ask the gallery to consent on the artist’s behalf.","A settlement that adds future works changes the scope of the concession and requires a client decision."],
  ["ny",1,"1.4","clients","The Brooklyn buyout","A tenant asks what a relocation offer means for her right to return. She has a day to respond. Reply?","Explain the return provision and flag any unresolved terms now.","Send just the payment amount.","Delay until the acceptance window closes.","An informed decision depends on understanding important noncash consequences as well as the price."],
  ["ny",2,"1.6","confidentiality","The tenants’ podcast","A producer wants a recording of the tenant’s private consultation. The client expressly told us to keep it confidential. May I play a clip?","Refuse the clip unless a valid basis for disclosure is established.","Play it without naming the building.","Share it as background with the host.","The client specifically requested secrecy. Changing the audience or removing a location does not resolve that instruction."],
  ["ny",3,"4.2","contact","The owner texts back","The individual building owner has counsel in the dispute. He texts us asking to negotiate directly. Our firm has no permission. First move?","Seek the lawyer’s consent before discussing the matter with the owner.","Negotiate if he deletes the messages later.","Discuss only the contested move-out date.","An opponent’s initiative does not itself authorize the lawyer to bypass counsel in the represented matter."],
  ["nc",1,"1.3","clients","The research park option","An option expires tonight. The client gave clear timely instructions and the assigned associate is unexpectedly unavailable. How do we respond?","Arrange immediate qualified coverage and verify delivery.","Wait for the associate to return next week.","Send a draft to ourselves as proof of effort.","A fixed exercise deadline calls for action that actually protects the client’s rights."],
  ["nc",2,"1.15-2","property","A lab deposit","A client sends money to hold for a lab purchase. The purchase has not occurred. May the firm invest it in its own equipment?","Safeguard the funds under the trust rules for their designated purpose.","Borrow against a future reimbursement.","Apply the money to the firm’s microscope lease.","Entrusted funds must be handled for the authorized purpose. Identify the correct account and ownership before moving money."],
  ["nc",3,"5.3","practice confidentiality","The sample database","A support vendor proposes giving every employee access to confidential client research. What should the supervising lawyer require?","Limit access by task and verify confidentiality controls.","Rely on the vendor’s enterprise pricing.","Grant access first and review complaints later.","Delegated support work still needs reasonable instructions, safeguards and oversight."],
  ["nd",1,"1.4","clients","The mineral survey","A landowner asks why the title report excludes part of her acreage. What should we do before she signs?","Explain the exclusion and investigate the missing records.","Say the report covers everything.","Assume the landowner knows our abbreviations.","A material limitation needs a clear explanation so the client understands the proposed transaction."],
  ["nd",2,"1.7","conflicts","The competing lease","I receive a personal bonus if our client chooses one mineral buyer. Can I present my recommendation as wholly independent?","Disclose the problem and evaluate whether the conflict permits continued work.","Conceal the bonus if the price seems adequate.","Ask the buyer alone to waive the conflict.","A financial incentive may compromise professional judgment. Disclosure alone may not resolve the conflict."],
  ["nd",3,"3.3","courts integrity","A nonexistent deed","Our motion asserts that a deed was recorded last Friday. We know the deed was never signed. Can I submit it unchanged?","Correct the motion and verify the actual title record.","Leave it because recording is expected.","Blame a typist if challenged.","The tribunal needs an accurate account of an event central to the motion. An expected filing is not a recorded deed."],
  ["oh",1,"1.4","clients","The insurer’s proposal","A Columbus client needs to decide whether to accept repairs instead of cash. What should our update cover?","Explain the material options and ask for instructions in time.","Forward the contractor’s name alone.","Tell the insurer we have already obtained consent.","A client needs enough information to compare outcomes and make the decision."],
  ["oh",2,"1.15","property","The refund check","A cleared premium refund belongs entirely to our client. Can we treat it as a deposit for a different matter without asking?","Notify the client and arrange prompt delivery of the refund.","Apply it to next year’s work.","Retain it until the client complains.","Entitlement to the refund is settled. A different engagement supplies no authority to redirect client property."],
  ["oh",3,"4.3","contact","The adjuster’s witness","An unrepresented adverse driver believes our team represents her too. She asks whether to waive her claim. What should I say?","Correct the misunderstanding and suggest separate counsel.","Recommend she sign our waiver.","Accept her confidence without explaining our role.","When interests conflict, avoid advising the other person on surrendering rights and make the lawyer’s role clear."],
  ["ok",1,"1.15(c)","property fees","The drilling expert","A Tulsa client wires $5,000 for a future expert expense. We owe the expert nothing yet. Where should it go?","Put the advance in client trust pending the expense.","Treat the deposit as firm revenue.","Pay an unrelated vendor from it.","A payment for a future cost remains protected while that expense has yet to be incurred."],
  ["ok",2,"1.15(b)","property","A $50 bank minimum","The bank requires $50 to maintain the trust account. Can our bookkeeper add $5,000 of firm cash as a general cushion?","Limit firm money to the necessary permitted bank amounts.","Add the whole cushion for convenience.","Use the account for all payroll reserves.","The provision for bank charges and minimum balances does not authorize a general operating reserve."],
  ["ok",3,"1.15(e)","property fees","The contested invoice","We hold recovered funds. The client challenges our right to $1,200 in fees. May we transfer that part to ourselves today?","Keep the contested $1,200 separate pending resolution.","Withdraw it and offer a refund later.","Let our bookkeeper settle ownership unilaterally.","Competing lawyer and client claims call for separate protection of the disputed portion and an accounting."],
  ["or",1,"1.6","confidentiality","A tasting room story","A winery client revealed its unreleased blend during a private consultation. Can I describe it on a public tasting tour?","Keep the details private absent authority to share them.","Tell the tour after asking for discretion.","Omit the winery name but give the formula.","A trade secret can be exposed through the details themselves. The tour supplies no professional reason to disclose it."],
  ["or",2,"1.15-1","property","The labeled envelope","Our office holds a client’s original vineyard deed. The records team wants to mix it with scrap copies. What handling is appropriate?","Identify, secure and track the client’s original separately.","Shred the deed after a quick scan.","Put it in an unmarked common pile.","Safekeeping extends to tangible client property. The office must be able to identify and return the entrusted document."],
  ["or",3,"1.9","conflicts","The next vineyard","I drafted a winery’s confidential purchase agreement. Its buyer now wants me to seek rescission against the winery. May I accept?","Check the former-client restriction before taking the adverse case.","Rely on the prior transaction having closed.","Offer to use the seller’s confidential notes.","The rescission claim directly concerns work done for the former client. Check whether valid consent is possible."],
  ["pa",1,"1.2","clients","The print shop sale","The owner authorized preliminary discussions. A settlement includes a five-year restriction on operating another shop. Should I agree for her?","Explain the restriction and ask the owner to decide.","Accept because preliminary talks went well.","Approve it as an incidental expense.","A restriction on future work is a substantive term. Counsel cannot infer authority to accept it from permission to negotiate."],
  ["pa",2,"4.2","contact","The buyer at lunch","The buyer has counsel on the disputed sale. Can I use a private lunch to press him to concede a warranty claim?","Request permission through the buyer’s lawyer first.","Talk because lunch is outside the office.","Present a written concession without discussing it.","A direct request for a concession concerns the represented subject regardless of the setting or medium."],
  ["pa",3,"3.4","evidence","The proof sheets","A subpoena and preservation order cover the original print proofs. A manager wants to replace them with cleaner versions. Response?","Preserve the originals and raise any objection through proper process.","Swap in corrected proofs without comment.","Shred the marked proofs after photocopying.","Replacing covered evidence would compromise its authenticity and availability to the other side."],
  ["ri",1,"1.1","practice courts","The citation assistant","A new drafting tool produced a Rhode Island case no one has opened. May I rely on its summary in a brief?","Locate the decision and verify the proposition before use.","Trust the formatted citation.","Assume a paid tool guarantees accuracy.","Competent use of a tool includes understanding its risks and checking the actual authority. Review the separate competence update."],
  ["ri",2,"1.6","confidentiality practice","The public prompt","The same tool keeps inputs for public examples. Can I paste an unredacted private interview into it without authorization?","Keep the interview out and assess access, retention and permission.","Paste the interview but remove my name.","Agree to publication on the client’s behalf.","Provider access and reuse can expose information outside the representation. The lawyer needs a valid basis and safeguards."],
  ["ri",3,"3.3","courts integrity","A fabricated holding","We found the cited decision and it says the opposite of our proposed quotation. What should happen before filing?","Remove the false quotation and state any relevant authority accurately.","Retain it as a loose paraphrase.","Attribute it to a nonexistent concurrence.","Once counsel knows the proposed legal statement is false, a formatting change cannot make it fit for the court."],
  ["sc",1,"Rule 407, RPC 1.4","clients","The Charleston closing","The seller asks whether an unresolved lien could delay closing tomorrow. How should we respond?","Explain the risk and next steps before the client commits.","Guarantee closing despite the unresolved lien.","Wait until after the scheduled transfer.","A foreseeable obstacle to the transaction is material to the client’s choices and timing."],
  ["sc",2,"Rule 407, RPC 1.15","property","Keys and escrow","The seller left signed originals and keys with us pending closing. Where should the assistant put them?","Label and safeguard them under the escrow instructions.","Lend the keys to a prospective buyer.","Place the originals in an open reception tray.","Entrusted property needs identification and protection until authorized delivery."],
  ["sc",3,"Rule 407, RPC 4.1","integrity","A clean title claim","The buyer asks whether the lien has been released. We know it remains. Can I claim release to avoid a delay?","Decline to misstate the lien and arrange an accurate response.","Say the release is recorded because one is expected.","Ask the assistant to make the false claim.","The release status is an existing material fact. Anticipated resolution cannot substitute for it."],
  ["sd",1,"1.3","clients","The roundup deadline","A livestock appeal is due during a week when the owner is away. We have instructions and all required signatures. What do we do?","Complete and confirm filing within the appeal period.","Wait for the owner to return.","Assume remoteness excuses a late filing.","A client’s scheduled absence does not suspend an accepted filing obligation."],
  ["sd",2,"1.7","conflicts","Buying the herd","The lawyer advising on a sale stands to receive a large personal commission from one buyer. Can we recommend that bid without review?","Pause and examine the lawyer’s financial interest and alternatives.","Conceal the commission if the sale closes fast.","Treat the buyer’s approval as sufficient.","A personal commission may distort the advice. Assess whether counsel can act loyally before seeking any necessary consent."],
  ["sd",3,"3.4","evidence","The missing ear tags","A court ordered preservation of the disputed animals’ tags. A ranch manager asks us to replace them before inspection. Instructions?","Preserve the original tags and document custody.","Exchange them for the new season’s labels.","Photograph and discard them without permission.","An original identifier covered by a preservation order cannot be silently substituted for convenience."],
  ["tn",1,"RPC 1.2","clients","The Nashville recording","The songwriter authorized a licensing discussion only. A settlement transfers the entire catalog. Can we sign for her?","Present the transfer and obtain the songwriter’s decision.","Accept because royalties are included.","Let the producer consent for the artist.","A catalog transfer reaches beyond preliminary licensing talks and requires the client’s settlement choice."],
  ["tn",2,"RPC 1.6","confidentiality","The unreleased demo","The lawyer holds a confidential demo as evidence. A friend wants to hear it before the album launch. May we play it once?","Decline the private preview absent authorization.","Play it with the screen turned off.","Share only the unreleased chorus.","A private performance can disclose the substance of protected client information even without transferring a file."],
  ["tn",3,"RPC 4.2","contact","The producer’s backstage pass","The opposing producer has a lawyer in the royalties case. He invited us backstage to settle alone. What next?","Seek authorization through his counsel before discussing settlement.","Accept because he issued the invitation.","Negotiate only the disputed percentage.","The royalty percentage is at the heart of the represented matter. A social invitation does not resolve consent."],
  ["tx",1,"TDRPC 1.03","clients","The Houston term sheet","A client needs to decide between a lump sum and installments. The draft gives no payment security. What should we explain?","Describe the payment risk and alternatives before the decision.","Give only the combined dollar total.","Tell the client both options are identical.","The timing and security of payment can affect an informed decision even where nominal totals match."],
  ["tx",2,"TDRPC 1.05","confidentiality","The lender’s request","A lender wants the client’s confidential default analysis from our file. We have no authority to disclose it. Reply?","Withhold the analysis and check instructions privately.","Forward it because the lender finances the deal.","Read it over the phone to avoid a paper trail.","Financing the transaction does not make the lender the client or establish consent to reveal confidential analysis."],
  ["tx",3,"TDRPC 4.02","contact","The borrower calls","The opposing borrower is represented on this default. He asks to negotiate with us without his lawyer. How should we respond?","Route the discussion through counsel unless properly authorized.","Negotiate because he initiated the call.","Request an admission by private email instead.","The Texas communication rule covers the represented dispute. Changing the channel alone leaves the concern in place."],
  ["ut",1,"3-1.4","clients","The canyon permit","A permit holder asks what changed in an amended order before opening tomorrow. What belongs in our reply?","Explain the new conditions and identify unresolved limits now.","Send an outdated approval letter.","Say the permit is unchanged without checking.","Conditions affecting tomorrow’s operations deserve a timely explanation based on the actual order."],
  ["ut",2,"3-1.9","conflicts","A guide changes sides","I drafted the outfitter’s permit application. A rival wants me to attack the same application against my former client. First step?","Check the former-client conflict and protect prior confidences.","Reuse my former client’s strategy immediately.","Assume the file closing ended every restriction.","The proposed attack concerns the same work and materially adverse interests. Check consent requirements before accepting."],
  ["ut",3,"3-3.3","courts integrity","The permit map","An exhibit marks a trail open when we know the agency closed it. Can we knowingly offer that map as current?","Correct or replace the exhibit before presenting it.","Submit it because the trail once existed.","Call the map current but omit its date.","The proposed description would mislead the tribunal about a known material condition."],
  ["vt",1,"1.3","clients","The sugarhouse appeal","We agreed to file an appeal before sugaring season. A staff change left the task unassigned. What is the immediate priority?","Verify the deadline and assign a lawyer to finish it promptly.","Wait for a replacement employee.","Assume the appeal filed itself electronically.","A staffing change requires a reliable handoff of pending responsibilities."],
  ["vt",2,"1.6","confidentiality","The recipe on the screen","A visitor can read the producer’s confidential recipe on our shared display. What should the team do now?","End the display, contain exposure and assess any follow-up.","Let it run because visitors are quiet.","Hide the client name but leave the formula visible.","The protected information includes the substance of the recipe. Check the applicable confidentiality amendments as well as the historical text."],
  ["vt",3,"4.1","integrity","The fictitious shipment","The producer asks me to tell the buyer a shipment went out Monday. It is still in the warehouse. What do I say?","Refuse to assert shipment and arrange a truthful response.","Report shipment because the labels are printed.","Tell the buyer it shipped but tracking is delayed.","Printing a label does not establish dispatch. A knowingly inaccurate report of shipment concerns a concrete fact."],
  ["va",1,"1.2","clients","The Norfolk shipyard","The yard offers our client money in return for abandoning a repair warranty. The client has not approved that. Who decides?","Explain the warranty tradeoff and ask for a settlement decision.","Accept because we prefer cash.","Delegate acceptance to the repair crew.","The client controls whether to settle on terms that sacrifice an existing warranty."],
  ["va",2,"1.6","confidentiality","A private repair estimate","Our client marked a damaging repair estimate confidential. A competitor wants it for bidding. May I share the figure?","Withhold it absent an authorized basis for disclosure.","Release just the damaging figure.","Let the competitor photograph our screen.","A sensitive estimate specifically entrusted in confidence cannot be given away merely because a bidder asks."],
  ["va",3,"4.2","contact","An invitation aboard","The represented adverse owner invites me aboard to discuss the warranty without counsel. What is the appropriate route?","Contact the owner’s lawyer about permission before negotiating.","Obtain a signature during the tour.","Discuss the disputed terms as a personal favor.","A social visit leaves the restriction on direct communications about the represented matter in place."],
  ["wa",1,"RPC 1.4","clients","Seattle option dates","Our client confused the option deadline with the payment date. How should I explain the two dates?","Clarify both events and confirm the decision needed before expiry.","Wait for the client to discover the error.","Say either deadline will work.","Timely clarification prevents a known misunderstanding from defeating the client’s intended choice."],
  ["wa",2,"RPC 1.15A","property","A misdirected deposit","We received the client’s escrow money. The office wants to cover a shortfall in a different client’s account with it. May we?","Protect this client’s funds and investigate the shortfall separately.","Borrow the money until Friday.","Transfer it and omit the ledger entry.","Property held for one owner cannot cover another matter’s deficit. Identify and address each balance separately."],
  ["wa",3,"RPC 1.15B","property practice","A vanished ledger","The bookkeeper proposes keeping only the trust bank’s monthly ending balance. Can that replace our accounting records?","Maintain transaction records and individual client ledgers.","Retain only the aggregate balance.","Delete transaction history after each deposit.","A total balance cannot establish each owner’s share or trace receipts and payments. Check the full local recordkeeping requirements."],
  ["wv",1,"1.3","clients","The mine inspection","The inspection window closes Friday. The assigned lawyer forgot to confirm access for our expert. What is urgent?","Secure access now or promptly seek appropriate relief.","Wait until the report is overdue.","Treat the missed call as a cancellation by the client.","The lawyer should act while access can still be protected and keep the client informed of risk."],
  ["wv",2,"3.4","evidence","The air readings","A preservation order covers all monitor data. Can we erase the readings from one malfunctioning unit before production?","Preserve the readings and document the suspected malfunction.","Destroy that unit’s records privately.","Keep only averages that support our case.","Reliability can be disputed without destroying covered evidence. Document the defect for transparent evaluation."],
  ["wv",3,"3.3","courts integrity","An expert who never visited","Our pleading says the expert inspected the mine personally. We know she reviewed photographs only. Can I sign it?","Correct the account of the expert’s work before filing.","File it because photos show the same mine.","Use quotation marks around the false claim.","An expert’s basis of knowledge matters. Counsel cannot knowingly misstate the inspection method to the court."],
  ["wi",1,"SCR 20:1.4","clients","The dairy deadline","The cooperative needs an explanation of a new recall agreement before a board vote. How should counsel respond?","Brief the authorized decision-makers on the material obligations in time.","Send only the document title.","Postpone the explanation until after voting.","An organization acts through people who need adequate information before making the client’s decision."],
  ["wi",2,"SCR 20:1.13","conflicts clients","A director’s private defense","The cooperative’s director expects us to defend him individually against the cooperative. Our only client is the cooperative. First step?","Clarify the client’s identity and address the conflict.","Tell him the firm automatically represents every director.","Hand over the cooperative’s private strategy.","An organizational engagement does not automatically extend to a director facing the organization’s own claim."],
  ["wi",3,"SCR 20:4.1","integrity","The recall certificate","A buyer asks if the regulator issued a certificate. We know the application is pending. Can I claim issuance?","Decline to misrepresent approval and verify any response.","Report issuance because approval looks likely.","Attach a draft labeled final.","A pending application and an issued certificate are materially different facts in the transaction."],
  ["wy",1,"1.6","confidentiality","The ranch valuation","Our client’s confidential ranch valuation could help a neighbor bid. Can I tell the neighbor the minimum price?","Keep the valuation private absent authorization.","Whisper the number at the auction.","Signal the minimum through a relative.","A negotiating limit learned in representation can harm the client if disclosed directly or indirectly."],
  ["wy",2,"1.15","property","A mineral certificate","Our office receives a client’s original mineral certificate for safekeeping. How do we handle this noncash asset?","Identify its owner and secure the certificate separately.","Place it with unclaimed office supplies.","Use it as collateral for firm credit.","The safekeeping inquiry includes property beyond cash. Check the edition of Rule 1.15 applicable to the date of receipt."],
  ["wy",3,"1.7","conflicts","The auction partner","Our attorney is also a major investor in a company bidding for the client’s ranch. May she recommend the lowest price without review?","Assess the personal-interest conflict before advising the seller.","Accept the bidder’s permission instead.","Rely on a private promise to be impartial.","The lawyer could benefit from a lower price at the client’s expense. Consider whether independent advice is possible and what consent would require."],
  ["dc",1,"1.4(a)","clients","The hearing docket","Our client reasonably requests a status update on a pending District of Columbia civil case. No hearing date has been assigned. Reply?","Report the pending status promptly and explain how we will follow up.","Ignore the request until trial is set.","Invent a likely date and call it final.","An unchanged docket is still useful information when the client has asked for a timely report."],
  ["dc",2,"1.4(b)","clients scope","A release in tiny print","The client says she cannot understand a proposed release of future claims. Is sending the same dense document again enough?","Explain the material effect in language she can use to decide.","Ask her to sign first and call later.","Read only the payment paragraph.","Counsel should explain enough of the matter for the client to make an informed choice about the release."],
  ["dc",3,"1.4(c)","clients","A courthouse offer","Opposing counsel made an oral settlement offer in our civil case this morning. It expires at noon. May I wait for a written version?","Promptly relay the substance and deadline to the client.","Suppress it because I dislike the terms.","Wait for a signed proposal despite the deadline.","The D.C. communication provision specifically addresses prompt notice of a civil settlement offer. Its substance matters even before a writing arrives."],
  ["pr",1,"Regla 1.4","clients","The San Juan lease","Our tenant client asks for an explanation of the automatic extension before signing. What is the best response?","Explain the clause and confirm the client understands the choice.","Send the renewal page alone.","Tell the client to ask the landlord for legal advice.","A practical explanation should let the client decide whether the extension fits the intended lease term."],
  ["pr",2,"Regla 1.6","confidentiality","The rent schedule","An outside broker asks for the tenant’s confidential rent ceiling. We have no authority to share it. How should I respond?","Protect the ceiling and consult the client about any proposed disclosure.","Give the broker an exact figure in confidence.","Share it only with the broker’s assistant.","The broker’s involvement does not authorize release of the client’s private bargaining limit. Consult the Spanish rule."],
  ["pr",3,"Regla 4.2","contact","Negotiating in the lobby","The adverse landlord has counsel on this lease dispute. Can we negotiate concessions with him alone before the hearing?","Go through his lawyer or establish valid authorization.","Discuss only the disputed rent increase.","Present the concession as a casual favor.","A courthouse lobby is still a place where communication about a represented dispute can occur."],
  ["gu",1,"1.4","clients","The Hagåtña storefront","Our client needs to understand the cost of accepting a proposed roof repair plan. What should we explain?","Identify the client’s share, exclusions and decision date.","Send only the total project price.","Wait until the contractor begins work.","The costs the client must bear and the limits of the proposal affect an informed choice."],
  ["gu",2,"1.7","conflicts","Two roof claims","The shop and contractor want me to assert their opposing claims against one another in the same lawsuit. Can I represent both?","Decline the conflicting joint role and protect each party’s opportunity to seek counsel.","Let them split my hourly fee.","Use one engagement letter and alternate positions.","Opposing claims in one lawsuit require loyalty in incompatible directions. A fee arrangement cannot cure that problem."],
  ["gu",3,"3.4","evidence","A discarded beam","A court ordered preservation of the damaged beam. The contractor wants to burn it after taking pictures. May I authorize that?","Preserve the beam and seek relief if storage is difficult.","Approve disposal after one photograph.","Move it secretly beyond the inspector’s reach.","A preservation order covering the physical item cannot be satisfied by a unilateral choice of substitute evidence."],
  ["vi",1,"Rule 211.1.4","clients","The ferry timetable","Our St. Croix client needs to plan inter-island travel for court. The hearing just moved. What should I do?","Promptly confirm the new details and attendance requirements.","Wait until the ferry ticket expires.","Tell only our internal scheduling team.","A scheduling change needs to reach the person who must act on it."],
  ["vi",2,"Rule 211.1.15-2","property","The original boat log","A client asks us to identify the original boat log she delivered. Staff call it internal research because we studied it. How should we classify it?","Treat the entrusted original as client file material and safeguard it.","Treat all reviewed documents as private lawyer notes.","Discard the log after drafting our summary.","The local file rule distinguishes materials provided by a client from particular categories of internal lawyer work."],
  ["vi",3,"Rule 211.1.6","confidentiality","The dockside interview","A news crew asks us for the client’s private account of the crossing. The client has not authorized publicity. What should we do?","Withhold the account and check authority before speaking.","Play the interview without its introduction.","Confirm the account to a reporter off camera.","An off-camera disclosure still transmits information from the representation to a third party."],
  ["mp",1,"Rule 3(5)","scope courts","An empty counsel table","A friend asks me to appear for his business partner in a Saipan case. I know the partner has not authorized me. Should I enter an appearance anyway?","Establish actual authority before appearing for the partner.","Appear now and seek permission next month.","Treat the friend’s preference as the partner’s instruction.","The local discipline provision addresses a willful appearance without authority. Check the client’s authorization and separate admission requirements."],
  ["mp",2,"Rule 3(6)","integrity","The reinstatement form","A lawyer wants to conceal a material fact on a reinstatement application we are helping prepare. What should I do?","Insist on an accurate submission and refuse to support concealment.","Omit the fact unless the committee discovers it.","Attach an intentionally misleading explanation.","The local provision expressly reaches material misrepresentation or concealment in the reinstatement process."],
  ["mp",3,"Rule 3(7)","reporting","The second license","A Commonwealth lawyer was suspended by a disciplinary authority in another jurisdiction. Can she assume the two offices will handle notice without her?","Check the reporting process immediately and make the required report.","Rely solely on a possible automatic database update.","Wait until a new client asks about it.","The local discipline text addresses a lawyer’s own failure to report discipline elsewhere. Verify the current procedure and timing."],
  ["as",1,"HCR 102(c)","courts","Inside the rail","During a Pago Pago hearing the litigant’s brother wants to sit inside the bar solely to support her. He has no courtroom role. Who can permit it?","Ask the court for leave before bringing him inside.","Rely on the family relationship alone.","Let opposing counsel alone authorize seating.","The courtroom access provision includes relatives in its restriction. A family connection alone does not confer permission."],
  ["as",2,"HCR 102(b)","courts integrity","A familiar juror","During a jury trial a lawyer wants to greet a juror with a private joke and an elaborate personal introduction. What should I advise?","Maintain professional distance and raise any relationship issue appropriately.","Use the joke to demonstrate local ties.","Ask the juror to introduce counsel to the panel.","The High Court rule addresses undue familiarity during jury trial. A personal connection can also warrant separate attention."],
  ["as",3,"HCR 106","courts","The recess recording","A client wants counsel to film a video about the hearing inside the courthouse during recess. No judicial permission has been given. May we start?","Keep the camera off and seek permission from the presiding judge.","Record because the judge left the bench.","Film silently and add narration later.","The courthouse restriction extends to recording connected with proceedings during recess. Stopping the audio does not resolve it."]
].map(officeEmail);
export const STUDY_CASES = [
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.16A",
        "path": [
          "c",
          "6"
        ]
      }
    ],
    "ruleNumbers": [
      "1.16A"
    ],
    "id": "id_unsigned",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "The unsigned lease",
    "from": "Nora Dale",
    "role": "Records coordinator",
    "body": "The client paid us to draft a lease, then walked away before signing it. The lease is in the requested file. Can we withhold it solely because it is unsigned?",
    "choices": [
      {
        "grade": "correct",
        "text": "Include it. We were paid for preparing it."
      },
      {
        "grade": "wrong",
        "text": "Hold it until the tenant signs.",
        "why": "The payment exception matters even if nobody signs."
      },
      {
        "grade": "wrong",
        "text": "Keep every draft as internal work product.",
        "why": "Calling an item work product does not automatically exclude it from this file."
      }
    ],
    "explanation": "Idaho allows withholding certain unexecuted documents unless the lawyer was paid to prepare them. On these facts the unsigned-document exception does not justify keeping the lease.",
    "rule": "I.R.P.C. 1.16A(c)(6) — Client Files",
    "ruleNumber": "1.16A",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "4.4",
        "path": [
          "b"
        ]
      }
    ],
    "ruleNumbers": [
      "4.4"
    ],
    "id": "id_attachment",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "Friday’s attachment",
    "from": "Mia Vale",
    "role": "Litigation associate",
    "body": "At 4:55 opposing counsel emailed the agreed schedule with an extra PDF. The first line makes clear it is confidential advice to their client, attached by mistake. Counsel left for the weekend. When do we flag it?",
    "choices": [
      {
        "grade": "correct",
        "text": "Send a prompt notice to the sender now."
      },
      {
        "grade": "wrong",
        "text": "Wait for counsel to ask for the missing PDF.",
        "why": "The duty does not depend on a request."
      },
      {
        "grade": "wrong",
        "text": "Wait for a court to decide privilege.",
        "why": "The accidental transmission triggers the notice question."
      }
    ],
    "explanation": "Idaho includes electronically stored information related to the matter. Prompt notice is required when the mistake is known or reasonably apparent. This provision alone does not determine privilege waiver or further use.",
    "rule": "I.R.P.C. 4.4(b) — Respect For Rights Of Third Persons",
    "ruleNumber": "4.4",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.16A",
        "path": [
          "e",
          "1"
        ]
      }
    ],
    "ruleNumbers": [
      "1.16A"
    ],
    "id": "id_copy_bill",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "Forty minutes at the copier",
    "from": "Kit Voss",
    "role": "Billing partner",
    "body": "A former client wants a second paper copy of the file for pickup. The first was delivered. Supplies cost $8 and staff time cost $32. What may I put on this copying bill?",
    "choices": [
      {
        "grade": "correct",
        "text": "The $8 actual copying cost."
      },
      {
        "grade": "wrong",
        "text": "$40 because staff time is a real expense.",
        "why": "The copying provision excludes time and labor."
      },
      {
        "grade": "wrong",
        "text": "Nothing because copies must always be free.",
        "why": "Actual copying cost may be charged here."
      }
    ],
    "explanation": "Idaho distinguishes copying expenses from staff time. There is no delivery charge here and no outstanding copy already paid for but never received.",
    "rule": "I.R.P.C. 1.16A(e)(1) — Client Files",
    "ruleNumber": "1.16A",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.16A",
        "path": [
          "c",
          "1"
        ]
      }
    ],
    "ruleNumbers": [
      "1.16A"
    ],
    "id": "id_borrowed_memo",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "The memo in two folders",
    "from": "Sam Park",
    "role": "Associate",
    "body": "I used a confidential memo from an unrelated client’s matter to help write the requesting client’s own opinion letter. The old memo landed in both folders. How should we handle the request?",
    "choices": [
      {
        "grade": "correct",
        "text": "Separate the unrelated memo and provide the client’s own opinion."
      },
      {
        "grade": "wrong",
        "text": "Send both because of where the copies were saved.",
        "why": "A folder name cannot create an entitlement to another client’s document."
      },
      {
        "grade": "wrong",
        "text": "Remove the opinion too because it drew on research.",
        "why": "The requested opinion itself is file material under paragraph (b)(6)."
      }
    ],
    "explanation": "Idaho allows withholding information the requesting client is not entitled to. Check the new opinion for stray confidential details before release.",
    "rule": "I.R.P.C. 1.16A(c)(1) — Client Files",
    "ruleNumber": "1.16A",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.16A",
        "path": [
          "f"
        ]
      }
    ],
    "ruleNumbers": [
      "1.16A"
    ],
    "id": "id_monday_hearing",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 3,
    "gold": 0,
    "subject": "The hearing is Monday",
    "from": "June Quill",
    "role": "Trial partner",
    "body": "Our former client owes for the exhibits under an enforceable agreement. New counsel needs the only set today to avoid imminent prejudice at Monday’s hearing. Can billing block access?",
    "choices": [
      {
        "grade": "correct",
        "text": "Make the exhibits available now and pursue payment separately."
      },
      {
        "grade": "wrong",
        "text": "Wait for full payment under the agreement.",
        "why": "Even an enforceable agreement does not override the imminent-prejudice condition."
      },
      {
        "grade": "wrong",
        "text": "Release only after new counsel guarantees payment.",
        "why": "That condition could cause the very prejudice the rule addresses."
      }
    ],
    "explanation": "Idaho’s nonpayment provision has an express limit when withholding would imminently prejudice the client. Coordinate the handoff and separately protect the client on termination under Rule 1.16(d).",
    "rule": "I.R.P.C. 1.16A(f) — Client Files",
    "ruleNumber": "1.16A",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.16A",
        "path": [
          "a"
        ]
      }
    ],
    "ruleNumbers": [
      "1.16A"
    ],
    "id": "id_first_request",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "A queue until spring",
    "from": "Nora Dale",
    "role": "Records coordinator",
    "body": "A former client asks for a small, readily accessible file. Our next scheduled archive run is four months away. What should set our timetable?",
    "choices": [
      {
        "grade": "correct",
        "text": "Arrange access within a reasonable time after the request."
      },
      {
        "grade": "wrong",
        "text": "Use the next archive run regardless of the delay.",
        "why": "An office schedule does not establish reasonableness."
      },
      {
        "grade": "wrong",
        "text": "Require a pending lawsuit before starting retrieval.",
        "why": "Former clients need no pending lawsuit to request their file."
      }
    ],
    "explanation": "The Idaho rule covers clients and former clients. Evaluate a reasonable response time in light of the particular request.",
    "rule": "I.R.P.C. 1.16A(a) — Client Files",
    "ruleNumber": "1.16A",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.6",
        "path": [
          "c"
        ]
      }
    ],
    "ruleNumbers": [
      "1.6"
    ],
    "id": "id_portal",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "Link open to everyone",
    "from": "Ari Lane",
    "role": "Systems coordinator",
    "body": "The new transfer site makes every client link public by default. Nothing has been uploaded yet. The closing file includes private tax returns. What first?",
    "choices": [
      {
        "grade": "correct",
        "text": "Restrict access and test the intended recipients before upload."
      },
      {
        "grade": "wrong",
        "text": "Rely solely on the unusual file name.",
        "why": "Anyone with the public link can still read it."
      },
      {
        "grade": "wrong",
        "text": "Upload first and fix permissions if someone complains.",
        "why": "The duty includes reasonable prevention before an incident."
      }
    ],
    "explanation": "Idaho requires reasonable efforts against inadvertent or unauthorized disclosure and access. Use safeguards proportionate to the information and risk.",
    "rule": "I.R.P.C. 1.6(c) — Confidentiality Of Information",
    "ruleNumber": "1.6",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.4",
        "path": [
          "a",
          "4"
        ]
      }
    ],
    "ruleNumbers": [
      "1.4"
    ],
    "id": "id_status",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "Three unanswered messages",
    "from": "Mia Vale",
    "role": "Associate",
    "body": "A client has repeatedly asked whether a routine filing arrived. We have the receipt. The lead lawyer is away for three weeks. What should I do as covering counsel?",
    "choices": [
      {
        "grade": "correct",
        "text": "Verify the receipt and respond promptly."
      },
      {
        "grade": "wrong",
        "text": "Save the request for the lawyer’s return.",
        "why": "The known answer is available without that delay."
      },
      {
        "grade": "wrong",
        "text": "Respond only if the filing failed.",
        "why": "A reasonable request also warrants a response when things went well."
      }
    ],
    "explanation": "Promptly address reasonable requests for information. An office move does not suspend client communication.",
    "rule": "I.R.P.C. 1.4(a)(4) — Communication",
    "ruleNumber": "1.4",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.16A",
        "path": [
          "c",
          "4"
        ]
      }
    ],
    "ruleNumbers": [
      "1.16A"
    ],
    "id": "id_access_log",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "Every hidden field",
    "from": "Nora Dale",
    "role": "Records coordinator",
    "body": "The documents are easy to export. Recovering certain internal metadata in readable form would require a reconstruction that we have established is unreasonably expensive. No order compels it. What can we withhold on this basis?",
    "choices": [
      {
        "grade": "correct",
        "text": "Evaluate withholding the burdensome metadata and release the ordinary file."
      },
      {
        "grade": "wrong",
        "text": "Withhold every electronic record.",
        "why": "Ordinary electronic documents are not categorically excluded."
      },
      {
        "grade": "wrong",
        "text": "Pay for reconstruction in every case.",
        "why": "Paragraph (c)(4) allows a limited exception."
      }
    ],
    "explanation": "Tie the exception to the burden or expense of identifying, locating and producing that material in an accessible form. Check independent preservation and production obligations separately.",
    "rule": "I.R.P.C. 1.16A(c)(4) — Client Files",
    "ruleNumber": "1.16A",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.5",
        "path": [
          "f",
          "2"
        ]
      }
    ],
    "ruleNumbers": [
      "1.5"
    ],
    "id": "id_billing_export",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "The missing column",
    "from": "Kit Voss",
    "role": "Billing partner",
    "body": "A client reasonably requests an accounting. Our export itemizes hours, charges and work in detail but accidentally removed the name of each timekeeper. What is missing?",
    "choices": [
      {
        "grade": "correct",
        "text": "Restore who performed each hourly service."
      },
      {
        "grade": "wrong",
        "text": "Leave it out because the rates are identical.",
        "why": "Equal rates do not remove the identification requirement."
      },
      {
        "grade": "wrong",
        "text": "Replace the entries with the team’s total hours.",
        "why": "The request calls for detail about work and who performed it."
      }
    ],
    "explanation": "The Idaho accounting provision calls for a description of hourly services and identification of the person performing them. Provide the requested accounting without charge.",
    "rule": "I.R.P.C. 1.5(f)(2) — Fees",
    "ruleNumber": "1.5",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "5.3",
        "path": [
          "b"
        ]
      },
      {
        "number": "1.6",
        "path": [
          "c"
        ]
      }
    ],
    "ruleNumbers": [
      "5.3",
      "1.6"
    ],
    "id": "id_indexer",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "The overnight scan",
    "from": "June Quill",
    "role": "Supervising lawyer",
    "body": "My assistant is about to send unredacted files to a vendor we have never evaluated. I supervise the work directly. Is the assistant’s assurance enough?",
    "choices": [
      {
        "grade": "correct",
        "text": "Pause the transfer and check safeguards, scope and instructions."
      },
      {
        "grade": "wrong",
        "text": "Leave all decisions to the assistant.",
        "why": "Direct supervision carries its own responsibilities."
      },
      {
        "grade": "wrong",
        "text": "Wait until after transfer to review access.",
        "why": "Prevention matters while the risk can still be controlled."
      }
    ],
    "explanation": "Take reasonable steps to ensure the assistant’s conduct fits the lawyer’s obligations and to protect information. A particular vendor or technology is not automatically prohibited.",
    "rule": "I.R.P.C. 5.3(b), 1.6(c)",
    "ruleNumber": "5.3",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "4.2",
        "path": []
      }
    ],
    "ruleNumbers": [
      "4.2"
    ],
    "id": "id_direct_call",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "Call me directly",
    "from": "Sam Park",
    "role": "Associate",
    "body": "In a contested lease dispute the represented tenant calls our landlord’s lawyer to negotiate that same dispute privately. Her lawyer has not consented. There is no legal or court authorization. Can we negotiate?",
    "choices": [
      {
        "grade": "correct",
        "text": "Decline a direct discussion and go through her lawyer."
      },
      {
        "grade": "wrong",
        "text": "Proceed because the tenant called first.",
        "why": "Initiating contact does not give counsel’s consent."
      },
      {
        "grade": "wrong",
        "text": "Proceed if the tenant records the call.",
        "why": "A recording supplies no missing authorization."
      }
    ],
    "explanation": "The Idaho communication rule concerns the subject of a known representation. The invitation alone does not authorize opposing counsel to negotiate directly.",
    "rule": "I.R.P.C. 4.2 — Communication With Person Represented By Counsel",
    "ruleNumber": "4.2",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.16A",
        "path": [
          "c",
          "5"
        ]
      }
    ],
    "ruleNumbers": [
      "1.16A"
    ],
    "id": "id_sealed_record",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "One sealed exhibit",
    "from": "Nora Dale",
    "role": "Records coordinator",
    "body": "A protective order expressly prohibits giving the client one expert exhibit. The client asks for the whole file. The remaining papers are unrestricted and due. What should go out?",
    "choices": [
      {
        "grade": "correct",
        "text": "Release the rest and keep the restricted exhibit back."
      },
      {
        "grade": "wrong",
        "text": "Send it all under a private cover letter.",
        "why": "A cover letter cannot override the order."
      },
      {
        "grade": "wrong",
        "text": "Withhold all papers because the order covers one.",
        "why": "The restriction here is limited to a single item."
      }
    ],
    "explanation": "Check the actual order. A legal prohibition can apply to part of a document or file. Preserve restricted material and seek clarification if necessary.",
    "rule": "I.R.P.C. 1.16A(c)(5) — Client Files",
    "ruleNumber": "1.16A",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.16A",
        "path": [
          "g",
          "1"
        ]
      }
    ],
    "ruleNumbers": [
      "1.16A"
    ],
    "id": "id_purge",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 3,
    "gold": 0,
    "subject": "The purge runs tonight",
    "from": "Ari Lane",
    "role": "Systems coordinator",
    "body": "An old file is scheduled for deletion tonight. A detailed demand just arrived and counsel reasonably anticipates litigation over that matter. No complaint has been filed. What do we do?",
    "choices": [
      {
        "grade": "correct",
        "text": "Stop the deletion and preserve the file."
      },
      {
        "grade": "wrong",
        "text": "Apply the routine deletion schedule until service.",
        "why": "Anticipated litigation is sufficient under this provision."
      },
      {
        "grade": "wrong",
        "text": "Keep only the new demand and destroy the existing file.",
        "why": "The restriction concerns the client’s file related to the anticipated claim."
      }
    ],
    "explanation": "Idaho bars destruction where counsel knows or reasonably should know of pending or anticipated related litigation or claims. Check all other retention and preservation duties too.",
    "rule": "I.R.P.C. 1.16A(g)(1) — Client Files",
    "ruleNumber": "1.16A",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.18",
        "path": [
          "c"
        ]
      },
      {
        "number": "1.18",
        "path": [
          "d",
          "2"
        ]
      }
    ],
    "ruleNumbers": [
      "1.18"
    ],
    "id": "id_intake",
    "jurisdiction": "Idaho",
    "sourceType": "idaho-style",
    "difficulty": 3,
    "gold": 0,
    "subject": "The consult that went nowhere",
    "from": "June Quill",
    "role": "Conflicts partner",
    "body": "During intake a lawyer deliberately elicited far more significantly harmful information than necessary. We declined the matter. A colleague now wants to take the opposing side in the same dispute. Neither side consents. Would an immediate screen alone work?",
    "choices": [
      {
        "grade": "correct",
        "text": "Decline on these facts. The intake did not limit exposure."
      },
      {
        "grade": "wrong",
        "text": "Accept if the lawyer receives no fee.",
        "why": "Fee separation is only one part of the screening route."
      },
      {
        "grade": "wrong",
        "text": "Accept because the first person never signed.",
        "why": "Prospective-client protections can arise before engagement."
      }
    ],
    "explanation": "The firm needs a valid exception. The screening route requires reasonable efforts at intake to limit exposure as well as timely screening, no share of the fee and prompt written notice. The consent route is unavailable here.",
    "rule": "I.R.P.C. 1.18(c), 1.18(d)(2) — Duties To Prospective Client",
    "ruleNumber": "1.18",
    "shelfId": "idaho",
    "sourceUrl": "https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf",
    "officialSourceLabel": "Idaho State Bar",
    "localSourceFile": "content/questions/us/id.md",
    "sourceLabel": "Idaho questions and answer key",
    "sourceNote": "Bar listing dated March 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-501.2",
        "path": [
          "c"
        ]
      }
    ],
    "ruleNumbers": [
      "3-501.2"
    ],
    "id": "ne_signature",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "Whose signature?",
    "from": "Leo West",
    "role": "Clinic associate",
    "body": "We prepared a motion for a self-represented litigant under the document-preparation rule. We are making no appearance. Whose signature and identifying information should the filing carry?",
    "choices": [
      {
        "grade": "correct",
        "text": "The litigant signs pro se. Identify the preparing lawyer by name, business address and bar number."
      },
      {
        "grade": "wrong",
        "text": "Both must sign as counsel of record.",
        "why": "Document preparation under this paragraph does not itself constitute an appearance."
      },
      {
        "grade": "wrong",
        "text": "The litigant signs and the preparer stays anonymous.",
        "why": "The filing must identify the preparing lawyer."
      }
    ],
    "explanation": "Nebraska distinguishes preparing a filing from appearing. Include the required “Prepared By” identification, with the pro se litigant signing and the preparing lawyer leaving it unsigned.",
    "rule": "Neb. Ct. R. § 3-501.2(c) — Scope of representation and allocation of authority between client and lawyer",
    "ruleNumber": "3-501.2",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-504.4",
        "path": [
          "b"
        ]
      }
    ],
    "ruleNumbers": [
      "3-504.4"
    ],
    "id": "ne_attachment",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "Friday’s attachment",
    "from": "Mia Vale",
    "role": "Litigation associate",
    "body": "At 4:55 opposing counsel emailed the agreed schedule with an extra PDF. The first line makes clear it is confidential advice to their client, attached by mistake. Who must be notified under this section?",
    "choices": [
      {
        "grade": "correct",
        "text": "Notify the sender promptly."
      },
      {
        "grade": "wrong",
        "text": "Notify only the judge.",
        "why": "Notice to a tribunal is not a substitute for telling the sender."
      },
      {
        "grade": "wrong",
        "text": "Tell our client and let them decide whether to notify anyone else.",
        "why": "The recipient lawyer has the notice obligation."
      }
    ],
    "explanation": "Nebraska’s rule addresses mistaken delivery of a document relating to the representation. Whether the mistake affects privilege or later use is a separate question.",
    "rule": "Neb. Ct. R. § 3-504.4(b) — Respect for rights of third persons",
    "ruleNumber": "3-504.4",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-501.2",
        "path": [
          "d"
        ]
      }
    ],
    "ruleNumbers": [
      "3-501.2"
    ],
    "id": "ne_one_hearing",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "Just the hearing",
    "from": "Leo West",
    "role": "Clinic associate",
    "body": "After consultation an otherwise unrepresented tenant orally agrees that I will appear at just the rent hearing. The proposed appearance form simply says “tenant’s lawyer.” What needs fixing?",
    "choices": [
      {
        "grade": "correct",
        "text": "Get written consent and spell out the limited appearance."
      },
      {
        "grade": "wrong",
        "text": "File the general description and rely on my attendance notes.",
        "why": "Private notes do not define the limitation in the appearance."
      },
      {
        "grade": "wrong",
        "text": "File a detailed limitation with oral consent alone.",
        "why": "This paragraph requires written client consent after consultation."
      }
    ],
    "explanation": "A limited court appearance has its own requirements beyond an ordinary scope agreement. Confirm the relevant tribunal’s filing procedures too.",
    "rule": "Neb. Ct. R. § 3-501.2(d) — Scope of representation and allocation of authority between client and lawyer",
    "ruleNumber": "3-501.2",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-501.2",
        "path": [
          "e"
        ]
      }
    ],
    "ruleNumbers": [
      "3-501.2"
    ],
    "id": "ne_completion",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "The last task is done",
    "from": "Sam Park",
    "role": "Associate",
    "body": "We just completed the work specified in a valid limited appearance. The opposing party has counsel. What closing step does the Nebraska conduct rule call for?",
    "choices": [
      {
        "grade": "correct",
        "text": "File the completion certificate within ten days and supply copies to our client and opposing counsel."
      },
      {
        "grade": "wrong",
        "text": "Close our internal task and send the client the bill.",
        "why": "Internal closure leaves the court filing undone."
      },
      {
        "grade": "wrong",
        "text": "File a certificate but send it only to the court.",
        "why": "The client and opposing counsel need copies."
      }
    ],
    "explanation": "The completion filing marks withdrawal from that limited appearance under the rule. If the other side is unrepresented, the copy goes to that party instead.",
    "rule": "Neb. Ct. R. § 3-501.2(e) — Scope of representation and allocation of authority between client and lawyer",
    "ruleNumber": "3-501.2",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-501.7",
        "path": [
          "c",
          "5",
          "ii"
        ]
      },
      {
        "number": "3-501.7",
        "path": [
          "c",
          "6"
        ]
      }
    ],
    "ruleNumbers": [
      "3-501.7"
    ],
    "id": "ne_county",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 3,
    "gold": 0,
    "subject": "Across the county line",
    "from": "Lee Moss",
    "role": "Conflicts partner",
    "body": "My firm partner serves in a county where the county attorney need not work full time. Our new case is adverse to the state before a tribunal in another county. He was timely screened. All remaining conditions are met except fee allocation and notice. What is still needed?",
    "choices": [
      {
        "grade": "correct",
        "text": "Give him no part of this fee and promptly notify the tribunal in writing."
      },
      {
        "grade": "wrong",
        "text": "Pay him a share for overhead and skip notice.",
        "why": "Screening alone does not satisfy the fee and notice conditions."
      },
      {
        "grade": "wrong",
        "text": "Exclude him from the fee and tell the clerk orally.",
        "why": "The rule specifies written notice to the tribunal."
      }
    ],
    "explanation": "Nebraska’s narrow provision also requires competent, diligent representation, proper consent and the other limits in paragraph (c). A different county alone is insufficient.",
    "rule": "Neb. Ct. R. § 3-501.7(c)(5)(ii), 3-501.7(c)(6) — Conflict of interest; current clients",
    "ruleNumber": "3-501.7",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-501.5",
        "path": [
          "f"
        ]
      }
    ],
    "ruleNumbers": [
      "3-501.5"
    ],
    "id": "ne_accounting",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "A fee to explain the fee",
    "from": "Kit Voss",
    "role": "Billing partner",
    "body": "A client has made a reasonable, timely request for a breakdown of hourly fees already paid. May I charge a separate preparation fee for the required accounting?",
    "choices": [
      {
        "grade": "correct",
        "text": "Provide the accounting without a separate charge."
      },
      {
        "grade": "wrong",
        "text": "Bill the time because the client already paid.",
        "why": "The rule covers fees previously collected as well as claimed."
      },
      {
        "grade": "wrong",
        "text": "Require a pending fee arbitration first.",
        "why": "A qualifying client request is enough."
      }
    ],
    "explanation": "The Nebraska accounting must show the required itemization, work descriptions and who did the hourly work. The accounting itself is free.",
    "rule": "Neb. Ct. R. § 3-501.5(f) — Fees",
    "ruleNumber": "3-501.5",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-501.13",
        "path": [
          "f"
        ]
      }
    ],
    "ruleNumbers": [
      "3-501.13"
    ],
    "id": "ne_coop",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "The co-op chair calls",
    "from": "Dana Reed",
    "role": "Business associate",
    "body": "The chair assumes I am her personal lawyer because I represent the cooperative. The cooperative’s interests are now adverse to hers and we have no personal engagement. What should I explain?",
    "choices": [
      {
        "grade": "correct",
        "text": "Identify the cooperative as my client and clarify my role."
      },
      {
        "grade": "wrong",
        "text": "Let her rely on the assumption until suit is filed.",
        "why": "Known adversity already puts identity of the client in issue."
      },
      {
        "grade": "wrong",
        "text": "Confirm that the office of chair makes her my client.",
        "why": "Acting through officers does not automatically make each one a client."
      }
    ],
    "explanation": "When organizational and individual interests diverge in this way, counsel must explain who the client is. Avoid inviting disclosures based on the misunderstanding.",
    "rule": "Neb. Ct. R. § 3-501.13(f) — Organization as client",
    "ruleNumber": "3-501.13",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-507.3",
        "path": [
          "b",
          "1"
        ]
      }
    ],
    "ruleNumbers": [
      "3-507.3"
    ],
    "id": "ne_opt_out",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "Take me off the list",
    "from": "Ari Lane",
    "role": "Office manager",
    "body": "A prospective client told our lawyer to stop soliciting her. Can we replace the planned solicitation email with a printed postcard to the same person?",
    "choices": [
      {
        "grade": "correct",
        "text": "Suppress the postcard as well."
      },
      {
        "grade": "wrong",
        "text": "Send it because the request came by email.",
        "why": "She asked for all solicitation to stop."
      },
      {
        "grade": "wrong",
        "text": "Add an advertising label and send it anyway.",
        "why": "A label cannot cure the express refusal."
      }
    ],
    "explanation": "The Nebraska rule reaches written contact even if that form would otherwise be permitted. Respect the recipient’s stated wish.",
    "rule": "Neb. Ct. R. § 3-507.3(b)(1) — Direct contact with prospective clients",
    "ruleNumber": "3-507.3",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-501.2",
        "path": [
          "b"
        ]
      }
    ],
    "ruleNumbers": [
      "3-501.2"
    ],
    "id": "ne_limited_scope",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "A form for every client",
    "from": "Leo West",
    "role": "Clinic associate",
    "body": "A clinic form limits us to reviewing a lease. A visitor mistakenly believes we will also defend tomorrow’s eviction. What must we assess before accepting this narrow job?",
    "choices": [
      {
        "grade": "correct",
        "text": "Whether the limit is reasonable here and the visitor gives informed consent."
      },
      {
        "grade": "wrong",
        "text": "Use the form automatically because the clinic is free.",
        "why": "The arrangement still requires an individual judgment."
      },
      {
        "grade": "wrong",
        "text": "Rely on the visitor’s signature despite the misunderstanding.",
        "why": "The known misunderstanding undermines informed consent."
      }
    ],
    "explanation": "Discuss the excluded hearing and consequences while the visitor can act. A limited court appearance would call for additional steps.",
    "rule": "Neb. Ct. R. § 3-501.2(b) — Scope of representation and allocation of authority between client and lawyer",
    "ruleNumber": "3-501.2",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-507.3",
        "path": [
          "c"
        ]
      }
    ],
    "ruleNumbers": [
      "3-507.3"
    ],
    "id": "ne_subject",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "The footer looks fine",
    "from": "Ari Lane",
    "role": "Office manager",
    "body": "An otherwise permitted solicitation email to a stranger who is not a lawyer has the required advertising statement only at the end. No relationship exception applies. Where else does it belong?",
    "choices": [
      {
        "grade": "correct",
        "text": "At the beginning and in the subject line."
      },
      {
        "grade": "wrong",
        "text": "In the subject line only.",
        "why": "The beginning of the electronic communication also matters."
      },
      {
        "grade": "wrong",
        "text": "In a linked disclosure page.",
        "why": "A link alone does not fill the required positions."
      }
    ],
    "explanation": "Nebraska specifies “This is an advertisement” at the beginning and end of the communication and in an email’s subject line in this situation.",
    "rule": "Neb. Ct. R. § 3-507.3(c) — Direct contact with prospective clients",
    "ruleNumber": "3-507.3",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-501.8",
        "path": [
          "f"
        ]
      }
    ],
    "ruleNumbers": [
      "3-501.8"
    ],
    "id": "ne_parent_pays",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "I paid the invoice",
    "from": "Dana Reed",
    "role": "Associate",
    "body": "A parent offers to pay an adult client’s bill provided the parent controls strategy. The client agrees to the payment. May we accept those terms?",
    "choices": [
      {
        "grade": "correct",
        "text": "Reject the control condition and protect the client’s confidences."
      },
      {
        "grade": "wrong",
        "text": "Accept because the client approved payment.",
        "why": "Consent to payment cannot excuse interference with judgment."
      },
      {
        "grade": "wrong",
        "text": "Accept if the parent promises to keep quiet.",
        "why": "A confidentiality promise would leave the control condition intact."
      }
    ],
    "explanation": "Third-party payment requires client consent, independence and protection of client information. Keep those requirements separate.",
    "rule": "Neb. Ct. R. § 3-501.8(f) — Conflict of interest; current clients; specific rules",
    "ruleNumber": "3-501.8",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-504.3",
        "path": []
      }
    ],
    "ruleNumbers": [
      "3-504.3"
    ],
    "id": "ne_wrong_side",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "A neighbor needs help",
    "from": "Sam Park",
    "role": "Associate",
    "body": "We represent the landowner. An unrepresented neighbor with adverse interests thinks we are neutral and asks if signing the proposed release is wise. How should I respond?",
    "choices": [
      {
        "grade": "correct",
        "text": "Clarify whom we represent and suggest the neighbor obtain counsel."
      },
      {
        "grade": "wrong",
        "text": "Advise the neighbor to sign after giving a disclaimer.",
        "why": "A disclaimer cannot authorize adverse legal advice."
      },
      {
        "grade": "wrong",
        "text": "Let the misunderstanding stand and decline to answer.",
        "why": "Counsel must make reasonable efforts to correct the known confusion."
      }
    ],
    "explanation": "Where interests conflict or reasonably may conflict, advice to secure counsel is the permitted kind of legal advice for this unrepresented person.",
    "rule": "Neb. Ct. R. § 3-504.3 — Dealing with unrepresented person",
    "ruleNumber": "3-504.3",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-501.15",
        "path": [
          "a"
        ]
      }
    ],
    "ruleNumbers": [
      "3-501.15"
    ],
    "id": "ne_record_clock",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "Two closing dates",
    "from": "Kit Voss",
    "role": "Billing partner",
    "body": "The last client trust payment cleared in April. The representation ended in December. Which date starts the five-year period for complete records under this conduct provision alone?",
    "choices": [
      {
        "grade": "correct",
        "text": "The December termination of the representation."
      },
      {
        "grade": "wrong",
        "text": "The April clearance of the last transfer.",
        "why": "The transaction did not end the representation."
      },
      {
        "grade": "wrong",
        "text": "The date the account was opened.",
        "why": "Opening the bank account is not the specified event."
      }
    ],
    "explanation": "Nebraska ties this period to termination. Verify other record, trust and preservation requirements before disposing of anything.",
    "rule": "Neb. Ct. R. § 3-501.15(a) — Safekeeping property",
    "ruleNumber": "3-501.15",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-501.9",
        "path": [
          "d"
        ]
      },
      {
        "number": "3-501.9",
        "path": [
          "e",
          "2"
        ]
      }
    ],
    "ruleNumbers": [
      "3-501.9"
    ],
    "id": "ne_lateral",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 3,
    "gold": 0,
    "subject": "The new assistant recognizes the file",
    "from": "Lee Moss",
    "role": "Conflicts partner",
    "body": "Our new paralegal worked for the opposing firm on this very case and holds material confidential information about its client. The interests are adverse. That client has not consented. What can let our firm continue under the support-person rule?",
    "choices": [
      {
        "grade": "correct",
        "text": "Screen the paralegal from all personal participation and protect the information."
      },
      {
        "grade": "wrong",
        "text": "Have the paralegal help with strategy under a nondisclosure agreement.",
        "why": "Working on strategy is participation."
      },
      {
        "grade": "wrong",
        "text": "Reject the hire because consent is the only route for the firm.",
        "why": "The rule provides a screening alternative for the firm."
      }
    ],
    "explanation": "Distinguish the individual’s restriction from the firm’s position. A real screen must prevent personal involvement and transmission of protected information.",
    "rule": "Neb. Ct. R. § 3-501.9(d), 3-501.9(e)(2) — Duties to former clients",
    "ruleNumber": "3-501.9",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "3-501.7",
        "path": [
          "c",
          "4",
          "i"
        ]
      }
    ],
    "ruleNumbers": [
      "3-501.7"
    ],
    "id": "ne_appointment",
    "jurisdiction": "Nebraska",
    "sourceType": "nebraska-style",
    "difficulty": 3,
    "gold": 0,
    "subject": "Two appointments on the same list",
    "from": "Lee Moss",
    "role": "Conflicts partner",
    "body": "A lawyer in a qualifying part-time county attorney’s firm receives a guardian ad litem appointment under § 43-272(2) in a different county. Under the special conflict provision, who addresses consent on the juvenile’s behalf?",
    "choices": [
      {
        "grade": "correct",
        "text": "The juvenile court gives provisional consent and revisits it at first appearance after consulting the parties."
      },
      {
        "grade": "wrong",
        "text": "The county attorney signs for the juvenile.",
        "why": "The county attorney has no such role under the provision."
      },
      {
        "grade": "wrong",
        "text": "Automatically use the parental form for appointed counsel.",
        "why": "That is a distinct appointment in the text."
      }
    ],
    "explanation": "The rule distinguishes a guardian ad litem from appointed counsel under § 43-272(1)(a). Check the actual appointment, current statute and every other condition of the conflict provision.",
    "rule": "Neb. Ct. R. § 3-501.7(c)(4)(i) — Conflict of interest; current clients",
    "ruleNumber": "3-501.7",
    "shelfId": "nebraska",
    "sourceUrl": "https://nebraskajudicial.gov/book/export/html/8800",
    "officialSourceLabel": "Nebraska Judicial Branch",
    "localSourceFile": "content/questions/us/ne.md",
    "sourceLabel": "Nebraska questions and answer key",
    "sourceNote": "Chapter 3, Article 5 collected December 9, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.17A",
        "path": [
          "a"
        ]
      }
    ],
    "ruleNumbers": [
      "1.17A"
    ],
    "id": "me_buyer",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "The out-of-state buyer",
    "from": "Ellis North",
    "role": "Retiring partner",
    "body": "The proposed buyer practices only in another state and lacks authority to act in Maine. All transferred matters require Maine authorization. Can we transfer them now on the promise of admission next year?",
    "choices": [
      {
        "grade": "correct",
        "text": "Wait until the buyer has the necessary authorization for Maine and these matters."
      },
      {
        "grade": "wrong",
        "text": "Transfer now because the buyer holds a license somewhere.",
        "why": "Authority elsewhere does not meet the stated condition."
      },
      {
        "grade": "wrong",
        "text": "Transfer now if the buyer discounts the bills.",
        "why": "A discount cannot supply authority to represent these clients."
      }
    ],
    "explanation": "Maine requires the purchaser to be authorized in the state and in the transferred matters and to assume the obligations owed to those clients.",
    "rule": "M.R. Prof. Conduct 1.17A(a) — Sale Of Law Practice",
    "ruleNumber": "1.17A",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.17A",
        "path": [
          "b",
          "1",
          "B"
        ]
      }
    ],
    "ruleNumbers": [
      "1.17A"
    ],
    "id": "me_notice",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "A letter with no options",
    "from": "Nora Dale",
    "role": "Office manager",
    "body": "The written sale notice identifies the purchaser and discusses timing and fees. It says nothing about what clients can do if they want a different arrangement. What should we add?",
    "choices": [
      {
        "grade": "correct",
        "text": "Their right to hire other counsel or take possession of the file."
      },
      {
        "grade": "wrong",
        "text": "Only the purchaser’s biography.",
        "why": "Credentials do not explain the client’s choices."
      },
      {
        "grade": "wrong",
        "text": "A statement that the transfer is irrevocable.",
        "why": "That misstates the client’s options."
      }
    ],
    "explanation": "The seller must tell affected clients about these alternatives as part of the required written notice. The rest of the notice requirements still apply.",
    "rule": "M.R. Prof. Conduct 1.17A(b)(1)(B) — Sale Of Law Practice",
    "ruleNumber": "1.17A",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "4.4",
        "path": [
          "b",
          "3"
        ]
      }
    ],
    "ruleNumbers": [
      "4.4"
    ],
    "id": "me_attachment",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "Friday’s attachment",
    "from": "Mia Vale",
    "role": "Litigation associate",
    "body": "At 4:55 opposing counsel emailed the agreed schedule with an extra PDF. The first line makes clear it is confidential advice to their client, attached by mistake. We stopped reading and notified counsel. Two copies synced to a shared drive. What now?",
    "choices": [
      {
        "grade": "correct",
        "text": "Promptly isolate the PDF and every copy pending resolution."
      },
      {
        "grade": "wrong",
        "text": "Isolate the email only and leave the copies available.",
        "why": "The provision also reaches copies."
      },
      {
        "grade": "wrong",
        "text": "Let the deal team review it privately while the claim is pending.",
        "why": "Use and disclosure remain restricted until resolution."
      }
    ],
    "explanation": "Maine calls for prompt return, destruction or sequestration of the information and copies. Sequestration protects the material while the claim is resolved. Do not assume waiver.",
    "rule": "M.R. Prof. Conduct 4.4(b)(3) — Respect For Rights Of Third Persons; Inadvertent Disclosures",
    "ruleNumber": "4.4",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.17A",
        "path": [
          "b",
          "2"
        ]
      }
    ],
    "ruleNumbers": [
      "1.17A"
    ],
    "id": "me_returned",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "Mail returned twice",
    "from": "Ellis North",
    "role": "Retiring partner",
    "body": "After documented efforts we cannot give one affected client written notice. What approval route does the sale provision identify before transferring that representation?",
    "choices": [
      {
        "grade": "correct",
        "text": "Seek Board of Overseers of the Bar approval through Bar Counsel."
      },
      {
        "grade": "wrong",
        "text": "Treat the returned envelope as receipt.",
        "why": "The client has not received written notice."
      },
      {
        "grade": "wrong",
        "text": "Let the purchaser certify its own efforts.",
        "why": "The buyer cannot supply the required independent approval."
      }
    ],
    "explanation": "If the seller and Bar Counsel cannot agree on adequate efforts, the rule also describes a petition to a Single Justice of the Supreme Judicial Court.",
    "rule": "M.R. Prof. Conduct 1.17A(b)(2) — Sale Of Law Practice",
    "ruleNumber": "1.17A",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.6",
        "path": [
          "b",
          "6"
        ]
      },
      {
        "number": "1.6",
        "path": [
          "c"
        ]
      }
    ],
    "ruleNumbers": [
      "1.6"
    ],
    "id": "me_data_room",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 3,
    "gold": 0,
    "subject": "Open the whole data room?",
    "from": "Dana Reed",
    "role": "Transactions associate",
    "body": "A prospective purchaser wants all client files for a first conflicts review. Even revealing one client’s identity would prejudice that client. There is no separate authority to disclose. Can we rely on the sale exception?",
    "choices": [
      {
        "grade": "correct",
        "text": "Withhold prejudicial details and limit any disclosure to permitted information after checking notice duties."
      },
      {
        "grade": "wrong",
        "text": "Upload everything after the bidder signs a confidentiality agreement.",
        "why": "A private agreement cannot expand the exception."
      },
      {
        "grade": "wrong",
        "text": "Disclose all names automatically because identity is a listed category.",
        "why": "The prejudice and privilege limits apply to listed categories too."
      }
    ],
    "explanation": "Maine permits limited disclosures subject to safeguards. Review the notice conditions in paragraph (c). The recipient must protect information even if the transaction falls through.",
    "rule": "M.R. Prof. Conduct 1.6(b)(6), 1.6(c) — Confidentiality Of Information",
    "ruleNumber": "1.6",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.17A",
        "path": [
          "c"
        ]
      }
    ],
    "ruleNumbers": [
      "1.17A"
    ],
    "id": "me_surcharge",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "The acquisition surcharge",
    "from": "Kit Voss",
    "role": "Billing partner",
    "body": "The purchaser plans to add ten percent to every existing bill solely to recover the cost of purchasing the practice. May we describe this as a permissible sale surcharge?",
    "choices": [
      {
        "grade": "correct",
        "text": "Remove the increase based on the sale."
      },
      {
        "grade": "wrong",
        "text": "Keep it if it is itemized separately.",
        "why": "Itemization does not change the reason for the increase."
      },
      {
        "grade": "wrong",
        "text": "Keep it for clients who remain silent during the transfer.",
        "why": "Presumed file-transfer consent does not authorize this increase."
      }
    ],
    "explanation": "Maine prohibits raising client fees because of the sale. Assess unrelated proposed changes separately under the applicable fee rules.",
    "rule": "M.R. Prof. Conduct 1.17A(c) — Sale Of Law Practice",
    "ruleNumber": "1.17A",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.17A",
        "path": [
          "b",
          "3"
        ]
      }
    ],
    "ruleNumbers": [
      "1.17A"
    ],
    "id": "me_publication",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "Names in the paper",
    "from": "Nora Dale",
    "role": "Office manager",
    "body": "The public notice gives the anticipated sale date and identifies the buyer. The draft also lists three clients whose matters will transfer. What edit is needed?",
    "choices": [
      {
        "grade": "correct",
        "text": "Remove the clients’ identities and keep the required sale details."
      },
      {
        "grade": "wrong",
        "text": "Publish the names to help former clients recognize the practice.",
        "why": "The public notice specifically excludes client identities."
      },
      {
        "grade": "wrong",
        "text": "Remove the purchaser’s name instead.",
        "why": "The buyer is one of the required identifying details."
      }
    ],
    "explanation": "Check both digital and paper newspaper publication, the counties in which the seller practices and the timing before file transfer. Public notice is separate from individual notice.",
    "rule": "M.R. Prof. Conduct 1.17A(b)(3) — Sale Of Law Practice",
    "ruleNumber": "1.17A",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "7.1",
        "path": []
      }
    ],
    "ruleNumbers": [
      "7.1"
    ],
    "id": "me_claim",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "Every case won",
    "from": "Ari Lane",
    "role": "Web editor",
    "body": "The new homepage says the incoming lawyer won every case last year. The lawyer’s own records show several losses. Can the statement run if a disclaimer says outcomes vary?",
    "choices": [
      {
        "grade": "correct",
        "text": "Remove or accurately correct the false claim before publication."
      },
      {
        "grade": "wrong",
        "text": "Keep it because the disclaimer deals with future results.",
        "why": "That leaves a false statement of past fact."
      },
      {
        "grade": "wrong",
        "text": "Publish it as a headline with no supporting figures.",
        "why": "Headlines also communicate claims about professional services."
      }
    ],
    "explanation": "Maine bars false or misleading statements about the lawyer or services. A general caveat cannot make a known factual misstatement true.",
    "rule": "M.R. Prof. Conduct 7.1 — Communications Concerning A Lawyer’s Services",
    "ruleNumber": "7.1",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.17A",
        "path": [
          "b",
          "1",
          "C"
        ]
      }
    ],
    "ruleNumbers": [
      "1.17A"
    ],
    "id": "me_silent",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "The silent client",
    "from": "Ellis North",
    "role": "Retiring partner",
    "body": "We mailed a complete notice 96 days ago. Delivery was confirmed only 75 days ago. The client has taken no action. Can we already presume consent under the notice provision?",
    "choices": [
      {
        "grade": "correct",
        "text": "No. Measure the ninety days from receipt."
      },
      {
        "grade": "wrong",
        "text": "Yes. Use the day the notice left our office.",
        "why": "The mailing date starts no such presumption."
      },
      {
        "grade": "wrong",
        "text": "Yes. Use the date the purchase contract was signed.",
        "why": "The deal date is not receipt by the client."
      }
    ],
    "explanation": "The filing team must track actual receipt, intervening action and objections. The separate public notice timetable does not shorten the client’s period.",
    "rule": "M.R. Prof. Conduct 1.17A(b)(1)(C) — Sale Of Law Practice",
    "ruleNumber": "1.17A",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.17A",
        "path": [
          "b",
          "1"
        ]
      }
    ],
    "ruleNumbers": [
      "1.17A"
    ],
    "id": "me_former",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "An old file in the sale",
    "from": "Nora Dale",
    "role": "Office manager",
    "body": "The seller’s draft mailing list includes current clients only. A former client’s stored original documents will be affected by the sale. Who belongs on the required written-notice list?",
    "choices": [
      {
        "grade": "correct",
        "text": "Affected current and former clients and the Board of Overseers of the Bar."
      },
      {
        "grade": "wrong",
        "text": "Only clients with a positive trust balance.",
        "why": "Effects of the sale extend beyond money in trust."
      },
      {
        "grade": "wrong",
        "text": "Just the buyer and every current client.",
        "why": "This omits both affected former clients and the Board."
      }
    ],
    "explanation": "Maine uses the effect of the sale to determine which current and former clients need written notice. Review archived obligations as well as active files.",
    "rule": "M.R. Prof. Conduct 1.17A(b)(1) — Sale Of Law Practice",
    "ruleNumber": "1.17A",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.16",
        "path": [
          "d"
        ]
      }
    ],
    "ruleNumbers": [
      "1.16"
    ],
    "id": "me_move",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "The client picks someone else",
    "from": "June Quill",
    "role": "Trial partner",
    "body": "A client declines the purchaser and hires another lawyer. A response deadline falls during the handoff. We are ending the engagement. What should we prioritize?",
    "choices": [
      {
        "grade": "correct",
        "text": "Flag the deadline and coordinate timely access to the necessary materials."
      },
      {
        "grade": "wrong",
        "text": "Wait for the sale to close before mentioning the deadline.",
        "why": "Avoidable delay could prejudice the client."
      },
      {
        "grade": "wrong",
        "text": "Send only the final bill and leave discovery of deadlines to successor counsel.",
        "why": "A bill does not discharge the duty to protect the client."
      }
    ],
    "explanation": "Take reasonably practicable protective steps at termination. Consider notice, time for a new lawyer, refunds and the information and data duties under Rule 1.15(f).",
    "rule": "M.R. Prof. Conduct 1.16(d) — Declining Or Terminating Representation",
    "ruleNumber": "1.16",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "5.3",
        "path": [
          "b"
        ]
      },
      {
        "number": "1.6",
        "path": [
          "a"
        ]
      }
    ],
    "ruleNumbers": [
      "5.3",
      "1.6"
    ],
    "id": "me_assistant",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "A forwarding rule left on",
    "from": "Dana Reed",
    "role": "Supervising lawyer",
    "body": "My assistant plans to forward all incoming mail to the former owner after her departure. That includes protected confidences she is no longer authorized to receive. What should I do before the switch?",
    "choices": [
      {
        "grade": "correct",
        "text": "Stop the forwarding rule and verify the new routing with the assistant."
      },
      {
        "grade": "wrong",
        "text": "Leave it enabled because the former owner knows the clients.",
        "why": "Familiarity does not create continuing authorization."
      },
      {
        "grade": "wrong",
        "text": "Delegate the decision entirely to the assistant.",
        "why": "The direct supervisor retains a responsibility to provide oversight."
      }
    ],
    "explanation": "Make reasonable efforts to align the assistant’s conduct with the lawyer’s duties. Verify recipients and preserve confidentiality through the transition.",
    "rule": "M.R. Prof. Conduct 5.3(b), 1.6(a)",
    "ruleNumber": "5.3",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "5.4",
        "path": [
          "d",
          "3"
        ]
      }
    ],
    "ruleNumbers": [
      "5.4"
    ],
    "id": "me_control",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "The lender wants a veto",
    "from": "Kit Voss",
    "role": "Finance partner",
    "body": "The purchasing practice is a for-profit professional corporation. An outside nonlawyer lender demands a contractual right to veto legal strategy. The lender owns no shares. Can we grant that right?",
    "choices": [
      {
        "grade": "correct",
        "text": "Remove the right to direct professional judgment."
      },
      {
        "grade": "wrong",
        "text": "Agree because the lender owns no equity.",
        "why": "Control over professional judgment is a separate restriction."
      },
      {
        "grade": "wrong",
        "text": "Agree if the lender promises never to exercise it.",
        "why": "The contractual right itself creates the problem."
      }
    ],
    "explanation": "Maine addresses a nonlawyer’s right to control professional judgment in this practice structure. Financial oversight and legal strategy are different matters.",
    "rule": "M.R. Prof. Conduct 5.4(d)(3) — Professional Independence Of A Lawyer",
    "ruleNumber": "5.4",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.9",
        "path": [
          "a"
        ]
      },
      {
        "number": "1.9",
        "path": [
          "d"
        ]
      }
    ],
    "ruleNumbers": [
      "1.9"
    ],
    "id": "me_related",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 3,
    "gold": 0,
    "subject": "The harbor easement again",
    "from": "June Quill",
    "role": "Trial partner",
    "body": "The buyer represented the seller of a harbor easement in the original transaction. A new client wants the same lawyer to attack that very transaction against the former client. Interests are materially adverse and the former client refuses consent. Can the lawyer proceed?",
    "choices": [
      {
        "grade": "correct",
        "text": "Decline the adverse engagement on these facts."
      },
      {
        "grade": "wrong",
        "text": "Proceed because the first file closed years ago.",
        "why": "Closure does not erase former-client duties."
      },
      {
        "grade": "wrong",
        "text": "Proceed unless the former client identifies a specific secret.",
        "why": "The same transaction itself establishes the relationship between matters here."
      }
    ],
    "explanation": "Maine’s definition includes the same transaction or legal dispute. The required former-client informed consent confirmed in writing is absent.",
    "rule": "M.R. Prof. Conduct 1.9(a), 1.9(d) — Duties To Former Clients",
    "ruleNumber": "1.9",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.15",
        "path": [
          "f"
        ]
      },
      {
        "number": "1.16",
        "path": [
          "d"
        ]
      }
    ],
    "ruleNumbers": [
      "1.15",
      "1.16"
    ],
    "id": "me_originals",
    "jurisdiction": "Maine",
    "sourceType": "maine-style",
    "difficulty": 3,
    "gold": 0,
    "subject": "One signed original",
    "from": "Nora Dale",
    "role": "Office manager",
    "body": "The matter ended nine years ago. The client’s original signed instrument still has intrinsic value in that specific form. It was never returned and there is no different agreement or court order. Does a scan alone justify destroying it?",
    "choices": [
      {
        "grade": "correct",
        "text": "Keep safeguarding the valuable original or arrange a proper return."
      },
      {
        "grade": "wrong",
        "text": "Destroy it because eight years have elapsed.",
        "why": "The ordinary minimum period does not resolve this exception."
      },
      {
        "grade": "wrong",
        "text": "Destroy it whenever the scan is legible.",
        "why": "A scan does not replace the value of this particular original."
      }
    ],
    "explanation": "Maine treats records with intrinsic value in their particular form separately while they remain consequential. Confirm other retention duties and use confidential disposal procedures when appropriate.",
    "rule": "M.R. Prof. Conduct 1.15(f), 1.16(d)",
    "ruleNumber": "1.15",
    "shelfId": "maine",
    "sourceUrl": "https://www.courts.maine.gov/rules/text/mr_prof_conduct_only_2023-09-28.pdf",
    "officialSourceLabel": "Maine Judicial Branch",
    "localSourceFile": "content/questions/us/me.md",
    "sourceLabel": "Maine questions and answer key",
    "sourceNote": "Amendments through September 28, 2023. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "6.5",
        "path": [
          "a"
        ]
      }
    ],
    "ruleNumbers": [
      "6.5"
    ],
    "id": "hi_saturday",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "One Saturday only",
    "from": "Kai Lake",
    "role": "Clinic director",
    "body": "A nonprofit sponsors a one-day legal help desk. A lawyer gives brief advice about a form. Neither the visitor nor the lawyer expects continuing representation in this matter. What places this session within the special clinic rule?",
    "choices": [
      {
        "grade": "correct",
        "text": "The qualifying sponsor, short service and shared understanding that it ends here."
      },
      {
        "grade": "wrong",
        "text": "The fact that the consultation takes place on Saturday.",
        "why": "The day of the week does not determine coverage."
      },
      {
        "grade": "wrong",
        "text": "The absence of any written fee agreement by itself.",
        "why": "That tells us little about sponsorship or the expected duration."
      }
    ],
    "explanation": "Hawaiʻi provides limited conflict rules for defined short-term services under a nonprofit or court program. The arrangement does not waive other ethical obligations.",
    "rule": "HRPC 6.5(a) — Nonprofit And Court-Annexed Limited Legal Services Programs",
    "ruleNumber": "6.5",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "4.3",
        "path": [
          "b"
        ]
      }
    ],
    "ruleNumbers": [
      "4.3"
    ],
    "id": "hi_visitor",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "The visitor across the table",
    "from": "Iris Bell",
    "role": "Volunteer lawyer",
    "body": "I represent a tenant. The unrepresented landlord asks me whether accepting the tenant’s demand would be good for him. Their interests are directly opposed. What advice can I give him?",
    "choices": [
      {
        "grade": "correct",
        "text": "Suggest that he obtain his own counsel."
      },
      {
        "grade": "wrong",
        "text": "Recommend acceptance after disclosing that I represent the tenant.",
        "why": "Identifying the client does not authorize adverse legal advice."
      },
      {
        "grade": "wrong",
        "text": "Offer to evaluate the demand informally for him.",
        "why": "An informal evaluation can still be legal advice."
      }
    ],
    "explanation": "Hawaiʻi permits advice to secure counsel in this setting. Correct misunderstandings about the lawyer’s role and avoid advising the adverse visitor about his interests.",
    "rule": "HRPC 4.3(b) — Dealing With Unrepresented Person",
    "ruleNumber": "4.3",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "4.4",
        "path": [
          "b",
          "1"
        ]
      },
      {
        "number": "4.4",
        "path": [
          "b",
          "2"
        ]
      },
      {
        "number": "4.4",
        "path": [
          "b",
          "3"
        ]
      }
    ],
    "ruleNumbers": [
      "4.4"
    ],
    "id": "hi_attachment",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "Friday’s attachment",
    "from": "Mia Vale",
    "role": "Litigation associate",
    "body": "At 4:55 opposing counsel emailed the agreed schedule with an extra PDF. The first line makes clear it is confidential advice to their client, attached by mistake. The partner wants a team copy. What now?",
    "choices": [
      {
        "grade": "correct",
        "text": "Stop reading, restrict circulation, promptly notify sending counsel and seek agreement on disposition."
      },
      {
        "grade": "wrong",
        "text": "Forward to the entire clinic with a confidentiality label.",
        "why": "A general internal circulation is outside the narrow consultation exception."
      },
      {
        "grade": "wrong",
        "text": "Notify counsel and use it immediately if no reply arrives.",
        "why": "Silence does not resolve disposition."
      }
    ],
    "explanation": "Hawaiʻi limits reading and dissemination. Narrow consultation about compliance is allowed. Without agreement, refrain from use until a court definitively resolves disposition. No privilege ruling is assumed.",
    "rule": "HRPC 4.4(b)(1), 4.4(b)(2), 4.4(b)(3) — Respect For Rights Of Third Persons",
    "ruleNumber": "4.4",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "6.5",
        "path": [
          "a",
          "1"
        ]
      },
      {
        "number": "1.7",
        "path": [
          "a"
        ]
      }
    ],
    "ruleNumbers": [
      "6.5",
      "1.7"
    ],
    "id": "hi_known",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "A familiar name at intake",
    "from": "Kai Lake",
    "role": "Clinic director",
    "body": "At a qualifying short-term clinic, a volunteer knows that the new advice would directly oppose another current client. Does the brief appointment itself let her ignore that conflict?",
    "choices": [
      {
        "grade": "correct",
        "text": "Apply the current-client conflict rule before advising."
      },
      {
        "grade": "wrong",
        "text": "Ignore it because the program is nonprofit.",
        "why": "Actual knowledge triggers the conflict inquiry."
      },
      {
        "grade": "wrong",
        "text": "Ignore it because the visitor will not pay.",
        "why": "Free service does not negate a known conflict."
      }
    ],
    "explanation": "The special clinic rule limits when certain conflict provisions apply. Once the lawyer knows of this conflict, address it under Rule 1.7, including whether any consent route is available.",
    "rule": "HRPC 6.5(a)(1), 1.7(a)",
    "ruleNumber": "6.5",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "6.5",
        "path": [
          "a"
        ]
      },
      {
        "number": "1.10",
        "path": [
          "a"
        ]
      }
    ],
    "ruleNumbers": [
      "6.5",
      "1.10"
    ],
    "id": "hi_followup",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 3,
    "gold": 0,
    "subject": "Can you take this through trial?",
    "from": "Iris Bell",
    "role": "Volunteer lawyer",
    "body": "Both sides originally expected one consultation at a qualifying clinic. A visitor now asks me to act through trial. Can I rely only on the clinic’s limited conflict inquiry before promising ongoing representation?",
    "choices": [
      {
        "grade": "correct",
        "text": "Run the ordinary conflict review, including firm conflicts, before accepting."
      },
      {
        "grade": "wrong",
        "text": "Carry the clinic exception into trial because that is where we met.",
        "why": "Continuing representation changes the premise for the exception."
      },
      {
        "grade": "wrong",
        "text": "Review only conflicts I remember personally.",
        "why": "Ordinary firm conflict rules may apply to the ongoing engagement."
      }
    ],
    "explanation": "Reassess the new engagement under the ordinary current-client, former-client and imputation provisions. The brief encounter and the requested trial engagement have different scopes.",
    "rule": "HRPC 6.5(a), 1.10(a)",
    "ruleNumber": "6.5",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.2",
        "path": [
          "c"
        ]
      }
    ],
    "ruleNumbers": [
      "1.2"
    ],
    "id": "hi_form",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "Only the form",
    "from": "Kai Lake",
    "role": "Clinic director",
    "body": "A visitor thinks we will appear at next week’s hearing. We propose to help only with a form. What do we need for that limit?",
    "choices": [
      {
        "grade": "correct",
        "text": "A reasonable limit and the client’s consent after consultation."
      },
      {
        "grade": "wrong",
        "text": "Just a notice taped to the desk.",
        "why": "The lawyer knows this client misunderstands the offered scope."
      },
      {
        "grade": "wrong",
        "text": "No discussion because the help is free.",
        "why": "The rule does not exempt free work."
      }
    ],
    "explanation": "Explain the excluded appearance and practical consequences. Decide whether the scope is reasonable in this visitor’s circumstances.",
    "rule": "HRPC 1.2(c) — Scope Of Representation And Allocation Of Authority Between Client And Lawyer",
    "ruleNumber": "1.2",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.4",
        "path": [
          "b"
        ]
      }
    ],
    "ruleNumbers": [
      "1.4"
    ],
    "id": "hi_language",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "A nod at reception",
    "from": "Nia Hale",
    "role": "Clinic fellow",
    "body": "The client nods but says she cannot follow either option we described. We can arrange language assistance. What is the objective before asking her to decide?",
    "choices": [
      {
        "grade": "correct",
        "text": "Explain the options sufficiently for an informed decision."
      },
      {
        "grade": "wrong",
        "text": "Record the nod as the decision.",
        "why": "We know she has not understood the choices."
      },
      {
        "grade": "wrong",
        "text": "Choose the faster option without further discussion.",
        "why": "Convenience cannot substitute for a meaningful explanation."
      }
    ],
    "explanation": "Tailor the explanation to what the client needs to decide. Appropriate language assistance may help. Protect the client’s information when arranging it.",
    "rule": "HRPC 1.4(b) — Communication",
    "ruleNumber": "1.4",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.6",
        "path": [
          "a"
        ]
      }
    ],
    "ruleNumbers": [
      "1.6"
    ],
    "id": "hi_news",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 1,
    "gold": 0,
    "subject": "A photo for the newsletter",
    "from": "Ari Lane",
    "role": "Communications coordinator",
    "body": "A newsletter caption would reveal a clinic client’s confidential housing matter. Publicity serves no representation purpose. The client has not consented and no exception applies. Can we publish?",
    "choices": [
      {
        "grade": "correct",
        "text": "Hold the identifying caption unless proper authorization is obtained."
      },
      {
        "grade": "wrong",
        "text": "Publish because the clinic is free.",
        "why": "Free services still involve client confidences."
      },
      {
        "grade": "wrong",
        "text": "Publish because the funder likes success stories.",
        "why": "A funder’s preference supplies no authority to disclose."
      }
    ],
    "explanation": "Keep confidential information protected. Any proposed publicity needs its own analysis, including the possibility of identification from the image alone.",
    "rule": "HRPC 1.6(a) — Confidentiality Of Information",
    "ruleNumber": "1.6",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.7",
        "path": [
          "c"
        ]
      }
    ],
    "ruleNumbers": [
      "1.7"
    ],
    "id": "hi_roommates",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "Two tenants, one lawyer",
    "from": "Iris Bell",
    "role": "Volunteer lawyer",
    "body": "Two roommates want joint advice on a lease. We are considering a common representation. Our explanation covered the possible savings only. What else belongs in the consultation?",
    "choices": [
      {
        "grade": "correct",
        "text": "Discuss the implications, including disadvantages and risks for both clients."
      },
      {
        "grade": "wrong",
        "text": "Defer all discussion of risks until they disagree.",
        "why": "The consultation matters when common representation is under consideration."
      },
      {
        "grade": "wrong",
        "text": "Ask the roommate who called to consent for both.",
        "why": "One person’s preference cannot replace analysis for each client."
      }
    ],
    "explanation": "Hawaiʻi expressly calls for an explanation of advantages and risks. Separately decide whether the joint representation is permissible and obtain any required consents.",
    "rule": "HRPC 1.7(c) — Conflict Of Interest: General Rule",
    "ruleNumber": "1.7",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.8",
        "path": [
          "f"
        ]
      },
      {
        "number": "1.6",
        "path": [
          "a"
        ]
      }
    ],
    "ruleNumbers": [
      "1.8",
      "1.6"
    ],
    "id": "hi_sponsor",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "The sponsor’s dashboard",
    "from": "Kai Lake",
    "role": "Clinic director",
    "body": "A sponsor offers to pay for individual matters only if it can direct strategy and receive confidential named updates. Clients have agreed to third-party payment alone. What should we do?",
    "choices": [
      {
        "grade": "correct",
        "text": "Reject those conditions and protect both independent judgment and confidentiality."
      },
      {
        "grade": "wrong",
        "text": "Share the dashboard because clients agreed to funding.",
        "why": "Payment consent does not itself authorize disclosure."
      },
      {
        "grade": "wrong",
        "text": "Omit names but accept the sponsor’s control.",
        "why": "Interference with professional judgment is independently a problem."
      }
    ],
    "explanation": "Consider client consent after consultation, independence, the relationship and protection of information before accepting payment from someone else.",
    "rule": "HRPC 1.8(f), 1.6(a)",
    "ruleNumber": "1.8",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "6.5",
        "path": [
          "a",
          "2"
        ]
      },
      {
        "number": "1.10",
        "path": [
          "a"
        ]
      }
    ],
    "ruleNumbers": [
      "6.5",
      "1.10"
    ],
    "id": "hi_partner",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "A partner on the other side",
    "from": "Nia Hale",
    "role": "Clinic fellow",
    "body": "In a qualifying clinic consultation I know my firm partner is disqualified under Rule 1.9(a) from this very matter. Which firm-level provision needs attention?",
    "choices": [
      {
        "grade": "correct",
        "text": "Examine imputation under Rule 1.10."
      },
      {
        "grade": "wrong",
        "text": "Ignore firm conflicts in every short appointment.",
        "why": "The clinic rule expressly addresses this knowledge."
      },
      {
        "grade": "wrong",
        "text": "Check only whether the partner came to the clinic.",
        "why": "Physical attendance is not the condition."
      }
    ],
    "explanation": "A volunteer’s actual knowledge of an associated lawyer’s relevant disqualification brings the imputation rule into play. Check the ordinary rule and any applicable exceptions.",
    "rule": "HRPC 6.5(a)(2), 1.10(a)",
    "ruleNumber": "6.5",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "5.3",
        "path": [
          "b"
        ]
      },
      {
        "number": "1.6",
        "path": [
          "a"
        ]
      }
    ],
    "ruleNumbers": [
      "5.3",
      "1.6"
    ],
    "id": "hi_translation",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "Interpreter on a group chat",
    "from": "Iris Bell",
    "role": "Volunteer lawyer",
    "body": "A nonlawyer assistant I directly supervise plans to post confidential client messages to a public translation group. No one has authorized that. What should I do?",
    "choices": [
      {
        "grade": "correct",
        "text": "Stop the post and arrange a suitable confidential process with clear instructions."
      },
      {
        "grade": "wrong",
        "text": "Approve it if the group promises fast replies.",
        "why": "Speed supplies no confidentiality protection."
      },
      {
        "grade": "wrong",
        "text": "Treat all translation choices as outside my responsibility.",
        "why": "Supervision still applies to the assistant’s work."
      }
    ],
    "explanation": "The supervisor must make reasonable efforts to keep the assistant’s conduct compatible with professional obligations. Check permissions and recipients before sharing any information.",
    "rule": "HRPC 5.3(b), 1.6(a)",
    "ruleNumber": "5.3",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.2",
        "path": [
          "e"
        ]
      },
      {
        "number": "1.4",
        "path": [
          "a",
          "5"
        ]
      }
    ],
    "ruleNumbers": [
      "1.2",
      "1.4"
    ],
    "id": "hi_deadline",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 2,
    "gold": 0,
    "subject": "The form is due tomorrow",
    "from": "Nia Hale",
    "role": "Clinic fellow",
    "body": "The visitor expects me to put a false earlier signing date on a declaration. The forum forbids that. I know the visitor is counting on it. What needs to happen now?",
    "choices": [
      {
        "grade": "correct",
        "text": "Explain that limit promptly and discuss lawful alternatives."
      },
      {
        "grade": "wrong",
        "text": "Quietly leave the date blank without addressing the expectation.",
        "why": "The known expectation calls for consultation."
      },
      {
        "grade": "wrong",
        "text": "Wait until after the deadline to mention the restriction.",
        "why": "That delays a needed discussion while the visitor could act."
      }
    ],
    "explanation": "Discuss the relevant limits on assistance when the client expects forbidden conduct. A deadline does not remove that communication duty.",
    "rule": "HRPC 1.2(e), 1.4(a)(5)",
    "ruleNumber": "1.2",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.18",
        "path": [
          "c"
        ]
      },
      {
        "number": "1.18",
        "path": [
          "d",
          "2",
          "ii"
        ]
      }
    ],
    "ruleNumbers": [
      "1.18"
    ],
    "id": "hi_initial_call",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 3,
    "gold": 0,
    "subject": "The other side called first",
    "from": "Kai Lake",
    "role": "Clinic director",
    "body": "Outside the clinic, a firm lawyer learned significantly harmful information from a prospective client. The firm now wants the adverse side in that matter. Intake was properly limited, the lawyer timely screened and excluded from the fee. Without dual consent, what additional screening-route step remains?",
    "choices": [
      {
        "grade": "correct",
        "text": "Give the prospective client prompt written notice."
      },
      {
        "grade": "wrong",
        "text": "Notify only the new client.",
        "why": "The prospective client is the designated recipient."
      },
      {
        "grade": "wrong",
        "text": "Skip notice because we did not earn a consultation fee.",
        "why": "The screening route has a notice condition independent of billing."
      }
    ],
    "explanation": "The Hawaiʻi prospective-client rule addresses the information obtained and the subsequent representation. Its screening route includes limits at intake, prompt safeguards, fee separation and written notice.",
    "rule": "HRPC 1.18(c), 1.18(d)(2)(ii) — Duties to Prospective Clients",
    "ruleNumber": "1.18",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "studyOnly": true,
    "citations": [
      {
        "number": "1.5",
        "path": [
          "f",
          "1"
        ]
      }
    ],
    "ruleNumbers": [
      "1.5"
    ],
    "id": "hi_co_counsel",
    "jurisdiction": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "difficulty": 3,
    "gold": 0,
    "subject": "Two firms after the clinic",
    "from": "Iris Bell",
    "role": "Volunteer lawyer",
    "body": "In a later fee-paying engagement two separate firms propose a reasonable fee split proportionate to their work. The client knows both firms and does not object, but neither firm will assume joint responsibility. Is proportionality enough?",
    "choices": [
      {
        "grade": "correct",
        "text": "No. Check the written agreement with the client and joint responsibility too."
      },
      {
        "grade": "wrong",
        "text": "Yes. Proportional work alone supplies an alternative route.",
        "why": "This Hawaiʻi provision combines the conditions."
      },
      {
        "grade": "wrong",
        "text": "Yes. A reasonable total replaces responsibility for the representation.",
        "why": "Reasonableness is an additional condition."
      }
    ],
    "explanation": "Under the cited edition both proportional services and each lawyer’s joint responsibility by written agreement with the client matter. Also check client awareness, lack of objection and total reasonableness.",
    "rule": "HRPC 1.5(f)(1) — Fees",
    "ruleNumber": "1.5",
    "shelfId": "hawaii",
    "sourceUrl": "https://www.courts.state.hi.us/wp-content/uploads/2024/09/hrpcond_ada.pdf",
    "officialSourceLabel": "Hawaiʻi State Judiciary",
    "localSourceFile": "content/questions/us/hi.md",
    "sourceLabel": "Hawaiʻi questions and answer key",
    "sourceNote": "Exhibit A with amendment notes through January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  ...offices,
];
