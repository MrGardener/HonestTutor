import type { PetForm, PetMood, PetSpecies } from '../../pet/species';
import { renderPet } from './pet-art/render';

export interface PetArtProps {
  species: PetSpecies;
  mood: PetMood;
  form: PetForm;
  /** CSS pixel size of the square drawing (default 200) */
  size?: number;
  /** Accessible description, e.g. "Capitán the capybara, Ancient Sage, happy" */
  label: string;
}

/** Original inline-SVG pet artwork. The markup is built from static shapes only (no user input). */
export function PetArt({ species, mood, form, size = 200, label }: PetArtProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label={label}
      dangerouslySetInnerHTML={{ __html: renderPet(species, mood, form) }}
    />
  );
}
