# The Hono package root resolves to ES modules under `import`

`@tabler/icons-hono` has a package layout of its own (`hono`): the files and subpaths of the `default` layout, but a root entry declared as `import` → ES modules, `require` → CommonJS, without the `node` condition that keeps the root of React, Preact, Vue and Astro on CommonJS in Node (see 0001).

Hono 4 ships separate CommonJS and ES module builds, each with its own `hono/jsx`. An application written as ES modules gets the ES build; with a CommonJS root the icons would get the other one, and an element made by one copy is not an element to the other. Plain icons still rendered, because the foreign element is turned into a string, but anything asynchronous inside the icon failed: a class made with `css` from `hono/css` ended in a failed render. Hono 5 is ES modules only and has no second copy.

0001 keeps the root on CommonJS because existing users of the older packages load it that way; a new package has no such users, and the root is decided before the first release because afterwards it is part of the package contract. The cost is the one 0001 names: `import` of the root in Node loads one ES module per icon, about half a second for 7000 modules. Per-icon imports (`@tabler/icons-hono/icons/*`) avoid it.

We chose a layout of its own over a flag in the `default` layout so that the `exports` map each of the four older packages must declare stays a single literal. Revisit this when a major release moves the `default` layout to the same root: the `hono` layout can then be removed.
