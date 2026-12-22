import { useRef, useState } from "react";
import { imagePath, imageSrcSet } from "../lib/paths";
import { usePhotograph, useSwipe } from "../lib/motion";
import Icon from "./Icon";

type GalleryImage = { imagen: string; alt: string; titulo: string };

export default function DetailGallery({ images, propertyTitle, slug }: { images: GalleryImage[]; propertyTitle: string; slug: string }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const count = images.length;
  const current = images[index];
  const { imagen, alt, titulo } = current;
  const change = (delta: number) => setIndex(i => (i + count + delta) % count);
  const swipe = useSwipe(change);
  const photo = usePhotograph(imagen, images[(index+1)%count].imagen);
  const src = { src:imagePath(imagen,1600), srcSet:imageSrcSet(imagen), alt };
  const counter = `${titulo} · ${index+1} de ${count}`;
  return (
    <div data-gallery onKeyDown={(e) => {
      if (!e.altKey && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); change(e.key === "ArrowRight" ? 1 : -1); }
    }}>
      <button className="gallery-cover" ref={opener} data-gallery-open aria-label={`Ampliar fotografía de ${propertyTitle}`}
        style={{viewTransitionName:`photo-${slug}`}} onClick={() => { setOpen(true); modal.current?.showModal(); }} {...swipe}>
        <img key={imagen} ref={photo} {...src} sizes="(max-width:900px) 100vw, 58vw" fetchPriority="high" data-gallery-cover data-detail-cover data-local-image />
        <span><Icon name="expand" />Ampliar</span>
      </button>
      <div className="gallery-bar" data-gallery-nav>
        {count > 1 && <button data-gallery-prev aria-label="Foto anterior" className="circle prev" onClick={() => change(-1)}><Icon name="arrow" /></button>}
        <p aria-live="polite" data-gallery-counter>{counter}</p>
        {count > 1 && <button data-gallery-next aria-label="Foto siguiente" className="circle" onClick={() => change(1)}><Icon name="arrow" /></button>}
      </div>
      <dialog className="lightbox dark" data-lightbox ref={modal} aria-label={`Galería de ${propertyTitle}`}
        onClose={() => { setOpen(false); opener.current?.focus({preventScroll:true}); }}>
        {open && <>
          <div className="lightbox-head"><p aria-live="polite">{counter}</p>
            <button data-lightbox-close className="circle" aria-label="Cerrar vista ampliada" onClick={() => modal.current?.close()}><Icon name="close" /></button>
          </div>
          <div className="lightbox-body" {...swipe}>
            {count > 1 && <button className="circle prev" aria-label="Foto anterior" onClick={() => change(-1)}><Icon name="arrow" /></button>}
            <img {...src} sizes="100vw" data-lightbox-image />
            {count > 1 && <button className="circle" aria-label="Foto siguiente" onClick={() => change(1)}><Icon name="arrow" /></button>}
          </div>
          <div className="miniatures" role="group" aria-label="Miniaturas de la galería">
            {images.map((item,i) => <button key={item.imagen} data-gallery-thumb={item.imagen}
              aria-label={`Ver ${item.titulo} (${i+1} de ${count})`} aria-pressed={index === i} onClick={() => setIndex(i)}>
              <img src={imagePath(item.imagen,480)} alt="" />
            </button>)}
          </div>
        </>}
      </dialog>
    </div>
  );
}
