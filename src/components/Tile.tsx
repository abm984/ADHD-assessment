export default function Tile({ label, value }: { label: string; value: string | number }) {
  return <div className="tile"><div className="v">{value}</div><div className="l">{label}</div></div>;
}
