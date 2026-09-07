# Brand logos

Drop transparent PNGs here to replace the text fallbacks in the "rails and
networks" strip (`src/components/BrandRow.tsx`).

Expected filenames (lowercase, `.png`, transparent background, ~120px tall):

- `bkash.png`
- `nagad.png`
- `rocket.png`
- `usdt.png`
- `tron.png`

They're referenced at runtime as `/logos/<slug>.png`, so no rebuild is needed —
just add the file and reload. Missing files fall back to a text pill.
