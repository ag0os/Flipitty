# Flipitty

A feature flag library and commands over a JSON file. It runs from a checkout on Node 24 and is not an installable package yet.

```sh
mise exec -- ./src/cli.ts eval newCheckout
# true, status 0 when on
# false, status 1 when off
mise exec -- ./src/cli.ts list
# newCheckout<TAB>true
# search<TAB>false
```

`eval` answers for one flag. An absent name answers false with status 1 and a warning on stderr.

`list` prints a line for every flag the file sets: the name, one tab, then `true` or `false`, in the order the library enumerates names. That order puts first, in ascending order, names that are whole numbers from 0 to 4294967294 written without a sign or a leading zero; every other name follows in the order it first appears in the file. It has no header and no other format, prints nothing for a file that sets no flags, and exits 0 when it has printed the list. A flag whose value is not a boolean fails the whole listing.

Use `--file PATH` before or after the command and its arguments to select another file. The default is `./flags.json`. Usage, file and rule errors exit 2 with a diagnostic on stderr and nothing on stdout. `--help` explains both commands and their statuses.

Load once, then query the snapshot:

```ts
import { loadFlags, type FlagSet } from './src/flags.ts';

const flags: FlagSet = loadFlags('flags.json');
flags.isEnabled('newCheckout'); // true
flags.isEnabled('search', { user: 'example' }); // false
flags.names(); // ['newCheckout', 'search']
flags.has('search'); // true
```

Context is an optional object; boolean rules ignore it. Reload explicitly to observe file changes. Unsupported values report an error when that flag is evaluated, without affecting other flags. File-level errors prevent loading. A later rule kind adds a branch to `evaluate` in src/flags.ts without changing callers.

The file is plain JSON. A leading UTF-8 byte order mark is accepted, and a repeated key takes its last value. Boolean values are the only rule kind supported today:

```json
{"newCheckout": true, "search": false}
```

Top-level names starting with `$` are reserved for metadata. They are excluded from `names()` and treated as absent flags.

To work on the checkout, run `mise install`, `mise exec -- npm ci`, then `mise exec -- npm run check`. See [AGENTS.md](AGENTS.md), the [Contract](docs/contract.md), and [adoption notes](docs/method-adoption.md). Licensed under [MIT](LICENSE).
