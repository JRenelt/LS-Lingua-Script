export const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "de", name: "German" },
  { code: "fr", name: "French" },
  { code: "es", name: "Spanish" },
  { code: "it", name: "Italian" },
  { code: "pt", name: "Portuguese" },
  { code: "nl", name: "Dutch" },
  { code: "ru", name: "Russian" },
  { code: "la", name: "Latin" },
  { code: "el", name: "Greek" },
  { code: "sv", name: "Swedish" },
  { code: "pl", name: "Polish" },
  { code: "tr", name: "Turkish" },
  { code: "ja", name: "Japanese" },
  { code: "zh", name: "Chinese" },
  { code: "ar", name: "Arabic" },
];

export const langNameToCode = (name) =>
  LANGUAGES.find((l) => l.name === name)?.code || "en";

export const SAMPLE_TEXTS = [
  {
    lang: "English",
    title: "The Lighthouse Keeper",
    text: "The old keeper climbed the winding stairs every evening. He lit the great lamp and watched the restless sea below. Sailors far away trusted his steady light to guide them safely home through the darkness.",
  },
  {
    lang: "French",
    title: "Le Petit Marché",
    text: "Chaque matin, la vieille dame ouvrait sa boutique près de la place. Elle vendait du pain frais et des fleurs colorées. Les enfants passaient en riant sur le chemin de l'école.",
  },
  {
    lang: "German",
    title: "Der Wald im Herbst",
    text: "Im Herbst wird der Wald ganz still und golden. Die Blätter fallen langsam zu Boden und der Wind trägt ihren Duft davon. Ein Reh steht wachsam zwischen den alten Bäumen.",
  },
  {
    lang: "Spanish",
    title: "El Viaje en Tren",
    text: "El tren avanzaba lentamente por las montañas verdes. Desde la ventana, la niña observaba los pueblos pequeños y los ríos brillantes. El aire fresco olía a pino y a libertad.",
  },
];
