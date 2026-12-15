# Flipitty Contract

2026-11-22. Covers file loading, rule evaluation, command behavior and verification. The lint computes proof counts. Coverage beyond these obligations is unknown. Discovered proposals await owner acceptance. So does the last sentence of CLI-8's statement, changed on 2026-12-15 to match the code while CLI-8 is agreed.

### FL-1 Boolean evaluation
Status: agreed
Kind: functional
Statement: Given a flags file, the library says a flag the file sets on is on, and a flag the file sets off is off.
Reason: Application code needs the configuration's enablement decision.
Proof: test 'FL-1' in test/flags.test.ts.

### FL-2 Absent names
Status: agreed
Kind: functional
Statement: A name the file does not set is off.
Reason: Missing configuration must not enable unfinished functionality.
Proof: test 'FL-2' in test/flags.test.ts.

### FL-3 Input errors
Status: agreed
Kind: functional
Statement: An unknown rule kind is an error for that flag only, reported when the flag is evaluated; an unreadable file, invalid JSON or a non-object root is an error for every flag.
Reason: Invalid rules must not prevent valid neighbors from evaluating, while a broken file cannot provide flags.
Proof: test 'FL-3' in test/flags.test.ts.

### FL-4 Loaded flag set
Status: discovered proposal
Kind: functional
Statement: Loading produces a snapshot that supports repeated boolean queries with optional context, enumerating all names and checking name presence without reading the file again. Boolean rules ignore context. This version recognizes only boolean rules.
Reason: Callers should load once; later commands need the same names and later rule evaluators need context without changing callers.
Proof: test 'FL-4' in test/flags.test.ts.

### CLI-1 Evaluation command
Status: agreed
Kind: functional
Statement: `flipitty eval <flag>` reports for that flag what the library says, read from the flags file.
Reason: Shell callers need access to the same decision as application code.
Proof: test 'CLI-1' in test/cli.test.ts.

### CLI-2 Answers and statuses
Status: agreed
Kind: functional
Statement: `flipitty eval` prints `true` or `false` and its exit status carries the answer: 0 when the flag is on, 1 when it is off, 2 on an error (bad usage, an unreadable or invalid file, an invalid value for the flag). `flipitty list` exits 0 when it has printed the list, an empty one included, and 2 on any error; it does not use 1.
Reason: Shell conditionals must distinguish on, off and a failed evaluation, and a printed list from a failed one.
Proof: test 'CLI-2' in test/cli.test.ts.

### CLI-3 Unknown-name warning
Status: agreed
Kind: functional
Statement: For a name the file does not set, the command answers off (prints `false`, status 1) and writes a warning to stderr that names the flag.
Reason: A safe off fallback should still reveal a likely typo to the operator.
Proof: test 'CLI-3' in test/cli.test.ts.

### CLI-4 Arguments and help
Status: discovered proposal
Kind: functional
Statement: Use flags.json in the current directory by default. Accept --file PATH before or after the command and its flag name. Accept only eval with one nonempty name, or list with no other argument; extra positionals are errors. --help or -h, before or after a command, prints the same help on stdout with status 0 and empty stderr whatever the other positionals are: an unknown or missing command word, a missing name, an extra argument or an empty --file value does not stop it. A word after -- is a positional, not an option, so --help there is a command word, a flag name or an extra argument. An unknown option, a value given to --help, or --file followed by nothing or by a separate word of two or more characters that begins with - is still a usage error, even when that word names a file; a path that begins with - is given as --file=PATH.
Reason: Predictable argument selection and contextual diagnostics make the command usable interactively and in scripts.
Proof: test 'CLI-4' in test/cli.test.ts.

### REPO-1 Verification entry point
Status: discovered proposal
Kind: functional
Statement: One fail-fast verification command covers strict types including unused locals and parameters, all tests, Contract lint and health. Unconditional Linux CI installs dependencies and runs that command on every pull request and push to main using the pinned Node version.
Reason: A shared verification boundary must not silently omit its guards.
Proof: test 'REPO-1' in test/repo.test.ts.

