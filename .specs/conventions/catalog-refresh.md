# LiveSpec AST catalog source refresh

Handy resolves repository catalogs before the bundled defaults. The local Rust, Swift and Kotlin catalogs retain the pinned LiveSpec detector patterns and carry the SHA-256 fingerprints of the current AI-RESSOURCES sources. Their pass and fail fixtures are copied from the pinned runtime and retain the [LiveSpec MIT license](ast-fixtures/livespec-license.txt). The TypeScript catalog still comes from the runtime. The [gate configuration](../conventions-gates.yaml) excludes Cargo output under the gitignored `src-tauri/target/`, alongside the existing generated build directories.

Run `livespec conventions verify --feature repo --json` from the repository root to verify the gate. Read the [fixture test](../../tests/test_conventions_ast_multilang.py) for the detector checks. To run it in the LiveSpec Python environment, set `PYTHONPATH` to the installed runtime returned by `livespec runtime status` and use `python -m pytest tests/test_conventions_ast_multilang.py`.

Remove the local catalog copies and fixture test together after upgrading Handy to a runtime whose bundled catalogs match the current convention sources.
