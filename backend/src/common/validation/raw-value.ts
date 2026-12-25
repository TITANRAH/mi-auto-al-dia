import { Transform } from 'class-transformer';

export function RawValue(): PropertyDecorator {
  return Transform(
    ({ obj, key }: { obj: Record<string, unknown>; key: string }) => obj[key],
  );
}
