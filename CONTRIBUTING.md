# Contributing to ElementCraft

Thank you for your interest in contributing to **ElementCraft**! Whether you want to expand the chemical reaction library, refine physical constants for the 118 elements, improve accessibility, or report a bug, pull requests are warmly welcome.

---

## Adding New Chemical Reactions

All virtual lab reactions live in `src/data/reactionsData.ts` inside the `REACTIONS` array. Each entry follows the `ChemicalReaction` TypeScript interface:

```ts
{
  id: 'mg-hcl',                        // Unique lowercase slug
  formula: 'MgCl₂ + H₂',              // Primary product formula (use Unicode subscripts)
  name: 'Magnesium + Hydrochloric Acid',
  category: 'Redox',                   // Synthesis | Acid-Base | Combustion | Alkali-Water | Decomposition | Redox | Organic | Industrial
  reactants: { Mg: 1, H: 2, Cl: 2 },   // Exact stoichiometric elemental atom counts
  reagentRecipe: { Mg: 1, HCl: 2 },    // Optional direct reagent shortcut recipe
  equation: 'Mg(s) + 2 HCl(aq) → MgCl₂(aq) + H₂(g)↑',
  minTempK: undefined,                 // Optional minimum Bunsen burner temperature (298 - 3000 K)
  requiresSpark: false,                // Optional: true if Spark Igniter is required
  requiresCatalyst: false,             // Optional: true if Catalyst toggle must be enabled
  ph: 3.5,                             // Resulting mixture pH (0.0 - 14.0) or null
  productState: 'Aqueous',             // Solid | Liquid | Gas | Aqueous
  liquidColor: '#BAE6FD',              // Hex tint for the virtual flask liquid
  particleColor: '#FFFFFF',            // Hex color for bubbles / smoke / crystals
  effect: 'bubbles',                   // bubbles | glow | smoke | precipitate | color-shift | explosion | spark-flash | vapor
  isExothermic: true,
  isExplosive: false,                  // Set true only for genuinely violent/pyrophoric reactions
  enthalpyLabel: 'ΔH = −467 kJ/mol',
  explanation: 'Concise, scientifically accurate explanation of why the reaction occurs.',
  hint: 'Short clue displayed in the Discovery Log when locked.',
  realWorldUse: 'Real-world industrial, biological, or laboratory application.'
}
```

### Scientific Quality Checklist

Before opening a PR with new reactions or element data:

1. **Balanced Stoichiometry**: Verify that `reactants` matches the elemental ratio of your `equation`.
2. **Accurate Activation Conditions**: Include `minTempK`, `requiresCatalyst`, or `requiresSpark` when real chemistry demands activation energy.
3. **Avoid Duplicate Reactant Keys**: Confirm no existing reaction uses the exact same `reactants` composition under the same activation conditions.
4. **Build & Type Check**: Run `npm run lint` and `npm run build` locally to ensure zero TypeScript or bundler errors.

---

## Reporting Bugs

Please open a GitHub Issue including:

- A clear summary of the unexpected behavior or scientific inaccuracy.
- Steps to reproduce (e.g., exact atoms added, temperature slider value, browser/device).
- Expected vs. actual result.

---

## Submitting a Pull Request

1. Fork the repository and create a feature branch: `git checkout -b feat/add-copper-reactions`.
2. Make focused, well-commented changes.
3. Run `npm run lint && npm run build`.
4. Commit using clear messages and open a Pull Request describing your changes.
