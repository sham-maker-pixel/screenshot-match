# Project memory

## Product intent & audience

- Educational app with Tamil ("Tanglish" — Tamil written in Latin script) spoken explanations, aimed at Tamil-speaking users who read Tanglish.
- Site is being deployed to a final public address; owner needs Google Search Console site ownership verification.

## Brand personality & voice

- Friendly, plain-language explanations; code-switching between English and Tamil mirrors how the audience naturally speaks.

## Visual design & UX direction

- Existing background, layout, and design are considered settled; user expects visual changes only when explicitly requested — avoid touching design during functional fixes.

## Decisions, constraints & rationale

- Google site verification handled via HTML file `googlebb2533f44f257f1a.html` placed in public files (Vite `public/`), confirmed present in build output.
- Voice/TTS decisions:
  - Prefer a `ta-IN` (Tamil) voice for narrating Tanglish text; fall back to an Indian English voice if no Tamil voice is installed.
  - Convert Tanglish (Latin-script Tamil) to Tamil script word-by-word for narration only, keeping common English function words ("the", "is") in Latin script so the voice reads natural spoken Tamil.
  - Use slightly slower speech rate for mixed-language content for comprehension.
- Case-sensitivity bug in voice filtering was fixed; test expectation corrected. Test suite: 14 passing tests; build must succeed after changes.

## Open questions & assumptions

- Assumes the deployment URL will match the address registered with Google Search Console (verification file must be served at site root).
- Assumes target users have Tamil TTS voices available (Chrome/Android e.g. Google Tamil); fallback behavior otherwise.
- Exact app subject/domain beyond "Tanglish explanations" not yet established in memory.