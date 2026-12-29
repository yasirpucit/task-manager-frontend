Also check, for React:

- hooks rules: no hooks in conditions or loops;
- correct `useEffect` dependencies and no infinite loops;
- stable `key` props in lists;
- no state that could be derived, no obvious needless re-renders;
- API calls only through `src/api/`, never `fetch` or axios in pages or components.
