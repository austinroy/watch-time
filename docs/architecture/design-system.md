# Design System & Layout

Watch Time uses the **Obsidian Kinetic** dark design system, styled with Vanilla CSS and using the Geist typography family. 

## Vibe & Theme
The application uses a nocturnal dark scheme tailored for high-fidelity media tracking:
- **Background**: Nocturnal Dark Blue (`#0b1326`)
- **Primary Color**: Indigo Accent (`#6366f1`)
- **Secondary Color**: Sunset Orange (`#f97316`)
- **Tertiary Color**: Emerald Green (`#10b981`)
- **Card Surfaces**: Low contrast container shapes (`#171f33`, `#131b2e`)

## Key Brand Assets
- **Logo**: A custom SVG film strip icon is packaged as a reusable React component (`Logo.tsx`).
- **Typography**: The Geist font is loaded dynamically via Google Fonts.
- **Icons**: Google Material Symbols Outlined is utilized for intuitive menu and stat layouts.

## Shell Layout
For authenticated routes (`/dashboard`, `/import`), a wrapper frame component (`DashboardLayout.tsx`) manages page-level layouts:
- **SideNavBar (Left)**: Houses logo headers, client profile avatars, core navigational triggers, and logout forms. Hidden on mobile screens.
- **TopHeader (Top)**: Controls responsive canvas expansion, system status syncing, search controls, and notification triggers.
- **Canvas (Center)**: Flexes dynamically between grid layouts (Bento cards, horizontal scrolllists, timeline items, dropzone columns).
- **Mobile BottomNav (Bottom)**: Fixed menu bar providing easy accessibility targets for mobile viewport widths.

## Accessibility (A11y)
The application ensures semantic HTML validation and maintains a **100/100 score in React Doctor tests**:
- Interactive roles (`role="button"`) and keyboard indexes (`tabIndex={0}`) are attached to all click-aware elements.
- Accessible focus outline triggers are configured across active input forms and buttons.
