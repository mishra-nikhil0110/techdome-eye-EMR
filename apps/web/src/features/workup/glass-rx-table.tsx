import { formatDioptre, nearRxFrom } from '@eye-emr/shared';
import type { EyeRx, GlassRx } from '@eye-emr/shared';
import { EyeTag } from '@/components/eye-tag';

const show = (value: number | null): string => (value === null ? '' : formatDioptre(value));

export function GlassRxTable({ glassRx }: Readonly<{ glassRx: GlassRx }>) {
  return (
    <table className="w-full text-left">
      <thead>
        <tr className="border-b border-line">
          {['Eye', 'For', 'Sph', 'Cyl', 'Axis'].map((heading) => (
            <th key={heading} scope="col" className="py-1 font-medium">
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <EyeRows eye="RE" rx={glassRx.re} />
        <EyeRows eye="LE" rx={glassRx.le} />
      </tbody>
    </table>
  );
}

function EyeRows({ eye, rx }: Readonly<{ eye: string; rx: EyeRx }>) {
  const near = nearRxFrom(rx);
  const rows = [
    { use: 'Distance', sph: rx.sph, cyl: rx.cyl, axis: rx.axis },
    {
      use: 'Near',
      sph: rx.nearSph ?? near.sph,
      cyl: rx.nearCyl ?? near.cyl,
      axis: rx.nearAxis ?? near.axis,
    },
  ];
  return rows.map((row) => (
    <tr key={row.use} className="border-b border-line">
      <td className="py-1">
        <EyeTag eye={eye} />
      </td>
      <td>{row.use}</td>
      <td>{show(row.sph)}</td>
      <td>{show(row.cyl)}</td>
      <td>{row.axis}</td>
    </tr>
  ));
}
