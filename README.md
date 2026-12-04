# Handy

[![Discord](https://img.shields.io/badge/Discord-%235865F2.svg?style=for-the-badge&logo=discord&logoColor=white)](https://discord.com/invite/WVBeWsNXK4)

**A free, open source, and extensible speech-to-text application that works completely offline.**

Handy is a cross-platform desktop application that provides simple, privacy-focused speech transcription. Press a shortcut, speak, and have your words appear in any text field. This happens on your own computer without sending any information to the cloud.

## Why Handy?

Handy was created to fill the gap for a truly open source, extensible speech-to-text tool. As stated on [handy.computer](https://handy.computer):

- **Free**: Accessibility tooling belongs in everyone's hands, not behind a paywall
- **Open Source**: Together we can build further. Extend Handy for yourself and contribute to something bigger
- **Private**: Your voice stays on your computer. Get transcriptions without sending audio to the cloud
- **Simple**: One tool, one job. Transcribe what you say and put it into a text box

## How It Works

1. **Press** a configurable keyboard shortcut: hold it to record and release to stop, or tap it to toggle recording on and off (Hold-only and Toggle-only modes are also available)
2. **Speak** your words while the shortcut is active
3. **Release** and Handy processes your speech using Whisper
4. **Get** your transcribed text pasted directly into whatever app you're using

The process is entirely local:

- Silence is filtered using VAD (Voice Activity Detection) with Silero
- Transcription uses your choice of models:
  - **Whisper models** (Small/Medium/Turbo/Large) with GPU acceleration when available
  - **Parakeet V3** - CPU-optimized model with excellent performance and automatic language detection
- Works on Windows, macOS, and Linux

## Quick Start

### Installation

1. Download the latest release from the [releases page](https://github.com/cjpais/Handy/releases) or the [website](https://handy.computer)
   - **macOS**: Also available via [Homebrew cask](https://formulae.brew.sh/cask/handy): `brew install --cask handy`
   - **Windows**: Also available via [winget](https://github.com/microsoft/winget-pkgs): `winget install cjpais.Handy` \
     **Note:** The Homebrew cask and winget package are not maintained by the Handy developers.
   - **Debian/Ubuntu**: Install the downloaded `.deb` with APT so required dependencies are installed automatically:
     ```bash
     sudo apt install ./Handy_*.deb
     ```
     Do not use `dpkg -i` unless the dependencies are already installed. If you already used it, run `sudo apt --fix-broken install`.
2. Install the application
3. Launch Handy and grant necessary system permissions (microphone, accessibility)
4. Configure your preferred keyboard shortcuts in Settings
5. Start transcribing!

### Development Setup

For detailed build instructions including platform-specific requirements, see [BUILD.md](BUILD.md).

## Sponsors

<div align="center">
  We're grateful for the support of our sponsors who help make Handy possible:
  <br><br>
  <a href="https://wordcab.com">
    <img src="sponsor-images/wordcab.png" alt="Wordcab" width="120" height="120">
  </a>
  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://github.com/epicenter-so/epicenter">
    <img src="sponsor-images/epicenter.png" alt="Epicenter" width="120" height="120">
  </a>
  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://boltai.com?utm_source=handy">
    <img src="sponsor-images/boltai.jpg" alt="Bolt AI" width="120" height="120">
  </a>
  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://cantydigital.com.au/">
    <img src="sponsor-images/cantydigital.png" alt="Canty Digital" width="120" height="120">
  </a>
</div>

## Integrations

<a href="https://www.raycast.com/mattiacolombomc/handy" title="Install Handy Raycast Extension"><img src="https://www.raycast.com/mattiacolombomc/handy/install_button@2x.png?v=1.1" height="64" style="height: 64px;" alt="Install handy Raycast Extension" /></a>

Control Handy from [Raycast](https://www.raycast.com) — start/stop recording, browse transcript history, manage dictionary, switch models and languages.

[Source](https://github.com/mattiacolombomc/raycast-handy) · by [@mattiacolombomc](https://github.com/mattiacolombomc)

### Debug Mode

Handy includes an advanced debug mode for development and troubleshooting. Access it by pressing:

- **macOS**: `Cmd+Shift+D`
- **Windows/Linux**: `Ctrl+Shift+D`

### CLI Parameters

Handy supports command-line flags for controlling a running instance and customizing startup behavior. These work on all platforms (macOS, Windows, Linux). Largely this is a beta feature.

**Remote control flags** (sent to an already-running instance via the single-instance plugin):

```bash
handy --toggle-transcription    # Toggle recording on/off
handy --toggle-post-process     # Toggle recording with post-processing on/off
handy --cancel                  # Cancel the current operation
```

**Startup flags:**

```bash
handy --start-hidden            # Start without showing the main window
handy --no-tray                 # Start without the system tray icon
handy --debug                   # Enable debug mode with verbose logging
handy --help                    # Show all available flags
```

Flags can be combined for autostart scenarios:

```bash
handy --start-hidden --no-tray
```

> **macOS tip:** When Handy is installed as an app bundle, invoke the binary directly:
>
> ```bash
> /Applications/Handy.app/Contents/MacOS/Handy --toggle-transcription
> ```

### Settings from the command line (`handy settings`)

`handy settings` reads and changes Handy's settings from a terminal or a script, with the same validation as the settings window. It never opens a window, a tray icon or a model, and it exits as soon as the operation is done.

```bash
handy settings get                         # all settings (API keys show only {"present": true|false})
handy settings get paste_method            # one value
handy settings keys                        # every key with its type, allowed values or range, and access
handy settings set paste_method direct     # change one setting
handy settings set paste_delay_ms 120 --expected-revision 7   # only if nobody changed the settings since revision 7
handy settings output get                  # the output settings (paste method, clipboard handling, auto submit, delays, typing tool...)
handy settings output set return_to_dictation_app false   # insert into the app in front at the end, as before
handy settings output set auto_submit true --dry-run          # validate and preview, write nothing
handy settings output set automatic_enter pin_only   # builds with destination return: never, always or pin_only (replaces auto_submit)
handy settings output set show_recovery_bubble_without_text_field false   # builds with destination return, macOS: insert even when no text field seems focused
handy settings output set paste_verification true   # experimental, smart paste only: check the field changed after Cmd+V (one retry, then the recovery bubble)
handy settings output set smart_capitalization false   # adapt the first letter to the text before the cursor (macOS; on for new installs)
handy settings output set smart_spacing false   # fit the spaces around a dictation to the text around the cursor (on for new installs; see "Smart spacing")
handy settings destination pin com.openai.chat       # builds with destination return: pin a running app (Handy must be running)
handy settings destination status --json             # the pinned app, or null; `unpin` clears it
handy settings destination favorite-add com.anthropic.claudefordesktop   # builds with destination return: star a running app in the badge menu
handy settings get destination_favorites --json      # the favorite apps, oldest first; `destination favorite-remove <id>` removes one
handy settings get destination_default_inputs --json # remembered fields and terminals per app; `destination default-input-remove <id>` or `default-input-clear` forgets them
handy settings shortcuts list              # the shortcuts of every action (or: list transcribe)
handy settings shortcuts add transcribe ctrl+option+d          # an alternative shortcut (Handy must be running)
handy settings shortcuts remove transcribe ctrl+option+d
handy settings shortcuts reset transcribe  # back to the single default shortcut
handy settings vocabulary list             # the vocabulary in order, with the terms not sent to recognition
handy settings vocabulary add "Claude Code"
handy settings vocabulary remove "claude code"   # first term equal ignoring case and spacing
handy settings vocabulary import terms.txt --mode merge --dry-run   # one term per line; `-` reads stdin
handy settings vocabulary export - > vocabulary.txt   # one term per line on stdout
handy settings vocabulary status --json    # does the selected model use it? (Handy must be running)
handy settings prompts list                # prompts with shortcuts, provider readiness and the default (Handy must be running)
handy settings prompts create --name "Formal email" --text 'Rewrite formally: ${output}'
handy settings prompts update ID --text -  # new text from stdin (also: --name; alias edit)
handy settings prompts set-default ID      # or: set-default none
handy settings prompts set-provider-override ID --provider custom --model llama3.2   # or: --clear
handy settings prompts delete ID           # also deletes its shortcuts (alias remove)
handy settings microphones list            # saved microphone order, availability and microphone in use (Handy must be running)
handy settings microphones set-priority "USB headset" "MacBook Pro Microphone"   # try these in order, then the system default
handy settings microphones set-priority    # no name: always the system default
handy settings --help                      # operations and the domains available in this build
```

- **Where the change goes.** If Handy is running, the command is sent to it over a private, current-user-only channel (no network listener) and the running app applies it at once: shortcuts, microphone, overlay and the settings window update without a restart. If Handy is not running, the command writes the settings file itself, under the same lock and validation. If an older Handy (without this channel) is running, the command refuses with `unavailable` rather than write behind its back.
- **Scripts and agents.** Add `--json` (before or after `settings`) to get exactly one JSON line on stdout: `{"ok":true,"revision":N,"data":…}` or `{"ok":false,"error":{"code":…,"message":…,"details":{…}}}`. Without `--json`, stdout shows readable values. Errors, warnings and hints always go to stderr.
- **Windows.** Handy is a windowed application: `handy settings` prints to the terminal it was started from and keeps redirections to a file or a pipe. An interactive cmd.exe or PowerShell prompt does not wait for a windowed application, so the prompt can come back before the output and without the exit code; to read the exit code, use `start /wait handy settings …` (cmd), `Start-Process -Wait -PassThru` (PowerShell) or the process API of your script language.
- **Revisions.** Every committed change, from any surface, increments the revision by one; a change that changes nothing and a read do not. Pass `--expected-revision N` to refuse a change when the settings moved on.
- **Shortcuts.** `handy settings shortcuts` lists, adds, removes and resets the shortcuts of an action with the checks of the settings window: the two dictation actions keep 1 to 4 shortcuts (`limit_exceeded` beyond four, `validation_failed` with `details.reason = "last_shortcut"` for the last one), the two keys used during a dictation (`retarget_to_active_app`, `skip_automatic_enter`) hold one modifier key or none (change one with `remove` then `add`; `reset` restores the default), the other actions keep their single shortcut, and a shortcut already used by any action is refused with `shortcut_conflict` naming `details.owning_action`. Write the shortcut in the syntax of the active keyboard implementation, as `list` shows it. `list` works without Handy. `add`, `remove` and `reset` need a running Handy, which registers the change with the system before saving it and applies it at once: without one they fail with `unavailable` (`details.reason = "instance_required"`), and while a dictation is in progress with `unavailable` (`details.reason = "shortcut_session_busy"`); nothing is changed in both cases. `--dry-run` previews a change anywhere but does not ask the system (`"registration_checked": false`). Replacing a shortcut is two changes: `add` the new one, then `remove` the old one (at four shortcuts, remove first).
- **Vocabulary.** `handy settings vocabulary` manages the terms the recognizer should know (names, products, jargon), the list the settings window also edits. A term has 1 to 100 characters, no line break and none of `<`, `>`, `"`; terms are unique ignoring case and spacing, and the list holds at most 5,000 terms (Whisper models receive only the terms that fit their prompt budget; `status` lists the others as not sent). A refused term or import line is `validation_failed` with one `details.items` entry per position (`index`, `code`: `term_empty`, `term_too_long`, `term_line_break`, `term_forbidden_character`, `term_duplicate`), the 5,001st term `limit_exceeded`; nothing is saved then. An import skips duplicate lines (the first spelling wins) and saves the whole input at once: `merge` appends the new terms, `replace` makes the input the whole list. Terms saved by an older Handy that break these rules stay as they are, flagged in `list` and not sent to recognition, until you remove them. `export` writes only to stdout. `status` reports the selected model, whether it uses the vocabulary during recognition (`used_during_recognition`, `no_term_sent`, `not_supported`, `not_used_streaming` or `unknown_until_model_loads`), the terms sent and the terms not sent; it describes the model the running Handy has loaded, so without a running Handy it fails with `unavailable` (exit 5). A model that declares a recognition-context mechanism whose budget this build does not document fails with `internal_error` (exit 1, `details.reason = "context_budget_unverified"`).
- **Approximate vocabulary correction.** When the model cannot use recognition context, exact vocabulary occurrences keep their recognized spelling and case. A nearby fuzzy correction cannot swallow them: with both terms configured, "CLI de Codex" stays unchanged while "cloud code" can still become "Claude Code". This applies to all terms, including names with several words or symbols. Explicit replacement rules still take priority.
- **Prompts.** `handy settings prompts` manages the AI post-processing prompts with the rules of the settings window: a name has 1 to 60 characters and is unique ignoring case, a text has 1 to 8000 characters and is not only spaces, and the library holds at most 50 prompts (`validation_failed` with `details.reason` such as `prompt_name_duplicate` or `prompt_text_empty`, `limit_exceeded` beyond 50). `create`, `update`, `delete`, `set-default` and `set-provider-override` work without Handy and return the prompt (with its `id`) and the new revision; `set-default` refuses an invalid prompt (`prompt_invalid`), and an Apple Intelligence override is refused off Apple silicon Macs (`details.reason = "unsupported_platform"`). `list` needs a running Handy, because it checks each prompt's provider readiness there (`ready`, or the missing item such as `missing_api_key`); without one it fails with `unavailable`, and `handy settings get post_process_prompts` still reads the library. A prompt's shortcuts (0 to 2) are managed with `handy settings shortcuts` and the action `prompt:ID`; deleting a prompt deletes them too and, while a dictation is in progress, fails with `unavailable` (`shortcut_session_busy`). API keys are never printed; they are configured in the settings window.
- **Microphones.** Recording tries the saved microphones in order and uses the first one present (a name shared by two devices is skipped rather than guessed), then the system default; each open attempt gets 2 seconds and the whole choice ends within 6 seconds. A missing microphone stays saved and is used again when it comes back. `set-priority` replaces the whole order, with or without a running Handy, and is refused with `validation_failed` and `details.items` (one entry per empty or repeated name) without changing anything; a running recording keeps its microphone and the new order applies to the next one. `list` is answered by the running Handy (availability `available`, `unavailable`, `ambiguous` or `unknown`, and the microphone in use with its reason `first_choice`, `fallback`, `clamshell` or `system_default`); without one it fails with `unavailable` and `handy settings get microphone_priority` still prints the saved order. The former single choice `selected_microphone` was migrated into this list and is now read-only. With a closed lid, the clamshell microphone set in the settings window is tried first, as before.
- **Pinned destination and Automatic Enter.** In builds with destination return (the `destination-return` rollout gate), `handy settings destination pin <identifier>` pins a running application by its stable identity (bundle identifier on macOS; application user model ID, or the executable path, on Windows): every following dictation goes to it, whatever is in front, until `unpin` or until Handy quits (the pin is never saved). A pin or unpin changes the current dictation like the badge menu until its insertion begins. Two keys act on the dictation in progress until its insertion begins, each pressed alone (a press and a release with no other key in between, so Option+Space, Shift for a capital or Ctrl+C never trigger them): Option left on macOS (Shift left elsewhere) sends this dictation to the app in front at the end instead of the pinned app, without unpinning (press again to undo), and Control left inserts this dictation without the automatic Enter (the indicator shows a struck-through Enter; press again to undo). Both keys are listed in the shortcut settings and in `handy settings shortcuts`; they are never registered globally, so outside a dictation they do nothing. The three actions need a running Handy (`unavailable`, exit 5, without one), take neither `--dry-run` nor `--expected-revision` (`usage_error`), answer `not_found` (exit 4) for an identifier no running application has, and are `validation_failed` with `details.reason = "unsupported_platform"` on Linux. These builds replace `auto_submit` with `automatic_enter` (`never`, `always`, `pin_only`; the key stays `auto_submit_key`): the first start migrates the old switch (on → `always`, off → `never`) without changing it, so an older Handy keeps its behavior, and `auto_submit` is then an unknown key. Only one Enter is ever sent per dictation, and only after a successful insertion. If a call times out with `details.outcome = "unknown"`, read `destination status` again before retrying.
- **Favorite destination apps.** In builds with destination return, the star on each row of the badge menu adds the application to `destination_favorites` (at most 10, oldest first) or removes it, without choosing it or closing the menu. Favorites are listed just above "Frontmost app at the end", the newest nearest the badge; a favorite that is not running stays listed as "Not open" and is never launched. Pin and Unpin sit at the bottom of the menu with "Frontmost app at the end" and never scroll out of view. From the CLI, `destination favorite-add <identifier>` needs a running Handy and a running application (`not_found`, exit 4, otherwise); `destination favorite-remove <identifier>` works offline; a generic `set destination_favorites` is `validation_failed` and names these commands.
- **Remembered input per app (macOS).** In builds with destination return, the badge menu offers "Remember this field for <app>" (or "Remember this terminal" for an application whose bundle ships an addressing tool, such as cmux) during a dictation. Handy keeps, in `destination_default_inputs` (at most 20, one per application), the field's role, subrole, accessible name, placeholder and a stable DOM id (never its content), or the cmux workspace's identifier and name. When a later dictation goes to that application and its active element is not a text field, Handy finds the single matching field in the focused window and pastes there, or types the text into the remembered cmux workspace with `cmux send` (no Enter, no clipboard); when the field or the workspace cannot be found, the recovery bubble keeps the text. An application whose active element is already a text field is unchanged. Settings, Advanced, lists the remembered inputs with Forget; from the CLI, `destination default-input-remove <identifier>` and `destination default-input-clear` work offline and a generic `set destination_default_inputs` is `validation_failed`.
- **Recovery bubble.** In builds with destination return, a dictation that cannot be inserted (application closed, not brought forward, insertion failure, or, on macOS, no text field focused) is kept in a small bubble in place of the indicator, with Copy, Close, an explanation and, on macOS, a drag handle. `show_recovery_bubble_without_text_field` (default `true`) turns off only the no-text-field case; it exists on macOS, reads `false` on Windows and Linux, where writes are `validation_failed` with `details.reason = "unsupported_platform"`, and is an unknown key in builds without destination return.
- **Cmux dictation.** Smart paste uses clipboard paste directly in Cmux, bypassing accessibility text writes whose terminal read-back can report a false insertion failure. Clipboard restoration and recovery for missing paste reads stay active.
- **Paste verification (experimental).** `paste_verification` (default `false`, Experimental section of the settings) applies only to smart paste: when the focused field's value can be read through accessibility, Handy compares it before Cmd+V and up to 1 s after the paste was read, stopping as soon as it changes; unchanged, it sends Cmd+V once more while the clipboard still holds the transcript, and if the field is still unchanged it keeps the text in the recovery bubble without automatic Enter. Only a text field (text field, text area, combo box or search field) inside a web page or an Electron app is verified; other fields, such as a terminal or the rich editor of Codex, keep the usual behavior with a single Cmd+V. No field content is logged.
- **Domains.** Lists and bulk data (microphones, replacements, vocabulary, shortcuts, prompts...) are changed through their own domain commands, added by the features that own them; `handy settings --help` lists exactly the domains of your build. Generic `set` refuses a list key and names the domain command; API keys and internal fields stay in the settings window. Domain commands that take a file accept `-` for stdin (never an interactive prompt), at most 1 MiB of UTF-8 text, and the whole request must fit in one 1 MiB message once escaped: a larger one is refused with `limit_exceeded` before anything is sent. An answer of a running Handy that would not fit one message is `limit_exceeded` with `details.reason = "reply_too_large"` (only a read can be that large). `--dry-run` previews without writing, and an invalid preview fails like the real change.

| Exit | Codes                                                                     | What to do                                                                                                                                                                                                                                                                                        |
| ---- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0    | success                                                                   | —                                                                                                                                                                                                                                                                                                 |
| 1    | `persistence_failed`, `internal_error`                                    | The settings file could not be written, or Handy failed after saving: read the settings again.                                                                                                                                                                                                    |
| 2    | `usage_error`, `validation_failed`, `shortcut_conflict`, `limit_exceeded` | Fix the command or the value; nothing was changed. `details.reason = "unsupported_platform"` means the setting or operation does not exist on this platform: do not retry.                                                                                                                        |
| 3    | `revision_conflict`                                                       | Someone changed the settings: read them again (`details.current_revision`), then decide.                                                                                                                                                                                                          |
| 4    | `not_found`                                                               | Unknown key (see `handy settings keys`), action or shortcut (see `handy settings shortcuts list`).                                                                                                                                                                                                |
| 5    | `unavailable`                                                             | Handy is busy, starting, older, or the store cannot be used, or the operation needs a running Handy (live state). With `details.outcome = "unknown"` (no answer within 5 seconds), the change may or may not have been applied: **read the settings again before retrying; never retry blindly.** |

An error with `details.outcome = "committed"` means the value was saved but Handy could not apply it immediately; it retries before the next change. Two optional details name what was refused, never the refused value: `details.reason`, a closed snake_case reason such as `unsupported_platform`, and `details.items`, at most 100 refused positions of a domain input (`index` from 0, `code`, fixed `message`), sorted by index.

#### Word replacements (`handy settings replacements`)

Replacement rules turn a recognized text into exactly the text you want (`cloud code` → `Claude Code`), in every dictation, before custom-word correction, filler removal and AI post-processing. They use the same validation, preview and atomic save as the settings window, and a change applies from the next dictation of the running app.

```bash
handy settings replacements list                                   # id<TAB>recognized<TAB>replacement, in saved order
handy settings replacements add "cloud code" "Claude Code"         # append a rule (prints its id)
handy settings replacements update ID "cloud code" "Claude Code CLI"   # alias: edit; keeps the id and position
handy settings replacements remove ID                              # alias: delete
handy settings replacements import rules.txt --mode merge --dry-run    # preview, write nothing
handy settings replacements import - --mode replace < rules.txt    # the input becomes the whole set
handy settings replacements export rules.txt                       # or `-` (default) for stdout
```

- **Exchange format.** UTF-8 text, one rule per line: `recognized;replacement`, or `recognized<TAB>replacement` (a line with a tab splits on its first tab, so spreadsheet copy and paste works). Blank lines and lines starting with `#` are ignored. A first line `recognized;replacement` or `texte_reconnu;remplacement` (either separator, any case) is a header. A replacement may contain `;`; quotes are literal (no CSV quoting). Export writes the header `recognized;replacement`, then the rules in order, so an export re-imports with `--mode replace` to the same rules and order.
- **Rules.** Recognized text: 1–100 characters, no `;`, tab or line break, not starting with `#`, unique ignoring case and repeated spaces. Replacement: 1–500 characters, no tab or line break. Neither may contain a control character (U+0000–U+001F, U+007F–U+009F) or a bidirectional embedding, override or isolate control (U+202A–U+202E, U+2066–U+2069); joiners (ZWJ, ZWNJ) and directional marks stay allowed. At most 1000 rules.
- **Size.** Rule sets and imports larger than one 1 MiB channel message still work with Handy running: a list, an export or a `get` (`handy settings get`, `handy settings get word_replacements`) reads the rules in pages of one revision, and an import is sent in parts, then saved in one atomic commit, with one reply either way.
- **Export file.** `export FILE` replaces an existing file without asking, atomically (the old content stays if the write fails) and with the file's permissions kept; a new file is readable only by you (0600 on macOS and Linux). `FILE` itself must not be a symbolic link (`details.reason = "export_symbolic_link"`) nor a file you cannot write (`"export_read_only"`); both are `persistence_failed`, refused before anything is written. Any other failed write is `persistence_failed` with `details.reason = "export_not_written"`; the file is unchanged in every case. If the file was replaced but the system could not confirm it is saved to disk, the export succeeds with `"durable": false` and a warning on stderr.
- **Import.** At most 1,000,000 bytes (`limit_exceeded` above). `merge` updates the replacement of rules with the same recognized text in place and appends the new ones in file order; `replace` makes the input the whole set in input order (rules with an unchanged recognized text keep their id). Duplicate recognized texts inside one input are errors. An import is all or nothing, and it is saved only at the revision it previewed: if the settings changed meanwhile it is refused with `revision_conflict`, so preview again.
- **JSON data.** `list`: `{"rules":[{"id","recognized","replacement"}…]}`. `add`/`update`: `{"rule":{…},"position":N,"count":N}`. `remove`: `{"removed":ID,"count":N}`. `import`: `{"mode","added","updated","deleted","unchanged","ignored","count","lines":[{"line"?,"status","id"?}…]}` (ignored lines are only counted). `export -`: `{"content","count"}`; `export FILE`: `{"path","count","bytes","durable"}`. With `--dry-run` the same report is in `data.changes` with `"dry_run": true`; the id of a rule added by a dry run is provisional. A refused rule or input locates its problems in `details.items` (at most 100, sorted by `index`): `index` is the zero-based input line of an import, or the zero-based position in the rule list for `add`, `update` and `remove`, and `code` is a closed reason such as `recognized_too_long`, `duplicate_recognized` or `missing_separator`; a problem of the whole set (`too_many_rules`) is `details.reason`. The rule text is never included.

### Smart spacing

**Settings > Advanced > Text formatting > ␣ Smart spacing** (on for a new installation, off after an upgrade; `handy settings set smart_spacing true`) fits the spaces at the two edges of a dictation to the text around the cursor, so the inserted words never merge with the field's words and spaces never pile up. Only spaces at the two ends of the dictation change, plus one final period inside a sentence (below): its words, its other punctuation and its line breaks are never rewritten. Everything runs on the computer.

- **Junctions.** One space goes between a word of the field and a word of the dictation, on each side ("Bonjour|demain" + "à tous" gives "Bonjour à tous demain"). A space or line break already in the field is kept and never doubled, and spaces the recognition engine left at the ends of the dictation are dropped. No space goes before `, . ; : ! ? ) ] } … %` or a closing quote, nor after `( [ {`, an opening quote, an apostrophe that elides (`l'`, `qu'`) or a hyphen attached to a word. French spacing before `; : ! ?` is never invented: a space you typed before them stays, none is added. Text in Chinese, Japanese, Thai, Lao, Khmer, Myanmar or Tibetan gets no space; Korean is spaced.
- **Final period inside a sentence.** Some recognition models end every dictation with a period. When the text after the cursor goes on with a lower-case word or a punctuation mark (`, . ; : ! ? ) ] }` or a closing quote), that one period is removed ("Bonjour|, ça va" + "tout le monde." gives "Bonjour tout le monde, ça va"). It stays before a capital, a line break or the end of the field, after an abbreviation such as "etc.", "M." or "U.S.", and `…`, `?`, `!` and `。` are never touched. macOS only (it needs the text after the cursor).
- **Selection.** When text is selected, the dictation replaces it and both sides of the selection are read.
- **Empty field.** No leading space. At the end of a field, a trailing space is added only when **Append trailing space** is on.
- **Field that cannot be read** (no Accessibility permission, Windows and Linux in this version, an app that does not expose its text, another app than the one in front): nothing is deduced; only one trailing space is added, unless the dictation already ends with one or is written without spaces. On Windows and Linux the option's description says so.
- **Not a text field** (a terminal, a password field, an unknown control on macOS), or a terminal typed into through a remembered cmux workspace (even in the background): nothing changes, exactly as with the option off.
- **Append trailing space.** While smart spacing is on, it decides the space after the dictation, so there is never a second one; **Append trailing space** then only asks for a space at the end of a field.
- **Order.** It runs at the insertion, after smart capitalization, from the same read of the field: at most 64 characters before the cursor and 16 after the selection, within 50 ms, never from a password field. Field text is never logged or stored.

### Smart paragraphs

**Settings > Advanced > Text formatting > ¶ Smart paragraphs** (off by default; `handy settings set smart_paragraphs_enabled true`) splits a long dictation into paragraphs separated by a blank line, with no AI model and nothing sent off the computer. A paragraph closes at the end of the sentence where it reaches 45 words or 4 sentences of at least 4 words (short interjections such as "Yes." do not count as sentences); a sentence is never cut, and a short dictation or a single long sentence is left as is. Only the spaces between two sentences are replaced, so Chinese and Japanese get no extra space.

- **Order.** It runs on the final text, after word replacements, custom words, filler removal and AI post-processing, and before the insertion (trailing space, paste method). History keeps the text without paragraphs.
- **Kept as is.** A text that already contains a line break (dictated, or written by your AI prompt), a list item (`-`, `*`, `•`, `1.`), a code block (` ``` ` or an indented line) is never rearranged, and no break is placed inside an open quotation.
- **Platforms.** macOS uses Apple's NaturalLanguage framework (sentences, words, language). Windows and Linux use Unicode text segmentation (UAX #29) and leave text written mostly in Chinese or Japanese characters unchanged, as the setting's description says there.

### Quick Add from the tray

The tray menu has **Add a Replacement…** and **Add to Vocabulary…**. Each opens a small Quick Add window on the matching tab, without the settings window: type the heard text and the text to write instead (or one vocabulary term) and press Enter. The addition goes through the same validation as **Settings > Advanced** and `handy settings`; a refusal shows its reason and saves nothing. The window stays open for another addition; Escape closes it. **Show the list** opens the settings directly on that list (Advanced section) to view, edit or delete entries. Both lists are shown in alphabetical order; the saved order (export order, and the vocabulary terms sent first when the model budget is short) is unchanged.

### Recent transcripts in the tray

The tray menu has a **Recent Transcripts** submenu with the 5 newest transcripts (time and the start of the text). Click one to copy its full text (the post-processed text when there is one), then paste it wherever you need, for example when an automatic paste went to the wrong place.

### Correct a live transcript on macOS

With the Live overlay, click the transcript to place the caret or select a word and type over it. New speech is added at the end while you edit. Finish the dictation with your usual shortcut to insert the corrected text. This works with ChatGPT and local models that show text while you speak.

### Reset a live dictation

While the Live overlay is listening, click the circular arrow next to the cross to start your dictation over. Handy clears the preview and discards the audio captured so far. Keep speaking, then use your usual shortcut to finish. The cross still cancels the recording.

### Long dictations

With a transcribe-cpp model, a recording longer than 30 seconds is transcribed in pieces cut at quiet moments, then the texts are joined. Long dictations no longer fail when the model starts repeating itself, and **Retry** in the history recovers a long recording that failed before. In the History tab, a long transcript shows 10 lines and scrolls inside its entry.

While you keep speaking, each full 30-second piece is already transcribed, so only the last piece is left when you stop; pieces still missing are sent to the model in one batch. To measure it, `handy -f recording.wav --live` replays a 16 kHz WAV at recording pace and reports the wait after its end (`best=`).

### Settings backups

Each time Handy saves your settings, it keeps a private copy in `settings_backups/`, next to `settings_store.json` (the 20 newest are kept). If another program rewrites the settings file, such as an older Handy that drops the settings it does not know, Handy restores the latest copy at its next start and keeps the rewritten file there as `overwritten-<seconds>.json`. A settings file written by a newer Handy is read but never rewritten.

## Known Issues & Current Limitations

This project is actively being developed and has some [known issues](https://github.com/cjpais/Handy/issues). We believe in transparency about the current state:

### Bluetooth Headset Microphones (macOS)

Using a Bluetooth headset microphone on macOS may temporarily reduce playback quality or volume while recording because Bluetooth switches to bidirectional audio. Keep your headphones as the output device and select your Mac's built-in or an external microphone in Handy to avoid this.

### fn and Globe Key Shortcuts (macOS)

Shortcuts that include the `fn` (Globe) key **only work on Apple keyboards** — your Mac's built-in keyboard or an Apple external keyboard. They will never trigger on a third-party keyboard, even while it is connected to the same Mac.

This is a hardware limitation rather than a Handy bug. `fn` is not part of the standard USB HID keyboard specification: Apple reports it through a vendor-specific usage that macOS honors only from Apple devices, while third-party keyboards handle their `Fn` key entirely in firmware and send nothing to the computer. There is no event for Handy to listen for.

If you switch between a MacBook keyboard and an external one, pick a shortcut built from standard modifiers (`ctrl`, `option`, `shift`, `command`) or a regular key instead.

### Linux Notes

**Text Input Tools:**

For reliable text input on Linux, install the appropriate tool for your display server:

| Display Server | Recommended Tool | Install Command                                    |
| -------------- | ---------------- | -------------------------------------------------- |
| X11            | `xdotool`        | `sudo apt install xdotool`                         |
| Wayland        | `wtype`          | `sudo apt install wtype`                           |
| Both           | `dotool`         | `sudo apt install dotool` (requires `input` group) |

- **X11**: Install `xdotool` for both direct typing and clipboard paste shortcuts
- **Ubuntu 26.04**: Has Wayland display server by default. `wtype` does not work, you need to install `ydotool` and configure systemd as described [here](https://github.com/cjpais/Handy/pull/557#issuecomment-3781249267).
- **Wayland**: Install `wtype` (preferred) or `dotool` for text input to work correctly
- **dotool setup**: Requires adding your user to the `input` group: `sudo usermod -aG input $USER` (then log out and back in)

Without these tools, Handy falls back to enigo which may have limited compatibility, especially on Wayland.

**Wayland Support (Linux):**

- Limited support for Wayland display server
- Requires [`wtype`](https://github.com/atx/wtype) or [`dotool`](https://sr.ht/~geb/dotool/) for text input to work correctly (see [Linux Notes](#linux-notes) below for installation)

**Other Notes:**

- **Runtime library dependency (`libgtk-layer-shell.so.0`)**:
  - Handy links `gtk-layer-shell` on Linux. If startup fails with `error while loading shared libraries: libgtk-layer-shell.so.0`, install the runtime package for your distro:

    | Distro        | Package to install    | Example command                        |
    | ------------- | --------------------- | -------------------------------------- |
    | Ubuntu/Debian | `libgtk-layer-shell0` | `sudo apt install libgtk-layer-shell0` |
    | Fedora/RHEL   | `gtk-layer-shell`     | `sudo dnf install gtk-layer-shell`     |
    | Arch Linux    | `gtk-layer-shell`     | `sudo pacman -S gtk-layer-shell`       |

  - For building from source on Ubuntu/Debian, you may also need `libgtk-layer-shell-dev`.

- The recording overlay is disabled by default on Linux (`Overlay Position: None`) because certain compositors treat it as the active window. When the overlay is visible it can steal focus, which prevents Handy from pasting back into the application that triggered transcription. If you enable the overlay anyway, be aware that clipboard-based pasting might fail or end up in the wrong window.
- If you are having trouble with the app, running with the environment variable `WEBKIT_DISABLE_DMABUF_RENDERER=1` may help
- If Handy fails to start reliably on Linux, see [Troubleshooting → Linux Startup Crashes or Instability](#linux-startup-crashes-or-instability).
- **Global keyboard shortcuts (Wayland):** On Wayland, system-level shortcuts must be configured through your desktop environment or window manager. Use the [CLI flags](#cli-parameters) as the command for your custom shortcut.

  **GNOME:**
  1. Open **Settings > Keyboard > Keyboard Shortcuts > Custom Shortcuts**
  2. Click the **+** button to add a new shortcut
  3. Set the **Name** to `Toggle Handy Transcription`
  4. Set the **Command** to `handy --toggle-transcription`
  5. Click **Set Shortcut** and press your desired key combination (e.g., `Super+O`)

  **KDE Plasma:**
  1. Open **System Settings > Shortcuts > Custom Shortcuts**
  2. Click **Edit > New > Global Shortcut > Command/URL**
  3. Name it `Toggle Handy Transcription`
  4. In the **Trigger** tab, set your desired key combination
  5. In the **Action** tab, set the command to `handy --toggle-transcription`

  **Sway / i3:**

  Add to your config file (`~/.config/sway/config` or `~/.config/i3/config`):

  ```ini
  bindsym $mod+o exec handy --toggle-transcription
  ```

  **Hyprland:**

  Add to your config file (`~/.config/hypr/hyprland.conf`):

  ```ini
  bind = $mainMod, O, exec, handy --toggle-transcription
  ```

- You can also trigger Handy externally via Unix signals or the CLI flags, which lets Wayland window managers or other hotkey daemons keep ownership of keybindings:

  | Action                                    | Trigger                                                  |
  | ----------------------------------------- | -------------------------------------------------------- |
  | Toggle transcription                      | `pkill -USR2 -n handy` or `handy --toggle-transcription` |
  | Toggle transcription with post-processing | `handy --toggle-post-process`                            |

  Example Sway config:

  ```ini
  bindsym $mod+o exec pkill -USR2 -n handy
  bindsym $mod+p exec handy --toggle-post-process
  ```

  `pkill` here simply delivers the signal—it does not terminate the process.

  > **Behavior change:** older releases also accepted `SIGUSR1` for toggling transcription with post-processing. WebKitGTK — the webview engine embedded in Handy on Linux — uses SIGUSR1 internally to coordinate JavaScript garbage collection, so listening for it caused phantom recordings and interrupted dictations every few minutes ([#1660](https://github.com/cjpais/Handy/issues/1660)). Handy no longer listens for SIGUSR1 on Linux; the post-processing toggle is still available via `handy --toggle-post-process`. **Remove any `pkill -USR1` bindings**: the signal is now delivered straight to WebKit's internal handler and can crash the app.

**Overlay & Pasting Issues (Linux):**

- The recording overlay window can interfere with pasting transcribed text into target applications on Linux (X11)
- **Solution:** Open **Settings > Advanced** and set **"Overlay Position"** to **"None"** to disable the overlay
- Enable **"Audio Feedback"** (also in Advanced) if you still want audible confirmation of recording state
- Users who upgrade from older versions or import settings from other platforms may need to manually apply this change

## Verify Release Signatures

Handy release artifacts are signed with Tauri's updater signature format. The public key is stored in [`src-tauri/tauri.conf.json`](src-tauri/tauri.conf.json) under `plugins.updater.pubkey`.

To verify a release manually, set `ARTIFACT` to the filename you downloaded, save the `pubkey` value from `src-tauri/tauri.conf.json` to `handy.pub.b64`, then decode the public key and matching `.sig` file from base64 and verify the artifact with `minisign`:

```bash
# Replace with the file you downloaded
ARTIFACT="Handy_0.8.1_amd64.AppImage"

python3 - "$ARTIFACT" <<'PY'
import base64, pathlib, sys

artifact = sys.argv[1]

pub = pathlib.Path("handy.pub.b64").read_text().strip()
pathlib.Path("handy.pub").write_bytes(base64.b64decode(pub))

sig = pathlib.Path(f"{artifact}.sig").read_text().strip()
pathlib.Path(f"{artifact}.minisig").write_bytes(base64.b64decode(sig))
PY

minisign -Vm "$ARTIFACT" \
  -p handy.pub \
  -x "$ARTIFACT.minisig"
```

On success, `minisign` prints:

```text
Signature and comment signature verified
```

Do not use `gpg` for these `.sig` files.

## Troubleshooting

### Previous Clipboard Content Is Pasted Instead of the Transcription

If the transcription is correct in **History** but Handy inserts text you copied earlier, see [issue #502](https://github.com/cjpais/Handy/issues/502). With the standard clipboard paste method, Handy restores your previous clipboard after a fixed delay. Under load, the receiving application may read the clipboard only after that restoration.

1. Open Handy's settings window and press `Cmd+Shift+D` (macOS) or `Ctrl+Shift+D` (Windows/Linux) to reveal **Debug**.
2. On **macOS and Windows**, try **Reliable Paste (Beta)** in Debug with a clipboard paste method selected. It uses clipboard read notifications to delay restoration instead of relying on the standard fixed delay. Test it in the application where the problem occurs; it is still experimental.
3. If Reliable Paste is disabled or unavailable, increase **Paste Delay (After)** in Debug and test again. This controls the wait before restoring your previous clipboard. **Paste Delay (Before)** controls the wait before sending the paste keystroke and addresses a different part of the operation. These delay settings apply to the standard paste path, not Reliable Paste.

If the problem persists, add your Handy version, operating system, receiving application, paste method, Reliable Paste setting, and before/after delays to the existing issue. Redact private dictated text before sharing logs.

### Manual Model Installation (For Proxy Users or Network Restrictions)

If you're behind a proxy, firewall, or in a restricted network environment where Handy cannot download models automatically, you can manually download and install them. The URLs are publicly accessible from any browser.

#### Step 1: Find Your App Data Directory

1. Open Handy settings
2. Navigate to the **About** section
3. Copy the "App Data Directory" path shown there, or use the shortcuts:
   - **macOS**: `Cmd+Shift+D` to open debug menu
   - **Windows/Linux**: `Ctrl+Shift+D` to open debug menu

The typical paths are:

- **macOS**: `~/Library/Application Support/com.pais.handy/`
- **Windows**: `C:\Users\{username}\AppData\Roaming\com.pais.handy\`
- **Linux**: `~/.config/com.pais.handy/`

#### Step 2: Create Models Directory

Inside your app data directory, create a `models` folder if it doesn't already exist:

```bash
# macOS/Linux
mkdir -p ~/Library/Application\ Support/com.pais.handy/models

# Windows (PowerShell)
New-Item -ItemType Directory -Force -Path "$env:APPDATA\com.pais.handy\models"
```

#### Step 3: Download Model Files

Download the models you want from below

**Whisper Models (single .bin files):**

- Small (487 MB): `https://blob.handy.computer/ggml-small.bin`
- Medium (492 MB): `https://blob.handy.computer/whisper-medium-q4_1.bin`
- Turbo (1600 MB): `https://blob.handy.computer/ggml-large-v3-turbo.bin`
- Large (1100 MB): `https://blob.handy.computer/ggml-large-v3-q5_0.bin`

**Parakeet Unified EN 0.6B (single `.gguf` file, recommended):**

- Q8_0 (731 MB): `https://huggingface.co/handy-computer/parakeet-unified-en-0.6b-gguf/resolve/main/parakeet-unified-en-0.6b-Q8_0.gguf`

#### Step 4: Install Models

**For Whisper Models (.bin files):**

Simply place the `.bin` file directly into the `models` directory:

```
{app_data_dir}/models/
├── ggml-small.bin
├── whisper-medium-q4_1.bin
├── ggml-large-v3-turbo.bin
└── ggml-large-v3-q5_0.bin
```

**For GGUF Models (.gguf files):**

Place the `.gguf` file directly into the `models` directory, exactly like the Whisper `.bin` files above. Handy also picks up models already present in the shared Hugging Face cache (`~/.cache/huggingface/hub`), so a copy downloaded by another tool works without being moved.

**Important Notes:**

- Do not rename the `.bin` or `.gguf` files—use the exact filenames from the download URLs
- After placing the files, restart Handy to detect the new models

#### Step 5: Verify Installation

1. Restart Handy
2. Open Settings → Models
3. Your manually installed models should now appear as "Downloaded"
4. Select the model you want to use and test transcription

### Custom Whisper Models

Handy can auto-discover custom Whisper GGML models placed in the `models` directory. This is useful for users who want to use fine-tuned or community models not included in the default model list.

**How to use:**

1. Obtain a Whisper model in GGML `.bin` format (e.g., from [Hugging Face](https://huggingface.co/models?search=whisper%20ggml))
2. Place the `.bin` file in your `models` directory (see paths above)
3. Restart Handy to discover the new model
4. The model will appear in the "Custom Models" section of the Models settings page

**Important:**

- Community models are user-provided and may not receive troubleshooting assistance
- The model must be a valid Whisper GGML format (`.bin` file)
- Model name is derived from the filename (e.g., `my-custom-model.bin` → "My Custom Model")

### Linux Startup Crashes or Instability

If Handy fails to start reliably on Linux — for example, it crashes shortly after launch, never shows its window, or reports a Wayland protocol error — try the steps below in order.

**1. Install (or reinstall) `gtk-layer-shell`**

Handy uses `gtk-layer-shell` for its recording overlay and links against it at runtime. A missing or broken installation is the most common cause of startup failures and can manifest as a crash or a hang well before any window is shown. Make sure the runtime package is installed for your distro:

| Distro        | Package to install    | Example command                        |
| ------------- | --------------------- | -------------------------------------- |
| Ubuntu/Debian | `libgtk-layer-shell0` | `sudo apt install libgtk-layer-shell0` |
| Fedora/RHEL   | `gtk-layer-shell`     | `sudo dnf install gtk-layer-shell`     |
| Arch Linux    | `gtk-layer-shell`     | `sudo pacman -S gtk-layer-shell`       |

If it is already installed and you still see startup problems, try reinstalling it (e.g. `sudo pacman -S gtk-layer-shell` again) in case the library files were corrupted by a partial upgrade.

**2. Disable the GTK layer shell overlay (`HANDY_NO_GTK_LAYER_SHELL`)**

If installing the library does not help, you can skip `gtk-layer-shell` initialization entirely as a workaround. On some compositors (notably KDE Plasma under Wayland) it has been reported to interact poorly with the recording overlay. With this variable set, the overlay falls back to a regular always-on-top window:

```bash
HANDY_NO_GTK_LAYER_SHELL=1 handy
```

**3. Disable WebKit DMA-BUF renderer (`WEBKIT_DISABLE_DMABUF_RENDERER`)**

On some GPU/driver combinations the WebKitGTK DMA-BUF renderer can cause the window to fail to render or to crash. Try:

```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 handy
```

**Making a workaround permanent**

Once you've found a flag that helps, export it from your shell profile (`~/.bashrc`, `~/.zshenv`, …) or from the desktop autostart entry that launches Handy. If you launch Handy from a `.desktop` file, you can prefix the `Exec=` line, e.g.:

```ini
Exec=env HANDY_NO_GTK_LAYER_SHELL=1 handy
```

If a workaround helps you, please [open an issue](https://github.com/cjpais/Handy/issues) describing your distro, desktop environment, and session type — that information helps us narrow down the underlying bug.

### Empty recording overlay on Hyprland / Omarchy

If the recording overlay is empty or bordered, fully quit Handy and launch a
[native installation](BUILD.md#linux-install-from-source) with Wayland enabled:

```bash
env -u HANDY_NO_GTK_LAYER_SHELL GDK_BACKEND=wayland handy
```

If this works, apply `GDK_BACKEND=wayland` only to Handy's launcher. This
workaround does not work with the 0.9.6 AppImage, which forces X11.

### Vulkan Overlays and Capture Tools on Windows (`HANDY_KEEP_VULKAN_IMPLICIT_LAYERS`)

On Windows, Handy asks the Vulkan loader to skip implicit layers to avoid crashes caused by overlay and capture hooks ([#2049](https://github.com/cjpais/Handy/issues/2049)). GPU acceleration remains enabled; this does not change system-wide settings.

To opt out for GPU selection or debugging tools, fully quit Handy (including the tray icon), then run both commands in the same PowerShell window:

```powershell
$env:HANDY_KEEP_VULKAN_IMPLICIT_LAYERS = "1"
& "$env:ProgramFiles\Handy\handy.exe"
```

Adjust the executable path if needed. This override only applies to apps launched from that PowerShell session, not the Start menu. Handy also preserves any existing `VK_LOADER_LAYERS_DISABLE` value.

### How to Contribute

1. **Check existing issues** at [github.com/cjpais/Handy/issues](https://github.com/cjpais/Handy/issues)
2. **Fork the repository** and create a feature branch
3. **Test thoroughly** on your target platform
4. **Submit a pull request** with clear description of changes
5. **Join the discussion** - reach out at [contact@handy.computer](mailto:contact@handy.computer)

The goal is to create both a useful tool and a foundation for others to build upon—a well-patterned, simple codebase that serves the community.

## Related Projects

- **[Handy CLI](https://github.com/cjpais/handy-cli)** - The original Python command-line version
- **[handy.computer](https://handy.computer)** - Project website with demos and documentation

## License

MIT License - see [LICENSE](LICENSE) file for details.

Handy is open-source software, but the Handy name, logo, icon, and brand assets are not open-source. Unofficial forks, rewrites, and redistributions must use their own branding and must not imply endorsement or affiliation.

## Acknowledgments

- **Whisper** by OpenAI for the speech recognition model
- **ggml** for an amazing cross-platform tensor library
- **Silero** for great lightweight VAD
- **Tauri** team for the excellent Rust-based app framework
- **Community contributors** helping make Handy better
