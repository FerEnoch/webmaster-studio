import { fieldKeys, fields, type Search } from "../lib/catalog";
import Icon from "./Icon";

export default function SearchFields({ search, change }: { search: Search; change: (patch: Partial<Search>) => void }) {
  return <div className="fields">{fieldKeys.map(key => {
    const field = fields[key];
    return <label key={key}>
      <span><Icon name={key} size={17} />{field.label}</span>
      <select name={key} value={search[key]} onChange={e => change({ [key]: e.target.value })}>
        <option value="">{field.empty}</option>
        {field.items.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
      <Icon name="down" size={16} />
    </label>;
  })}</div>;
}