### TOOL-1 Executable proof references
Status: discovered proposal
Kind: functional
Statement: Contract lint requires unique ids, statements, reasons, provenance, kinds and live named proofs in their specified test files. It accepts retired obligations without proofs and non-functional obligations with budgets and measurement, and computes active, retired and proof counts.
Reason: A missing or disabled proof must not masquerade as a verified promise, and new test files must remain usable.
Proof: test 'TOOL-1' in test/lint.test.ts.

### FL-5 Plain JSON and metadata
Status: discovered proposal
Kind: functional
Statement: The file is plain JSON, permits a leading UTF-8 byte order mark and uses the last value of a repeated key. Names beginning with $ are metadata, excluded from names and evaluated as absent.
Reason: Editor metadata and common text encodings must not become flags or block loading.
Proof: test 'FL-5' in test/flags.test.ts.

### FL-6 Library context type
Status: discovered proposal
Kind: functional
Statement: The flag set has a named public type and evaluation context is an optional object, not a string or number.
Reason: Callers need a reusable type and a stable context boundary for later evaluators.
Proof: test 'FL-6' in test/flags.test.ts.

### CLI-5 Diagnostics and output streams
Status: discovered proposal
Kind: functional
Statement: Answers end with a newline. Errors have empty stdout and diagnostics on stderr; present valid flags have empty stderr. Each diagnostic begins with flipitty:. Usage mistakes identify the mistake, name no flags file and are followed by the help text. File errors name the file once and a plain reason true to its cause, so a directory given as the flags file is not reported as a missing file; a file that is not valid JSON also says where parsing stopped, when the parser reports a position. Rule errors name the flag and file once, describe the value and expected boolean. Absent-name warnings also name the file. No nested error prefixes or internal runtime codes are exposed. Exact wording is unspecified.
Reason: Operators need to distinguish incorrect invocation from broken data without repeated paths or runtime jargon.
Proof: test 'CLI-5' in test/cli.test.ts.

### CLI-6 Explanatory help
Status: discovered proposal
Kind: functional
Statement: Help names both commands. It contains the usage of each, eval's true or false answer with statuses 0, 1 and 2, list's rows of a name and true or false with statuses 0 and 2, and the ./flags.json default unless --file is supplied. Run with no command, that help follows a missing-command diagnostic on stderr, with status 2 and empty stdout.
Reason: Shell users need to understand the answer and status convention before scripting.
Proof: test 'CLI-6' in test/cli.test.ts.

### TOOL-2 No failing or omitted tests
Status: discovered proposal
Kind: functional
Statement: The test gate fails if the test runner exits with a failure status or reports no tests or any failed, cancelled, skipped or todo test.
Reason: A failing or omitted proof must not silently count as verification.
Proof: test 'TOOL-2' in test/runner.test.ts.

### CLI-7 Listing command
Status: agreed
Kind: functional
Statement: `flipitty list` prints one line for every flag the flags file sets, in the order the library enumerates names: the name, one tab, then `true` or `false` as the library reports it. Nothing else is printed: no header, no other format, nothing on stderr, and nothing at all for a file that sets no flags. It reads ./flags.json by default or the file given by --file PATH before or after the command, and passes no evaluation context.
Reason: A person or a script needs every flag the file sets in one call, in the words eval uses, and a flag name may contain spaces.
Proof: test 'CLI-7' in test/cli.test.ts.

### CLI-8 Listing errors
Status: agreed
Kind: functional
Statement: A flag whose value is not a boolean fails the whole listing: `flipitty list` prints nothing on stdout, writes a diagnostic naming that flag on stderr and exits 2. A missing or unreadable file, invalid JSON or a non-object root gives nothing on stdout, the same one-line diagnostic eval writes and status 2. Any other argument, unknown option or other command word is a usage error with status 2, except where CLI-4 says the help is printed; a `--` that ends the options is not an argument; only the exact word `list` is accepted.
Reason: Errors have empty stdout, so a script never reads part of a list as all of it, and one file fault reads the same from either command.
Proof: test 'CLI-8' in test/cli.test.ts.

### CLI-9 First of several values not booleans
Status: discovered proposal
Kind: functional
Statement: When several values in the flags file are not booleans, `flipitty list` writes the one-line diagnostic eval writes for only the first of those flags in the order the library enumerates names.
Reason: A one-line diagnostic names one flag, and naming the first in the listing's own order makes which flag it names predictable from that order.
Proof: test 'CLI-9' in test/cli.test.ts.
