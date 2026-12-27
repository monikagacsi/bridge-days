# Bridge Days

Find the best days to take off around public holidays.

**[Open Bridge Days](https://monikagacsi.github.io/bridge-days/)**

Choose your country and how many PTO days you have. Bridge Days shows which days to take off so that public holidays and weekends join up into longer breaks. In Hungary in 2027, for example, 20 PTO days become 46 days off.

![The year 2027 standing on a brick bridge, with the country, year and PTO controls above it](docs/screenshots/year.png)

Bridge Days is a website, so there is nothing to install to use it. It works in the browser on computers, tablets and phones.

## How to use it

### 1. Choose your country

The site opens on a grey bridge and one question. Search for your country, or accept the suggestion based on your time zone. Your choice is remembered on your device for next time.

![The opening screen: a grey bridge and the question "I work in", with a country menu](docs/screenshots/opening.png)

### 2. Set your PTO days

Use the bar at the top to change:

- **Country**
- **Region**, shown only where holidays differ within a country, such as Germany or Spain
- **Year**
- **PTO days**, from 0 to 40

### 3. See your best breaks

Scroll through the months to see the suggested days, how long each break is and how many PTO days it costs. Select any workday to plan your own days off, or select all the suggested ones at once.

![August 2027 in Hungary: four suggested days before a Friday holiday make nine days off](docs/screenshots/month.png)

| Colour | Meaning |
|---|---|
| Light blue | Weekend |
| Red | Public holiday |
| Yellow, with an arch | Suggested day off |
| Dark blue, with a tick | Day you selected |
| Dashed red border | Weekend day that is worked, in countries that move workdays |

Prefer an overview? Switch to **Whole year**.

![All twelve months on one screen](docs/screenshots/whole-year.png)

### 4. Reach the other side

The bridge falls apart as you start scrolling and rebuilds brick by brick. At the end it clicks shut, and you see your totals for the year. Stay a moment to see who turns up.

![The finished bridge with a steam train crossing it and five totals above](docs/screenshots/ending.png)

### On a phone

<p>
  <img src="docs/screenshots/phone-year.png" alt="The opening of the calendar on a phone" width="260">
  <img src="docs/screenshots/phone-month.png" alt="August on a phone, with holiday names listed above the days" width="260">
</p>

## How reliable are the dates?

204 countries and territories are available for 2027 and 2028.

- **40 European countries have been checked for 2027.** Their dates were compared across three sources, and differences were settled with official or published calendars where possible.
- **Everywhere else, and all of 2028, shows a warning** that explains why the dates aren't confirmed.

Governments can still change holidays, so check with your employer before you book.

## Built with

| Tool | Used for |
|---|---|
| [Next.js 16](https://nextjs.org) and [React 19](https://react.dev) | The website |
| [TypeScript](https://www.typescriptlang.org) | All of the site's code |
| CSS and [Tailwind CSS 4](https://tailwindcss.com) | Styling: custom CSS on top of Tailwind's base styles |
| HTML Canvas | The bridge, train and visitors, drawn in code without an animation library |
| [Phosphor Icons](https://phosphoricons.com) and [flag-icons](https://github.com/lipis/flag-icons) | Icons and flags |
| [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque) | Typeface |
| [Nager.Date](https://date.nager.at) | Public holiday data, with corrections |
| [Vitest](https://vitest.dev) | Tests for the dates and suggestions |
| [Playwright](https://playwright.dev) and [axe](https://github.com/dequelabs/axe-core) | Browser and accessibility tests |

The site is hosted on GitHub Pages. There is no database, account, tracking or cookies. Everything is calculated in the browser.

## Run it on your computer

You only need this to change the code. It requires [Node.js](https://nodejs.org) version 24 or 26.

```bash
git clone https://github.com/monikagacsi/bridge-days.git
cd bridge-days
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site for development |
| `npm run build` | Builds the finished site |
| `npm start` | Runs the finished site after a build |
| `npm test` | Runs the date and suggestion tests |
| `npm run test:e2e` | Runs the browser tests, after a build |
| `npm run check` | Runs every check, including the build |
| `npm run data` | Downloads the holidays again and applies the corrections |

Before running the browser tests for the first time, install the test browsers:

```bash
npx playwright install
```

### Where things are

| Folder | Contents |
|---|---|
| `app/` | Page, layout and styles |
| `components/bridge-days/` | Controls, calendar and totals |
| `lib/planner.ts` | Works out the best breaks |
| `lib/bridge/` | Draws and animates the bridge |
| `data/` | Holiday dates, corrections and their sources |
| `tests/` | Unit and browser tests |

### Tests

264 tests cover the holiday dates, the suggestions, the site in Chrome, Firefox and Safari's browser engine, layouts from 320 to 1440 pixels wide, keyboard use and accessibility.

## Yearly update

The site switches to the next year on 1 November. Each autumn, once governments have published their calendars:

1. Check the next year's dates, then add the confirmed countries, corrections and sources to `data/source/corrections.json`.
2. Add another year to `YEARS` in `scripts/build-holidays.mjs`.
3. Run `npm run data`, update the tests that name specific years, and run `npm run check`.
4. Push to `main`. GitHub tests, builds and publishes the site automatically.
