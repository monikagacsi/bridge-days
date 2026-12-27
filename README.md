# Bridge Days

Find the best days to take off around public holidays. Pick a country and a number of PTO days, and Bridge Days finds the days that join public holidays and weekends into the longest breaks.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Test it

```bash
npx playwright install   # once, to get the test browsers
npm run check            # types, lint, unit tests, build and browser tests
```

`npm test` runs only the quick data and planner tests.

## How it works

| Where | What |
|---|---|
| `data/source/corrections.json` | Hand-checked countries, fixes, moved workdays and the reason for each warning |
| `scripts/build-holidays.mjs` | Combines [Nager.Date](https://date.nager.at) with the corrections into `data/holidays.json` |
| `lib/planner.ts` | Picks the breaks |
| `lib/holidays.ts` | Holidays, regions, warnings and the default year |
| `lib/bridge/` | The canvas bridge, train, Nessie and troll |
| `components/bridge-days/` | The page |

40 countries are confirmed for 2027. All other countries, and every 2028 date, show a warning.

## Yearly update

Each autumn, once governments have published their calendars:

1. Check the next year's dates. In `data/source/corrections.json`, add confirmed countries under `confirmed`, and any `fixes` and `moved` days with their source.
2. Add one more year to `YEARS` in `scripts/build-holidays.mjs`.
3. Run `npm run data`, update the tests that name specific years, and run `npm run check`.
4. Publish.

## Credits

Holiday data: Nager.Date. Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT). Typeface: Bricolage Grotesque.
