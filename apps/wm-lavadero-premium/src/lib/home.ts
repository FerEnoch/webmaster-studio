export const ritualChapters = [
  {
    label: 'Recepción',
    beats: [
      {
        id: 'forma',
        title: 'La forma',
        detail: 'En el box, la luz rasante ayuda a revisar el capó y los guardabarros antes del lavado.',
      },
    ],
  },
  {
    label: 'Lavado y protección',
    beats: [
      {
        id: 'superficie',
        title: 'La superficie',
        detail: 'El Signature comienza con espuma activa para aflojar la suciedad. El lavado se termina a mano con un guante de microfibra.',
      },
      {
        id: 'proteccion',
        title: 'La protección',
        detail: 'El Integral protege la carrocería con cera de carnauba. El Cerámica suma corrección de marcas superficiales y sellado cerámico.',
      },
      {
        id: 'cristales',
        title: 'Los cristales',
        detail: 'Después del enjuague, el aire filtrado seca la carrocería sin contacto. Los vidrios reciben un repaso final.',
      },
    ],
  },
  {
    label: 'Revisión y entrega',
    beats: [
      {
        id: 'resultado',
        title: 'El resultado',
        detail: 'La revisión final se hace bajo una luz amplia. El turno incluye café de especialidad durante la espera.',
      },
    ],
  },
] as const;

export const ritualBeats = ritualChapters.flatMap((chapter) => [...chapter.beats]);