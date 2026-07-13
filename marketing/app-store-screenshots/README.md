# SapBos App Store Screenshots

This is a small Next.js generator for exportable iPhone App Store screenshots based on the SapBos mobile flows.

## Included slides

1. Hero overview
2. Service contracts
3. Ticket details
4. Attachments
5. Summary/value slide

## Run it

```bash
cd marketing/app-store-screenshots
npm install
npm run dev
```

Then open `http://localhost:3000`, choose an App Store size, and use `Export PNG` or `Export all`.

## Notes

- The generator uses the real app icon from `src/assets/logo.png`.
- Because no device-captured PNG screens were provided, the phone interiors are recreated from your React Native screen structure for a clean marketing layout.
- Exports are named with zero-padded prefixes so they sort correctly for App Store upload workflows.
