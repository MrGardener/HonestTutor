import { useEffect, useRef, useState } from 'preact/hooks';
import { SPECIES, speciesInfo, type PetSpecies } from '../../pet/species';
import { computePetStatus, FORM_TITLE, MOOD_LABEL, minutesLabel, moodMessage, petLabel, titledName } from '../../pet/state';
import { useApp } from '../context';
import { TopBar } from '../components/TopBar';
import { BigButton } from '../components/BigButton';
import { PetArt } from '../components/PetArt';

const MAX_NAME = 20;

function Chooser() {
  const { updateSettings, go } = useApp();
  const [species, setSpecies] = useState<PetSpecies | null>(null);
  const [name, setName] = useState('');

  if (!species) {
    return (
      <div class="screen">
        <TopBar title="Choose your pet" />
        <p class="muted">Your pet grows when you practice. Pick one to adopt.</p>
        <div class="pet-grid">
          {SPECIES.map((s) => (
            <button
              key={s.id}
              type="button"
              class="pet-choice"
              onClick={() => {
                setSpecies(s.id);
                setName(s.defaultName);
              }}
            >
              <span aria-hidden="true">
                <PetArt species={s.id} mood="happy" form="baby" size={72} label={`${s.label}`} />
              </span>
              <span class="pet-choice-name">{s.defaultName}</span>
              <span class="pet-choice-animal muted small">{s.label}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const info = speciesInfo(species);
  const clean = name.trim();
  const adopt = async () => {
    if (!clean) return;
    await updateSettings({ pet: { species, name: clean, adoptedAt: new Date().toISOString() } });
    go('/pet', { replace: true });
  };
  return (
    <div class="screen">
      <TopBar title={`Adopt a ${info.label.toLowerCase()}`} />
      <div class="pet-stage">
        <PetArt species={species} mood="happy" form="baby" size={160} label={`${info.label}, baby, happy`} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void adopt();
        }}
      >
        <label class="field" for="pet-name">
          Name your pet
        </label>
        <input id="pet-name" type="text" maxLength={MAX_NAME} value={name} onInput={(e) => setName(e.currentTarget.value)} autocomplete="off" />
        <div class="stack" style={{ marginTop: '16px' }}>
          <button type="submit" class="btn btn-primary btn-big btn-block" disabled={!clean}>
            Adopt {clean || 'your pet'}
          </button>
          <BigButton block onClick={() => setSpecies(null)}>
            Choose a different animal
          </BigButton>
        </div>
      </form>
    </div>
  );
}

const ARTICLE = { sage: 'an Ancient Sage', wizard: 'a Mighty Wizard', grown: 'grown up', baby: 'a baby' } as const;

export function PetScreen() {
  const { settings } = useApp();
  if (!settings.pet) return <Chooser />;
  return <PetHome />;
}

function PetHome() {
  const { settings, go, toast } = useApp();
  const pet = settings.pet!;
  const [now, setNow] = useState(() => new Date());
  const [hearts, setHearts] = useState(0);
  const heartTimer = useRef<number>();

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30_000);
    return () => {
      window.clearInterval(t);
      window.clearTimeout(heartTimer.current);
    };
  }, []);

  const status = computePetStatus(settings.studyLog, settings.dailyGoalMin, pet.adoptedAt, now, settings.reminderHour);
  const label = petLabel(pet, status);
  const done = minutesLabel(status.todaySeconds);
  const goal = minutesLabel(status.goalSeconds);
  const next = status.nextForm;
  const overMinutes = Math.ceil((status.goalSeconds * 1.5) / 60);

  const cuddle = () => {
    setHearts((h) => h + 1);
    window.clearTimeout(heartTimer.current);
    heartTimer.current = window.setTimeout(() => setHearts(0), 1800);
    toast(`${pet.name} loves you!`);
  };

  return (
    <div class="screen">
      <TopBar title="My pet" />

      <div class="pet-stage">
        <PetArt species={pet.species} mood={status.mood} form={status.form} size={220} label={label} />
        {hearts > 0 && (
          <div class="hearts" key={hearts} aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} class="heart" style={{ left: `${12 + i * 15}%`, animationDelay: `${i * 0.12}s` }}>
                ❤
              </span>
            ))}
          </div>
        )}
      </div>

      <h2 class="pet-name">{titledName(pet.name, status.form)}</h2>
      <p>
        <span class={`mood-badge mood-${status.mood}`}>{MOOD_LABEL[status.mood]}</span>
      </p>
      <p>{moodMessage(status, pet.name)}</p>

      <div
        class="progress"
        role="progressbar"
        aria-label="Practice today"
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={Math.min(done, goal)}
        aria-valuetext={`${done} of ${goal} minutes today`}
      >
        <div class="progress-fill" style={{ width: `${Math.round(status.progress * 100)}%` }} />
      </div>
      <p class="progress-text">
        {done} of {goal} minutes today
      </p>

      <p class="pet-line">
        🔥{' '}
        {status.streakDays > 0
          ? `${status.streakDays} ${status.streakDays === 1 ? 'day' : 'days'} in a row meeting your goal`
          : "No streak yet. Meet today's goal to start one."}
      </p>
      <p class="pet-line">
        ⭐{' '}
        {next
          ? `${next.daysNeeded} more ${next.daysNeeded === 1 ? 'day' : 'days'} over your goal to ${next.form === 'grown' ? 'grow up' : `become ${ARTICLE[next.form]}`}`
          : `${pet.name} is a ${FORM_TITLE.wizard}!`}
      </p>
      {next && <p class="muted small">A day is "over your goal" when you practice {overMinutes} minutes or more.</p>}

      <div class="stack" style={{ marginTop: '16px' }}>
        <BigButton variant="primary" big block icon="🍎" onClick={() => go('/flashcards/all')}>
          Feed {pet.name}: practice now
        </BigButton>
        <BigButton block icon="🤗" onClick={cuddle}>
          Pet {pet.name}
        </BigButton>
        <BigButton block icon="⏰" onClick={() => go('/settings')}>
          Daily goal &amp; reminders
        </BigButton>
      </div>
    </div>
  );
}
