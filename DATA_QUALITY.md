# Data quality

Findings from the import and checks in `data/scripts/import-data-pack.py` and the scan run before the app was built.

## Structured tables

- Key integrity: farmer, loan, order, ledger, claim, and subsidy IDs were checked for broken references and orphan rows. None were found.
- Ledger: running balances were checked against amounts. No mismatches were found in the sampled accounts.
- Orders vs. ledger: the ledger records a debit for DAP order O90001 on 2026-11-26, while the order is still `placed`. The app reports this as-is and asks the farmer to check with the field officer. It does not guess which record is wrong.
- Stale price: `prices_latest.json` has a record flagged `stale_test`. The app shows a caveat when a price is more than two days old.
- Dataset prices differ from the reference answer for one question (see EVALUATION.md, Q047).

## Documents

- The 2026 drip circular, the KCC loan guide, and the cooperative and pest guides extracted with page markers.
- The 2025 drip circular is a scanned image with no text layer. It cannot be read without OCR, so the app states that the 2025 circular is superseded and does not quote its rates.
- The Hindi and Marathi PDFs extract as garbled text (encoding loss), so they are not used for answers. The English and structured sources cover the same rules.

## Feeds

- Weather files are keyed by lowercase district name. Days with no forecast return no answer rather than a guess.
- The import script copies the `weather/` subfolder, which an earlier version missed.

## Not verified

- Whether the MSP and procurement values match any official schedule. They are training values.
- Whether district-to-mandi mappings are complete for every commodity.
