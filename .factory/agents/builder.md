- Before creating something new, look in `src/components/` (`common/` for shared pieces, `ui/` for
  the shadcn/ui primitives) and `src/hooks/`. Style with Tailwind and the tokens in `src/index.css`.
- All API calls go through `src/api/`, which uses `axiosClient`. Never call `fetch` or axios directly
  from pages or components.
- The API is a separate repository. Use only the endpoints and fields in `src/api/` and `src/types/`.
  If the spec needs others, return status `blocked` and describe the backend change required.
