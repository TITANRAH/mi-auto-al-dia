import type { ComponentProps } from 'react';
import { Link } from 'react-router';

export function TextLink(props: ComponentProps<typeof Link>) {
  return (
    <Link
      className="inline-block rounded-sm text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      {...props}
    />
  );
}
