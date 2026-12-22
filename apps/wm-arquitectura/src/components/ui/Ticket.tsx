interface TicketProps {
  brand: string;
  title: string;
  code: string;
  stamp: string;
  rows: { label: string; value: string }[];
  demoNotice: string;
}

export default function Ticket({ brand, title, code, stamp, rows, demoNotice }: TicketProps) {
  return (
    <div className="wm-ticket">
      <div className="ticket-mast meta"><span>{brand}</span><span>{code}</span></div>
      <div className="ticket-title">
        <h3>{title}</h3>
        <span className="wm-ticket-stamp">{stamp}</span>
      </div>
      <dl className="quote-list">
        {rows.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <p className="ticket-note">{demoNotice}</p>
    </div>
  );
}
