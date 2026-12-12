# U.S. rule collections

These are local snapshots for study. Check the publisher for later amendments.
The entry count includes any reserved headings. See the [source inventory](sources.json)
for the retrieval dates and file digests recorded for each collection.

| Collection | Publisher | Edition | Entries | Coverage notes |
| --- | --- | --- | ---: | --- |
| [Nevada](nv.md) | [Nevada Legislature](https://www.leg.state.nv.us/courtrules/rpc.html) | Amendments through October 31, 2025 | 66 | Later orders include changes to Rule 5.5. Check the court’s amendments before relying on this snapshot. |
| [Texas](tx.md) | [Supreme Court of Texas](https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf) | Effective March 7, 2025 | 56 | Use Texas numbering. Several rules changed numbers in 2024. |
| [Illinois](il.md) | [Illinois Supreme Court](https://www.illinoiscourts.gov/rules/supreme-court-rules/) | Article VIII compilation dated November 19, 2026 | 59 | Includes the separate trust account provisions in 1.15A–C. |
| [Minnesota](mn.md) | [Minnesota Revisor of Statutes](https://www.revisor.mn.gov/court_rules/rule/prcond-toh/) | Amendments effective through July 1, 2026 | 59 | Consult Appendix 1 at the publisher for trust account records. |
| [Ohio](oh.md) | [Supreme Court of Ohio](https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf) | Amended effective January 1, 2026 | 60 | Comparison notes are available in the court publication. |
| [Washington](wa.md) | [Washington Courts](https://www.courts.wa.gov/court_rules/?fa=court_rules.list&group=ga&set=RPC) | Collected September 27, 2026 with amendment notes through September 1, 2025 | 64 | Check later court orders. The publisher also provides the Rule 3.6 appendix. |

## How the extracts were prepared

The source review on December 11–12, 2026 covered publisher identification,
edition labels, rule numbering and selected provisions. Each rule in the six
Markdown books links to the publisher. Each new question identifies the rule
and, when applicable, its subsection. The books are educational snapshots.
The answer keys await independent practitioner review.

- Nevada uses a December 2026 archived copy of the Legislature’s HTML. The exact capture day is uncertain. The book retains source notes and labeled comments present in the extract. Consult the [Nevada Supreme Court amendment list](https://nvcourts.gov/supreme/rules/amendments/supreme_court_rules) for later orders.
- The five other books use public court rule text from the [Ethics Check Skill Creator reference files](https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/tree/ef8fad0468770588c89f1f0e60f0db4c9bbf1aa6/example-skills). Each input is the state's `references/rpc.md`. The SHA-256 value in `sourceDigest` identifies that input or the Nevada HTML before extraction. Retrieval dates describe those inputs. No example checklists, legal advice or bar opinion collections are bundled with these books.
- The extraction normalized headings, spacing and line breaks. It omitted separate commentary sections, comparison notes, preambles and appendices in the five court extracts. Check the original when punctuation, layout or a cross-reference matters. PDF extraction can join or split words.
- Texas Rules 3.01 and 5.07 had no separate Markdown headings in the input. Both are indexed here, including the blank slot. Ohio Rule 2.2 is a reserved entry from the court's contents page. Reserved headings count toward a book's size and cannot support a new question.

## Checking a revision

Compare the linked publication with subsequent orders and effective dates.
For Texas, use the [rules and standards directory](https://www.txcourts.gov/rules-forms/rules-standards/).
For Illinois, compare [Article VIII](https://ilcourtsaudio.blob.core.windows.net/antilles-resources/resources/7ae8a196-2a43-4484-9666-43098da60282/S_Ct_Rules_full.pdf)
with the [amendment archive](https://www.illinoiscourts.gov/rules-law/supreme-court-rules/amendment-archive/).
For Minnesota, compare the Revisor with the [July 2026 compilation](https://olpr.mncourts.gov/wp-content/uploads/2026/07/MN-Rules-of-Professional-Conduct-as-of-July-1-2026.pdf).
Use the [Ohio court rules](https://www.supremecourt.ohio.gov/laws-rules/ohio-rules-of-court/)
and [Washington orders](https://www.courts.wa.gov/court_rules/?fa=court_rules.ruleorderpage)
to check for changes. A later order can supersede a published compilation.

When a provision changes, update the extract and inventory, review each
affected case and its alternatives, then rebuild and test. The build checks
rule numbers and subsection markers. A reviewer must still assess the facts,
exceptions and explanations. No comprehensive amendment audit or independent
legal sign-off has been completed for these six packs.

The separate MPRE index uses LawScape's own study explanations and links to
[NCBE exam guidance](https://www.ncbex.org/exams/mpre/preparing-mpre).
It does not reproduce the ABA Model Rules or establish the law of any state.
