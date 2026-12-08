/** The pets a person can adopt. Order = order shown on the "Choose your pet" screen. */
export type PetSpecies =
  | 'capybara' | 'raccoon' | 'snake' | 'owl' | 'cat' | 'dog' | 'turtle' | 'dragon' | 'fox' | 'bunny'
  | 'penguin' | 'panda' | 'frog' | 'axolotl' | 'hedgehog' | 'koala' | 'sloth' | 'parrot' | 'llama' | 'otter';

export type PetMood = 'ghost' | 'dirty' | 'sad' | 'hungry' | 'happy' | 'loved';
export type PetForm = 'baby' | 'grown' | 'sage' | 'wizard';

export interface SpeciesInfo {
  id: PetSpecies;
  /** English name of the animal */
  label: string;
  /** Default pet name (Spanish) */
  defaultName: string;
}

export const SPECIES: SpeciesInfo[] = [
  { id: 'capybara', label: 'Capybara', defaultName: 'Capitán' },
  { id: 'raccoon', label: 'Raccoon', defaultName: 'Víctor' },
  { id: 'snake', label: 'Snake', defaultName: 'Spaghetti' },
  { id: 'owl', label: 'Owl', defaultName: 'Pluma' },
  { id: 'cat', label: 'Cat', defaultName: 'Michi' },
  { id: 'dog', label: 'Dog', defaultName: 'Canelo' },
  { id: 'turtle', label: 'Turtle', defaultName: 'Tortu' },
  { id: 'dragon', label: 'Dragon', defaultName: 'Chispa' },
  { id: 'fox', label: 'Fox', defaultName: 'Rubí' },
  { id: 'bunny', label: 'Bunny', defaultName: 'Copito' },
  { id: 'penguin', label: 'Penguin', defaultName: 'Pingo' },
  { id: 'panda', label: 'Panda', defaultName: 'Bambú' },
  { id: 'frog', label: 'Frog', defaultName: 'Sapito' },
  { id: 'axolotl', label: 'Axolotl', defaultName: 'Axel' },
  { id: 'hedgehog', label: 'Hedgehog', defaultName: 'Púas' },
  { id: 'koala', label: 'Koala', defaultName: 'Kiko' },
  { id: 'sloth', label: 'Sloth', defaultName: 'Calma' },
  { id: 'parrot', label: 'Parrot', defaultName: 'Paco' },
  { id: 'llama', label: 'Llama', defaultName: 'Lola' },
  { id: 'otter', label: 'Otter', defaultName: 'Nina' },
];

export const speciesInfo = (id: PetSpecies): SpeciesInfo => SPECIES.find((s) => s.id === id) ?? SPECIES[0];
