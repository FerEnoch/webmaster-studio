import { useEffect, useState } from "react";
import { FAVORITES_EVENT, readFavorites, useFavorites } from "../lib/favorites";
import { appUrl } from "../lib/urls";
import Icon from "./Icon";

export default function FavoritesLink() {
  const list = useFavorites();
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let total = readFavorites().length;
    let timer: number;
    const update = (event: Event) => {
      const count = readFavorites().length;
      if (event.type === "storage" || event.type === "pageshow") { total = count; return; }
      setNotice(event.type !== FAVORITES_EVENT ? "El navegador bloqueó el guardado."
        : count > total ? "Guardado solo en este navegador" : "Se quitó de favoritos");
      total = count;
      clearTimeout(timer);
      timer = window.setTimeout(() => setNotice(""), 3200);
    };
    const events = [FAVORITES_EVENT, "estudio-real-state:storage-error", "storage", "pageshow"];
    events.forEach((name) => window.addEventListener(name, update));
    return () => {
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, update));
    };
  }, []);
  return <>
    <a className="saved-link" href={appUrl("/propiedades?favs=1")} aria-label={`Favoritos (${list.length})`}>
      <Icon name="heart" /><span>Favoritos</span><b>{list.length}</b>
    </a>
    <p className="notice" role="status">{notice}</p>
  </>;
}
