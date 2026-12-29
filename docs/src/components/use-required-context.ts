import { use, type Context } from 'react';

export function useRequiredContext<T>(context: Context<T | null>) {
  const value = use(context);
  if (value === null) throw new Error('Render this component inside its Root.');
  return value;
}
