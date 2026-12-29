# FileSure Company Search

Find the right company, even when you don't type its name the way it is registered.

**Live page:** [https://manini60.github.io/company-search/](https://manini60.github.io/company-search/)

A take-home project using 600 made-up companies. It is built for CAs, lawyers and business owners who need to find one company and confirm it is the right one.

## Try these

| Type this | What it shows |
|---|---|
| `Kaveriya Trading` | Companies with the same or nearly the same name |
| `Kaveria Tradng` | Spelling mistakes are forgiven |
| `kaveriya trdng` | Skipped vowels are understood |
| `Everline Foods` | A match on a former name |
| `X63241UP2023PTC100000` | A company number with one wrong character |

## Features

- Search by current name, former name or company number
- Filter by state and by Active or Inactive status, with or without a search
- Status, state, incorporation date and company number on every result, to tell similar companies apart
- "View details" for paid-up capital and the full record
- Clear messages for empty, short, too long and unmatched searches
- Shareable links: the search and filters are saved in the page address
- Works on phones and laptops

## The problem in the data

The 600 companies have only 424 distinct names, and many former names are also another company's current name. Finding a match is only half the job. The page also has to help you pick the right one.

## How matching works

1. Text is cleaned: lowercase, no punctuation, "Pvt" and "Ltd" written in full.
2. Common words (Private, Limited, LLP, India) are not required when searching for distinctive name words.
3. Each typed word is compared with the words of a name:
   - Exact or half-typed
   - Spelling mistakes: none up to 3 letters, 1 for 4 to 7, 2 for 8 or more
   - Special cases: swapped letters in 3-letter words and skipped vowels
4. Company numbers match exactly, by part (5 or more characters), or with one mistake if nearly the whole number is typed.

## Order of results

1. How well the text matches
2. Current name before former name
3. Active before inactive (Strike Off, Under Liquidation, Amalgamated)
4. Newest incorporation
5. Company number

Match quality comes first, so a loosely matching Active company never appears above an exact match.

## Decisions

- **Own search logic instead of Fuse.js:** The ranking follows strict rules that are easier to control and explain this way.
- **No framework or build step:** Plain HTML, CSS and JavaScript, hosted on GitHub Pages.
- **Exact status shown:** "Inactive" is only a filter, because liquidation and strike off mean different things.
- **A list, not a table:** It reads well on a phone.

## Project structure

```
index.html          Page structure
css/styles.css      Layout, colours and phone styles
js/csv.js           Reads the data
js/normalise.js     Cleans text
js/match.js         Compares two words
js/search.js        Finds, filters and ranks
js/app.js           Connects the page to the search
js/render.js        Draws each result
js/format.js        Dates and rupee amounts
js/glow.js          Background effect
data/companies.csv  600 made-up companies
tests/              Search and display tests
```

## Run it locally

```bash
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000).

To run the tests (Node.js 18 or newer):

```bash
npm test
```

All 17 automated tests pass, covering search logic, ranking, filtering, typo tolerance and company result rendering.

## Limitations

- Sound-alike or badly distorted spellings, such as "Cavery", are not reliably matched.
- Fuzzy matching allows a maximum of one character error in a nearly complete company number, reducing the risk of incorrect company identification.
- Search runs in the browser. Millions of records would need a search service on a server.
- The data gives no reason or date for a status change, so none is shown.
- The logo is loaded from filesure.in.

## Development and Testing

The project was developed iteratively using AI-assisted development, with continuous testing, feedback and improvements.

One mistake worth noting: paid-up capital was blank because the code used the wrong column name. The search tests passed because none of them checked what the page displayed. A regression test now covers this and verifies the generated company details for all 600 records.

AI conversation records are provided separately as part of the assessment submission.
