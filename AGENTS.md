# TNK3 release issue triage

- Give each issue one `Status : …` label. Use `Status : Needs Triage` for new reports, `Status : Needs Info` when blocked on reporter details, `Status : Planned` for accepted work, and `Status : Active` while investigating, implementing or testing.
- Use `Status : Resolved Next Patch` for fixes awaiting release. Keep the issue open and comment with the target TNK3 version and a short description of the fix.
- Check the release notes and packaged changes before closing issues for a TNK3 update. Close shipped fixes as **Completed**, replace the previous status with `Status : Completed`, and leave one short comment naming the first TNK3 version with the fix and what changed.
- Preserve the specific closure outcome for duplicates, invalid or unreproducible reports, upstream issues, and issues closed as not planned. When backfilling comments, use the actual fix version and avoid duplicate resolution notes.
- Use the most relevant `Type : …` label. Add `Priority : …` and `Mod : …` labels when they help triage. Reuse the repository’s existing labels and spelling.
