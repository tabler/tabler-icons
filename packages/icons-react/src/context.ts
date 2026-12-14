import * as React from 'react';
import type { IconsConfig } from './types';

const EMPTY_CONFIG: IconsConfig = {};

/**
 * Defaults shared with the icons below an `IconsProvider`.
 *
 * `createContext` is read off the namespace and may be missing: the
 * `react-server` build of React, which React Server Components resolve to,
 * does not have it (nor does React before 16.3). There the context is `null`
 * and icons render with their built-in defaults, exactly as they did before
 * the provider existed. Importing `createContext` by name, or calling it
 * unconditionally, would make every icon unusable in a Server Component.
 */
export const IconsContext: React.Context<IconsConfig> | null =
  typeof React.createContext === 'function' ? React.createContext(EMPTY_CONFIG) : null;

/**
 * The configuration of the nearest `IconsProvider`, or an empty object when
 * there is none or the environment has no context.
 *
 * Whether the hook is called depends only on the React build the module was
 * loaded with, so it is the same on every render.
 */
export const useIconsConfig = (): IconsConfig =>
  IconsContext ? React.useContext(IconsContext) : EMPTY_CONFIG;
