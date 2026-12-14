// Published as a Client Component: rollup drops module-level directives, so
// the build puts `'use client'` on this module of the ES build instead (see
// `clientModules` in package.recipe.mjs).

import * as React from 'react';
import { IconsContext } from './context';
import type { IconsProviderProps } from './types';

/**
 * Sets the default `size`, `color`, `stroke` and `className` of every icon
 * rendered below it. Props passed to an icon still win over the provider, and
 * providers can be nested: the nearest one applies.
 *
 * The provider is a Client Component. It reaches icons rendered in Client
 * Components; icons rendered directly in a Server Component have no access to
 * context and keep their built-in defaults.
 */
export const IconsProvider = ({ children, size, color, stroke, className }: IconsProviderProps) => {
  if (!IconsContext) {
    throw new Error(
      '@tabler/icons-react: IconsProvider needs React context, which is not available here. ' +
        'Render it from a Client Component (a module marked with "use client").',
    );
  }

  const value = React.useMemo(
    () => ({ size, color, stroke, className }),
    [size, color, stroke, className],
  );

  return React.createElement(IconsContext.Provider, { value }, children);
};

IconsProvider.displayName = 'IconsProvider';
