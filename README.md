# Your Project's Title...
Your project's description...

## Environments
- Preview: https://main--ecommerce-eds--aravindbalaji-adb.aem.page/
- Live: https://main--ecommerce-eds--aravindbalaji-adb.aem.live/

## Documentation

Before using the aem-boilerplate, we recommend you to go through the documentation on https://www.aem.live/docs/ and more specifically:
1. [Developer Tutorial](https://www.aem.live/developer/tutorial)
2. [The Anatomy of a Project](https://www.aem.live/developer/anatomy-of-a-project)
3. [Web Performance](https://www.aem.live/developer/keeping-it-100)
4. [Markup, Sections, Blocks, and Auto Blocking](https://www.aem.live/developer/markup-sections-blocks)

## Installation

```sh
npm i
```

## Linting

```sh
npm run lint
```

## Local development

1. Create a new repository based on the `aem-boilerplate` template
1. Add the [AEM Code Sync GitHub App](https://github.com/apps/aem-code-sync) to the repository
1. Install the [AEM CLI](https://github.com/adobe/helix-cli): `npm install -g @adobe/aem-cli`
1. Start AEM Proxy: `aem up` (opens your browser at `http://localhost:3000`)
1. Open the `ecommerce-eds` directory in your favorite IDE and start coding :)


design-system/
├── tokens/          → colors, typography, spacing, radius
├── components/      → buttons, forms, links
└── utilities/       → reusable layout/helper classes


── design-system/
│   ├── tokens/
│   │   ├── colors.css
│   │   ├── typography.css
│   │   ├── spacing.css
│   │   ├── radius.css
│   │   └── shadows.css
│   ├── components/
│   │   ├── buttons.css
│   │   ├── forms.css
│   │   └── links.css
│   └── utilities/
│       ├── layout.css
│       └── utilities.css



# Accordion Block

## Author Guidelines

- **Block name:** `accordion`
- Add an **Accordion Title**.
- Below the title, add a **2-column content row**:
  - **Column 1:** Image
  - **Column 2:** Description / Content
- Repeat the same structure for each accordion item.

## Example

| Accordion |
|---|
| iphone arrow |

| Image | Content |
|---|---|
| iPhone Image | iphone17 |

| oneplus arrow |

| Image | Content |
|---|---|
| OnePlus Image | oneplus |

## Structure

Title → Image + Content → Title → Image + Content

## Notes

- Every title must have a content row.
- Keep the image in the first column.
- Keep the description/content in the second column.
- Preview the accordion before publishing.