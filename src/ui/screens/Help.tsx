import { useApp } from '../context';
import { TopBar } from '../components/TopBar';
import { BigButton } from '../components/BigButton';

export function Help() {
  const { go } = useApp();
  return (
    <div class="screen">
      <TopBar title="Help" />

      <h2>Put the app on your home screen</h2>
      <ol style={{ paddingLeft: '1.3em' }}>
        <li>Open the app's link in <strong>Chrome</strong>.</li>
        <li>
          Tap the <strong>⋮</strong> menu (three dots, top right).
        </li>
        <li>
          Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
        </li>
        <li>From now on, open it from its icon, like any other app.</li>
      </ol>

      <h2>What the buttons do</h2>
      <ul style={{ paddingLeft: '1.3em' }}>
        <li>
          <strong>Translate a phrase</strong>: type in English, and the app shows it in your language.
        </li>
        <li>
          <strong>The big blue phrase</strong>: tap it to hear it. Tap as many times as you like.
        </li>
        <li>
          <strong>🐢 Slow</strong>: says it slower. Tap again to go back to normal.
        </li>
        <li>
          <strong>Word buttons</strong>: tap one word to hear just that word.
        </li>
        <li>
          <strong>Sounds-like line</strong>: how to say it with English letters. The part in CAPITALS is said a little louder.
        </li>
        <li>
          <strong>★ Favorite</strong>: keeps the phrase in Favorites so you can find it fast.
        </li>
        <li>
          <strong>🎤 Say it, check me</strong>: say the phrase out loud. The app tells you if it understood you.
        </li>
        <li>
          <strong>🃏 Flashcards</strong> (inside any topic, or "all topics" on the Topics screen): shows one phrase at a time. Choose "Spanish first" or "English first" at the top. Tap "Flip card" to see the other side. Press and hold a
          Spanish word to see what it means in the box above the card; let go and the box clears. Tap "I knew it, next" or "Not yet, next" to count your
          guess. "Previous" and "Cards so far" let you go back and review. At the end you can practice just the ones you
          missed.
        </li>
        <li>
          <strong>🐾 My pet</strong>: the minutes you practice (in phrases, flashcards and Translate) feed your pet. Reach your daily goal and your pet is happy; do double
          and it feels loved. If you miss a day it gets dirty, and after two missed days (or late in the day with little practice) it is sad. After 3 days without
          practice it turns into a ghost: meet the daily goal to bring it back. Practice 1½ times your goal on 10 days and it grows into an Ancient Sage; on 25 days, a Mighty
          Wizard. In Settings you can choose the daily goal and turn on reminders.
        </li>
        <li>
          <strong>Formal / Casual</strong>: formal is polite, for patients and people you don't know. Casual is for friends and family.
        </li>
      </ul>

      <h2>Without internet</h2>
      <p>Everything in History and Favorites still plays without internet. New translations and the microphone check need internet.</p>

      <h2>Free services</h2>
      <p>
        The app uses free services. The translator allows a limited number of words each day. If it says the daily limit is used up, try again tomorrow. Translations
        from the free translator are usually right but not always, so ready-made phrases are best for important things.
      </p>
      <p>Your phrases stay on this phone. Nothing is sent anywhere except the words you translate.</p>

      <div class="stack" style={{ marginTop: '16px' }}>
        <BigButton block onClick={() => go('/voice-help')}>
          How to add a voice
        </BigButton>
        <BigButton block onClick={() => go('/check')}>
          Check the app's services
        </BigButton>
      </div>
    </div>
  );
}
