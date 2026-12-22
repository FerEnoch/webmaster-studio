export default function Arrow({ down = false }: { down?: boolean }) {
  return <svg aria-hidden="true" className="arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d={down ? "M12 2V21M4 13l8 8 8-8" : "M4 20 20 4M5 4h15v15"}/>
  </svg>;
}
