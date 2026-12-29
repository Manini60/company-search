# Company search

A search page over 600 made-up companies. Finds them by name, former name or company number, including spelling mistakes.

## Run
    python3 -m http.server 8000     # then open http://localhost:8000
    npm test                        # search logic tests (Node 18+)

## How it works
`js/csv.js` reads the data, `js/normalise.js` cleans text, `js/match.js` compares words,
`js/search.js` ranks results, `js/app.js` and `js/render.js` draw the page.

## Ranking
1. How well the text matches
2. Current name before former name
3. Active before inactive (Strike Off, Under Liquidation, Amalgamated)
4. Newest incorporation, then company number

## Limits
- Heavily distorted or sound-alike spellings (for example "Cavery") are not matched.
- Search runs in the browser. Millions of records would need a server-side search.
- The data has no reason or date for a status change, so none is shown.
