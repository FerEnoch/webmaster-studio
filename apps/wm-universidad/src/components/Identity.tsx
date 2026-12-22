import type { Carrera } from '../content/universidades';
export function Mark() {
  return (
    <svg aria-hidden="true" className="monogram" viewBox="0 0 50 50" fill="currentColor">
      <path d="M0 50V30h10V10h10V0h10v10h10v20h10v20H40V40H10v10zm20-20h10V10H20z" fillRule="evenodd" />
    </svg>
  );
}
export default function Identity() {
  return (
    <span className="signature">
      <Mark />
      <span>
        Universidad
        <br />
        Alta
      </span>
    </span>
  );
}
export function Discipline({ degree: c }: { degree: Carrera }) {
  const paths: Record<string, string> = {
    IS: 'M14 14H42V42H14Z M42 28H78V14H106V42H78V28 M28 42V83H78V69H106V97H78V83',
    DG: 'M14 14H106V106H14Z M14 42H106 M14 78H106 M42 14V106 M78 14V106 M14 106L106 14',
    AF: 'M46 12H74V36H46Z M60 36V58 M18 80V58H102V80 M60 58V80 M6 80H30V104H6Z M48 80H72V104H48Z M90 80H114V104H90Z',
    PS: 'M60 10A36 36 0 1 0 60 82A36 36 0 1 0 60 10M42 38A36 36 0 1 0 42 110A36 36 0 1 0 42 38M78 38A36 36 0 1 0 78 110A36 36 0 1 0 78 38',
    CP: 'M12 14H108V106H12Z M12 37H108 M12 60H108 M12 83H108 M34 14V106 M74 14V106 M83 48H99 M83 72H99 M83 94H99',
    TA: 'M60 8L104 34V84L60 110L16 84V34Z M60 8V60M16 84L60 60L104 84 M16 34L60 60L104 34 M60 110V60 M38 21V47L82 72V97',
  };
  return (
    <svg className="discipline" viewBox="0 0 120 120" aria-hidden="true">
      <path d={paths[c.code]} fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}
