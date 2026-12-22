import { appUrl } from './urls';
import type { Carrera, Modalidad } from '../content/universidades';
export const admissionLink = (degree: Carrera, mode?: Modalidad, section = 'admision') =>
  appUrl(
    '/admision?carrera=' +
      degree.id +
      (mode && degree.modalidades.includes(mode) ? '&modalidad=' + mode : '') +
      '#' +
      section,
  );
export const detailLink = (degree: Carrera) => appUrl('/carreras?carrera=' + degree.id + '#buscador');
export const localPhoto = (file: string) => appUrl('/images/' + file + '.jpg');
